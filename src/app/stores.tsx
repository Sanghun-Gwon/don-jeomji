import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';
import { ELEMENT_COLOR, ELEMENT_HAN, ELEMENT_KO } from '@/domain/constants';
import type { Element } from '@/domain/types';
import { currentRound } from '@/domain/weekly/round';
import { sajuWeekly } from '@/domain/weekly/sajuWeekly';
import { useStore } from '@/state/store';
import { useSaju } from '@/state/useSaju';
import { Screen } from '@/ui/Screen';
import { TabBar } from '@/ui/TabBar';
import { C, F } from '@/ui/theme';

/** 명당: 부족한 오행의 방위. 판매점 목록은 공공데이터 가공 후 다음 단계에서 붙인다. */
export default function StoresScreen() {
  const { week } = useStore();
  const { data } = useSaju();
  const info = useMemo(() => currentRound(), []);
  const w = useMemo(
    () => (data ? sajuWeekly(data.chart, data.profile, info, week.variation.saju ?? 0) : null),
    [data, info, week.variation.saju],
  );

  return (
    <Screen footer={<TabBar />}>
      <Text style={styles.kicker}>제{info.round}회 · 자동 구매 명당</Text>
      {w && (
        <>
          <Text style={styles.h1} accessibilityRole="header">이번 주 명당은{'\n'}{w.direction}입니다</Text>
          <Text style={styles.lead}>
            사주에 부족한 {ELEMENT_KO[w.directionElement]}({ELEMENT_HAN[w.directionElement]})의 방위가 {w.direction}이라, 그쪽 판매점에서 자동으로 한 장 사 보세요.
          </Text>
          <Compass highlight={w.directionElement} />
        </>
      )}
      <View style={styles.box}>
        <Text style={styles.boxTitle}>내 주변 판매점은 곧 열려요</Text>
        <Text style={styles.boxBody}>
          공공데이터의 복권 판매점과 1등 배출 기록을 넣어, 내 위치에서 {w?.direction ?? '길한 방향'}에 있는 판매점을 먼저 보여 드릴 거예요. 누르면 네이버지도로 열립니다.
        </Text>
      </View>
      <Text style={styles.note}>
        점지 번호는 어느 판매점에서 사도 같아요. 명당은 자동(랜덤) 번호를 살 때 참고하세요. 1등 배출은 지난 기록일 뿐, 당첨 확률과는 관계없어요.
      </Text>
    </Screen>
  );
}

const POINTS: [Element, string, number, number][] = [
  ['water', '北', 100, 34],
  ['wood', '東', 166, 100],
  ['fire', '南', 100, 166],
  ['metal', '西', 34, 100],
  ['earth', '中', 100, 100],
];

function Compass({ highlight }: { highlight: Element }) {
  return (
    <View style={styles.compass}>
      <Svg width={200} height={200} viewBox="0 0 200 200" accessibilityLabel="오행 방위 나침반">
        <Circle cx={100} cy={100} r={92} fill="none" stroke={C.gold} strokeWidth={1.2} />
        <Circle cx={100} cy={100} r={70} fill="none" stroke="rgba(217,178,95,0.4)" />
        <Line x1={100} y1={8} x2={100} y2={192} stroke="rgba(217,178,95,0.3)" />
        <Line x1={8} y1={100} x2={192} y2={100} stroke="rgba(217,178,95,0.3)" />
        {POINTS.map(([el, label, x, y]) => {
          const on = el === highlight;
          return (
            <Circle key={el} cx={x} cy={y} r={on ? 22 : 17} fill={on ? ELEMENT_COLOR[el] : 'rgba(242,230,204,0.08)'} stroke={on ? C.gold : 'none'} />
          );
        })}
        {POINTS.map(([el, label, x, y]) => (
          <SvgText key={label} x={x} y={y + 6} fontSize={17} fill={C.cream} textAnchor="middle" fontFamily={F.title}>
            {label === '中' ? ELEMENT_HAN[el] : label}
          </SvgText>
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  kicker: { fontFamily: F.body, fontSize: 14, color: C.muted, marginTop: 30 },
  h1: { fontFamily: F.title, fontSize: 30, lineHeight: 36, color: C.cream, marginTop: 6 },
  lead: { fontFamily: F.body, fontSize: 15, lineHeight: 22, color: C.muted, marginTop: 10 },
  compass: { alignItems: 'center', marginTop: 18 },
  box: { marginTop: 18, backgroundColor: C.hanji, borderRadius: 14, padding: 16 },
  boxTitle: { fontFamily: F.title, fontSize: 18, color: C.ink },
  boxBody: { fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.brownText, marginTop: 6 },
  note: { fontFamily: F.body, fontSize: 12, lineHeight: 18, color: C.faint, marginTop: 14 },
});
