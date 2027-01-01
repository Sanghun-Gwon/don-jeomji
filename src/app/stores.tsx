import { Redirect } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ELEMENT_COLOR, ELEMENT_HAN, ELEMENT_KO } from '@/domain/constants';
import { cardinalFromKo, type Cardinal } from '@/domain/stores/geo';
import { currentRound } from '@/domain/weekly/round';
import { sajuWeekly } from '@/domain/weekly/sajuWeekly';
import { isTarotPicks, tarotWeekly } from '@/domain/weekly/tarotWeekly';
import { ZODIAC_DIRECTION, ZODIAC_ELEMENT_LABEL, type ZodiacElement } from '@/domain/zodiac/sunSign';
import { useStore } from '@/state/store';
import { useSaju } from '@/state/useSaju';
import { useMethod, useStar } from '@/state/useStar';
import { useStoreFinder } from '@/state/useStoreFinder';
import { Compass } from '@/ui/Compass';
import { Paper } from '@/ui/Paper';
import { Screen } from '@/ui/Screen';
import { StoreSection, WherePanel } from '@/ui/StoreList';
import { TabBar } from '@/ui/TabBar';
import { C, F, STAR, TAROT_INK, TONE, type MethodTone } from '@/ui/theme';

/** 명당. 점법에 따라 색과 기준 방향이 바뀐다. */
export default function StoresScreen() {
  const method = useMethod();
  if (method === 'tarot') return <TarotStores />;
  return method === 'star' ? <StarStores /> : <SajuStores />;
}

/** 사주: 부족한 오행의 방위 */
function SajuStores() {
  const { week, profile } = useStore();
  const { data } = useSaju();
  const info = useMemo(() => currentRound(), []);
  const w = useMemo(
    () => (data ? sajuWeekly(data.chart, data.profile, info, week.variation.saju ?? 0) : null),
    [data, info, week.variation.saju],
  );
  if (!profile) return <Redirect href="/input" />;
  if (!w) return <Screen footer={<TabBar method="saju" />}>{null}</Screen>;
  const el = w.directionElement;
  const near = cardinalFromKo(w.direction) === null;
  return (
    <Found
      tone="saju"
      round={info.round}
      direction={w.direction}
      title={`이번 주 명당은\n${w.direction}입니다`}
      lead={
        near
          ? `사주에 부족한 ${ELEMENT_KO[el]}(${ELEMENT_HAN[el]})은 가운데 자리의 기운이라, 가까운 판매점부터 모셨어요.`
          : `사주에 부족한 ${ELEMENT_KO[el]}(${ELEMENT_HAN[el]})의 방위가 ${w.direction}이라, ${w.direction} 판매점을 먼저 모셨어요.`
      }
      luckyTag={`${w.direction} · ${ELEMENT_HAN[el]} 기운을 채우는 곳`}
      color={ELEMENT_COLOR[el]}
      labels={{ north: '北 水', east: '東 木', south: '南 火', west: '西 金' }}
      center="土"
    />
  );
}

/** 별자리: 내 별자리 원소의 방위 */
function StarStores() {
  const { sign, loading } = useStar();
  const info = useMemo(() => currentRound(), []);
  if (!sign) return loading ? <Screen tone="star" footer={<TabBar method="star" />}>{null}</Screen> : <Redirect href="/birthday" />;
  const direction = ZODIAC_DIRECTION[sign.element];
  const wind = ELEMENT_WIND[sign.element];
  return (
    <Found
      tone="star"
      round={info.round}
      direction={direction}
      title={`별이 가리키는 명당은\n${direction}입니다`}
      lead={`${sign.name}는 ${ZODIAC_ELEMENT_LABEL[sign.element]} 원소라 ${wind} ${direction}이 길해요. ${direction} 판매점을 먼저 모셨어요.`}
      luckyTag={`${direction} · ${wind} 곳`}
      color={STAR.bright}
      labels={{ north: '北 물', east: '東 공기', south: '南 불', west: '西 흙' }}
      center="星"
    />
  );
}

/** 타로: '이번 주' 자리에 뽑은 카드의 원소 방위 */
function TarotStores() {
  const { week } = useStore();
  const info = useMemo(() => currentRound(), []);
  if (!isTarotPicks(week.tarot)) return <Redirect href="/tarot" />;
  const { cards, direction } = tarotWeekly(week.tarot, info.round);
  const last = cards[cards.length - 1];
  const wind = ELEMENT_WIND[last.element];
  return (
    <Found
      tone="tarot"
      round={info.round}
      direction={direction}
      title={`카드가 가리키는 명당은\n${direction}입니다`}
      lead={`이번 주 자리에 나온 ${last.name} 카드는 ${ZODIAC_ELEMENT_LABEL[last.element]} 원소라 ${wind} ${direction}이 길해요. ${direction} 판매점을 먼저 모셨어요.`}
      luckyTag={`${direction} · ${wind} 곳`}
      color={TAROT_INK}
      labels={{ north: '北 물', east: '東 공기', south: '南 불', west: '西 흙' }}
      center="牌"
    />
  );
}

const ELEMENT_WIND: Record<ZodiacElement, string> = {
  fire: '볕이 드는', earth: '해가 땅에 드는', air: '바람이 오는', water: '물이 깊은',
};

function Found({
  tone, round, direction, title, lead, luckyTag, color, labels, center,
}: {
  tone: MethodTone; round: number; direction: string; title: string; lead: string; luckyTag: string;
  color: string; labels: Record<Cardinal, string>; center: string;
}) {
  const t = TONE[tone];
  const cardinal = cardinalFromKo(direction);
  const finder = useStoreFinder(cardinal);
  const { data, mode, found, region, radiusKm } = finder;
  const lucky = found.filter((s) => s.lucky);
  const others = found.filter((s) => !s.lucky);
  const empty = data?.stores.length === 0;
  const place =
    mode === 'region' && region ? (region.sido === '세종' ? region.sigungu : `${region.sido} ${region.sigungu}`)
    : mode === 'position' ? `내 위치에서 ${radiusKm}km 안`
    : '자동 구매 명당';
  // 기준이 바뀌면 펼쳐 둔 목록을 처음으로 되돌린다.
  const listKey = `${place}-${direction}`;
  const shared = { luckyTag, tagColor: color, showDistance: mode === 'position', tone };

  return (
    <Screen tone={tone} footer={<TabBar method={tone} />}>
      <Text style={[styles.kicker, { color: t.muted }]}>제{round}회 · {place}</Text>
      <Text style={styles.h1} accessibilityRole="header">{title}</Text>
      <Text style={[styles.lead, { color: t.muted }]}>{lead}</Text>
      <Compass labels={labels} center={center} highlight={cardinal} color={color} stores={[...lucky.slice(0, 12), ...others.slice(0, 12)]} tone={tone} label={`방위 나침반. ${direction}이 길한 방향`} />
      <View style={[styles.notice, { backgroundColor: t.panel }]}>
        <Text style={[styles.noticeText, { color: t.muted }]}>
          1등 배출은 지난 기록일 뿐, 당첨 확률과는 관계없어요.{data?.asOf ? ` 판매점 자료 기준 ${koDate(data.asOf)}.` : ''}
        </Text>
      </View>

      {empty || finder.loadFailed ? (
        <Paper style={styles.box}>
          <Text style={styles.boxTitle}>{empty ? '판매점 목록을 준비하고 있어요' : '판매점 목록을 읽지 못했어요'}</Text>
          <Text style={styles.boxBody}>{empty ? `곧 ${direction} 판매점을 여기에서 보여 드릴게요.` : '앱을 닫았다가 다시 열어 주세요.'}</Text>
        </Paper>
      ) : (
        data && <WherePanel finder={finder} tone={tone} />
      )}

      {mode && found.length === 0 && (
        <Paper style={styles.box}>
          <Text style={styles.boxTitle}>가까운 판매점이 없어요</Text>
          <Text style={styles.boxBody}>30km 안에 등록된 판매점이 없어요. 지역을 골라 찾아보세요.</Text>
        </Paper>
      )}
      {mode && found.length > 0 && lucky.length === 0 && (
        <Text style={[styles.lead, { color: t.muted }]}>{direction}에는 판매점이 없어서 다른 방향의 판매점을 보여 드려요.</Text>
      )}
      <StoreSection key={`a${listKey}`} title={cardinal ? `${direction} 판매점` : mode === 'region' ? '한가운데서 가까운 판매점' : '가까운 판매점'} stores={lucky} first={5} {...shared} />
      <StoreSection key={`b${listKey}`} title={mode === 'region' ? '다른 방향 판매점' : '다른 방향의 가까운 판매점'} stores={others} first={3} {...shared} />

      <Text style={[styles.note, { color: t.faint }]}>
        점지 번호는 어느 판매점에서 사도 같아요. 명당은 자동(랜덤) 번호를 살 때 참고하세요.
        {mode === 'position' && ' 거리는 직선거리이고, 걷는 시간은 어림값이에요.'}
        {mode === 'region' && ' 방향은 고른 지역의 한가운데에서 본 방향이에요.'}
        {mode && data?.winRounds && ` 1등 이력은 제${data.winRounds[0]}회부터 제${data.winRounds[1]}회까지예요.`}
      </Text>
    </Screen>
  );
}

function koDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일`;
}

const styles = StyleSheet.create({
  kicker: { fontFamily: F.body, fontSize: 14, marginTop: 30 },
  h1: { fontFamily: F.title, fontSize: 30, lineHeight: 36, color: C.cream, marginTop: 6 },
  lead: { fontFamily: F.body, fontSize: 15, lineHeight: 22, marginTop: 10 },
  notice: { marginTop: 12, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12 },
  noticeText: { fontFamily: F.body, fontSize: 13, lineHeight: 20 },
  box: { marginTop: 14, backgroundColor: C.hanji, borderRadius: 14, padding: 16 },
  boxTitle: { fontFamily: F.title, fontSize: 18, color: C.ink },
  boxBody: { fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.brownText, marginTop: 6 },
  note: { fontFamily: F.body, fontSize: 12, lineHeight: 18, marginTop: 16 },
});
