import { Redirect } from 'expo-router';
import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';
import { ELEMENT_COLOR, ELEMENT_HAN, ELEMENT_KO } from '@/domain/constants';
import { currentRound } from '@/domain/weekly/round';
import { sajuWeekly } from '@/domain/weekly/sajuWeekly';
import { ZODIAC_DIRECTION, ZODIAC_ELEMENT_LABEL, type ZodiacElement } from '@/domain/zodiac/sunSign';
import { useStore } from '@/state/store';
import { useSaju } from '@/state/useSaju';
import { useMethod, useStar } from '@/state/useStar';
import { Screen } from '@/ui/Screen';
import { TabBar } from '@/ui/TabBar';
import { C, F, STAR, TONE, type MethodTone } from '@/ui/theme';

/** 명당. 점법에 따라 색과 기준 방향이 바뀐다. 판매점 목록은 공공데이터 가공 후 다음 단계에서 붙인다. */
export default function StoresScreen() {
  return useMethod() === 'star' ? <StarStores /> : <SajuStores />;
}

/** 사주: 부족한 오행의 방위 */
function SajuStores() {
  const { week } = useStore();
  const { data } = useSaju();
  const info = useMemo(() => currentRound(), []);
  const w = useMemo(
    () => (data ? sajuWeekly(data.chart, data.profile, info, week.variation.saju ?? 0) : null),
    [data, info, week.variation.saju],
  );
  return (
    <Layout
      tone="saju"
      round={info.round}
      direction={w?.direction ?? null}
      title={`이번 주 명당은\n${w?.direction}입니다`}
      lead={
        w &&
        `사주에 부족한 ${ELEMENT_KO[w.directionElement]}(${ELEMENT_HAN[w.directionElement]})의 방위가 ${w.direction}이라, 그쪽 판매점에서 자동으로 한 장 사 보세요.`
      }
      compass={w && <Compass points={SAJU_POINTS} highlight={w.directionElement} label="오행 방위 나침반" />}
    />
  );
}

/** 별자리: 내 별자리 원소의 방위 */
function StarStores() {
  const { sign, loading } = useStar();
  const info = useMemo(() => currentRound(), []);
  if (!sign && !loading) return <Redirect href="/birthday" />;
  const direction = sign && ZODIAC_DIRECTION[sign.element];
  return (
    <Layout
      tone="star"
      round={info.round}
      direction={direction}
      title={`별이 가리키는 명당은\n${direction}입니다`}
      lead={
        sign &&
        `${sign.name}는 ${ZODIAC_ELEMENT_LABEL[sign.element]} 원소라 ${ELEMENT_WIND[sign.element]} ${direction}이 길해요. 그쪽 판매점에서 자동으로 한 장 사 보세요.`
      }
      compass={sign && <Compass points={STAR_POINTS} highlight={sign.element} label="별자리 원소 방위 나침반" center="星" />}
    />
  );
}

const ELEMENT_WIND: Record<ZodiacElement, string> = {
  fire: '볕이 드는', earth: '해가 땅에 드는', air: '바람이 오는', water: '물이 깊은',
};

function Layout({
  tone, round, direction, title, lead, compass,
}: { tone: MethodTone; round: number; direction: string | null; title: string; lead: string | null; compass: ReactNode }) {
  const t = TONE[tone];
  return (
    <Screen tone={tone === 'star' ? 'star' : 'yeonji'} footer={<TabBar method={tone} />}>
      <Text style={[styles.kicker, { color: t.muted }]}>제{round}회 · 자동 구매 명당</Text>
      {direction && (
        <>
          <Text style={styles.h1} accessibilityRole="header">{title}</Text>
          <Text style={[styles.lead, { color: t.muted }]}>{lead}</Text>
          {compass}
        </>
      )}
      <View style={styles.box}>
        <Text style={styles.boxTitle}>내 주변 판매점은 곧 열려요</Text>
        <Text style={styles.boxBody}>
          공공데이터의 복권 판매점과 1등 배출 기록을 넣어, 내 위치에서 {direction ?? '길한 방향'}에 있는 판매점을 먼저 보여 드릴 거예요. 누르면 네이버지도로 열립니다.
        </Text>
      </View>
      <Text style={[styles.note, { color: t.faint }]}>
        점지 번호는 어느 판매점에서 사도 같아요. 명당은 자동(랜덤) 번호를 살 때 참고하세요. 1등 배출은 지난 기록일 뿐, 당첨 확률과는 관계없어요.
      </Text>
    </Screen>
  );
}

interface Point {
  key: string;
  label: string;
  x: number;
  y: number;
  /** 강조할 때 칠하는 색 */
  color: string;
}

const SAJU_POINTS: Point[] = [
  { key: 'water', label: '北', x: 100, y: 34, color: ELEMENT_COLOR.water },
  { key: 'wood', label: '東', x: 166, y: 100, color: ELEMENT_COLOR.wood },
  { key: 'fire', label: '南', x: 100, y: 166, color: ELEMENT_COLOR.fire },
  { key: 'metal', label: '西', x: 34, y: 100, color: ELEMENT_COLOR.metal },
  { key: 'earth', label: '土', x: 100, y: 100, color: ELEMENT_COLOR.earth },
];

const STAR_POINTS: Point[] = [
  { key: 'water', label: '北', x: 100, y: 34, color: STAR.bright },
  { key: 'air', label: '東', x: 166, y: 100, color: STAR.bright },
  { key: 'fire', label: '南', x: 100, y: 166, color: STAR.bright },
  { key: 'earth', label: '西', x: 34, y: 100, color: STAR.bright },
];

function Compass({ points, highlight, label, center }: { points: Point[]; highlight: string; label: string; center?: string }) {
  return (
    <View style={styles.compass}>
      <Svg width={200} height={200} viewBox="0 0 200 200" accessibilityLabel={label}>
        <Circle cx={100} cy={100} r={92} fill="none" stroke={C.gold} strokeWidth={1.2} />
        <Circle cx={100} cy={100} r={70} fill="none" stroke="rgba(217,178,95,0.4)" />
        <Line x1={100} y1={8} x2={100} y2={192} stroke="rgba(217,178,95,0.3)" />
        <Line x1={8} y1={100} x2={192} y2={100} stroke="rgba(217,178,95,0.3)" />
        {points.map((p) => {
          const on = p.key === highlight;
          return (
            <Circle key={p.key} cx={p.x} cy={p.y} r={on ? 22 : 17} fill={on ? p.color : 'rgba(242,230,204,0.08)'} stroke={on ? C.gold : 'none'} />
          );
        })}
        {points.map((p) => (
          <SvgText key={p.key} x={p.x} y={p.y + 6} fontSize={17} fill={C.cream} textAnchor="middle" fontFamily={F.title}>{p.label}</SvgText>
        ))}
        {center && (
          <>
            <Circle cx={100} cy={100} r={20} fill={TONE.star.deep} stroke={C.gold} />
            <SvgText x={100} y={106} fontSize={17} fill={C.gold} textAnchor="middle" fontFamily={F.title}>{center}</SvgText>
          </>
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  kicker: { fontFamily: F.body, fontSize: 14, marginTop: 30 },
  h1: { fontFamily: F.title, fontSize: 30, lineHeight: 36, color: C.cream, marginTop: 6 },
  lead: { fontFamily: F.body, fontSize: 15, lineHeight: 22, marginTop: 10 },
  compass: { alignItems: 'center', marginTop: 18 },
  box: { marginTop: 18, backgroundColor: C.hanji, borderRadius: 14, padding: 16 },
  boxTitle: { fontFamily: F.title, fontSize: 18, color: C.ink },
  boxBody: { fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.brownText, marginTop: 6 },
  note: { fontFamily: F.body, fontSize: 12, lineHeight: 18, marginTop: 14 },
});
