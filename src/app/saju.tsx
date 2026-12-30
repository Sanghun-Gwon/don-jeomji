import * as Clipboard from 'expo-clipboard';
import { Redirect, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { ELEMENT_COLOR, ELEMENT_HAN, ELEMENT_KO, numberToElement } from '@/domain/constants';
import { SALES_CLOSE_HOUR, currentRound } from '@/domain/weekly/round';
import { weekLuck } from '@/domain/weekly/luckyDays';
import { MAX_VARIATIONS, sajuWeekly } from '@/domain/weekly/sajuWeekly';
import { ZODIAC_ELEMENT_LABEL } from '@/domain/zodiac/sunSign';
import { useStore } from '@/state/store';
import { useSaju } from '@/state/useSaju';
import { Coin } from '@/ui/Coin';
import { NumberCard } from '@/ui/NumberCard';
import { Screen } from '@/ui/Screen';
import { TabBar } from '@/ui/TabBar';
import { C, F } from '@/ui/theme';

const CLOSED = [false, false, false, false, false, false];

/** 동행복권 모바일 웹. 번호를 넘겨 주는 공개 API가 없어 첫 화면만 연다. */
export const DHLOTTERY_URL = 'https://m.dhlottery.co.kr/';

export default function SajuHome() {
  const { profile, week, updateWeek } = useStore();
  const { data, error } = useSaju();
  const info = useMemo(() => currentRound(), []);
  const variation = week.variation.saju ?? 0;
  const opened = week.opened.saju ?? CLOSED;

  const result = useMemo(
    () => (data ? sajuWeekly(data.chart, data.profile, info, variation) : null),
    [data, info, variation],
  );
  const luck = useMemo(() => (data ? weekLuck(data.profile, info) : null), [data, info]);

  const setOpened = (o: boolean[]) =>
    updateWeek((w) => ({ ...w, method: 'saju', opened: { ...w.opened, saju: o } }));
  const nextCombo = () =>
    updateWeek((w) => ({
      ...w,
      variation: { ...w.variation, saju: ((w.variation.saju ?? 0) + 1) % MAX_VARIATIONS },
      opened: { ...w.opened, saju: CLOSED },
    }));

  const [copied, setCopied] = useState(false);
  async function copyNumbers() {
    if (!result) return;
    await Clipboard.setStringAsync(result.lotto.numbers.join(' '));
    setCopied(true);
  }

  if (!profile) return <Redirect href="/input" />;

  const m = info.drawDate.getMonth() + 1;
  const d = info.drawDate.getDate();

  return (
    <Screen footer={<TabBar />}>
      <View style={styles.header}>
        <Pressable onPress={() => router.dismissTo('/choose')} accessibilityRole="button" accessibilityLabel="홈, 점법 고르기" style={styles.brandRow}>
          <Coin size={34} />
          <Text style={styles.brand}>돈을점지</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/input')} accessibilityRole="button" accessibilityLabel="내 사주 보기" style={styles.iconBtn}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={C.hanji} strokeWidth={1.6}>
            <Circle cx={12} cy={8} r={4} />
            <Path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
          </Svg>
        </Pressable>
      </View>

      <Text style={styles.round}>제{info.round}회 · {m}월 {d}일(토) 추첨</Text>
      <Text style={styles.h1} accessibilityRole="header">이번 주,{'\n'}점지받은 여섯 수</Text>

      {error && <Text style={styles.error}>{error}</Text>}

      {data && result && luck && (
        <>
          <View style={styles.chips}>
            <Chip text={`${data.profile.dayGanKo}${ELEMENT_KO[data.profile.dayElement]}(${data.profile.dayGan}${ELEMENT_HAN[data.profile.dayElement]}) 일간`} />
            <Chip text={`${data.sign.name} · ${ZODIAC_ELEMENT_LABEL[data.sign.element]}`} />
            <Chip text={`이번 주 기운 ${ELEMENT_HAN[result.weeklyElement]}`} color={ELEMENT_COLOR[result.weeklyElement]} />
          </View>

          <View style={styles.grid} accessibilityLabel="이번 주 번호 카드">
            {[0, 1].map((row) => (
              <View key={row} style={styles.gridRow}>
                {result.lotto.numbers.slice(row * 3, row * 3 + 3).map((n, j) => {
                  const i = row * 3 + j;
                  const el = numberToElement(n);
                  return (
                    <NumberCard
                      key={`${variation}-${n}`}
                      n={n}
                      han={ELEMENT_HAN[el]}
                      color={ELEMENT_COLOR[el]}
                      open={opened[i]}
                      index={i}
                      onToggle={() => setOpened(opened.map((o, k) => (k === i ? !o : o)))}
                    />
                  );
                })}
              </View>
            ))}
          </View>
          <View style={styles.actions}>
            <Pressable onPress={() => setOpened(opened.map(() => true))} accessibilityRole="button" style={[styles.btn, styles.btnGold]}>
              <Text style={[styles.btnText, { color: C.night, fontWeight: '700' }]}>모두 열기</Text>
            </Pressable>
            <Pressable onPress={nextCombo} accessibilityRole="button" accessibilityLabel={`다른 조합 보기, 지금 ${variation + 1}번째, 모두 ${MAX_VARIATIONS}개`} style={[styles.btn, styles.btnLine]}>
              <Text style={styles.btnText}>다른 조합 ({variation + 1}/{MAX_VARIATIONS})</Text>
            </Pressable>
          </View>
          <View style={styles.actions}>
            <Pressable onPress={copyNumbers} accessibilityRole="button" style={[styles.btn, styles.btnLine]}>
              <Text style={styles.btnText}>{copied ? '복사했어요' : '번호 복사'}</Text>
            </Pressable>
            <Pressable
              onPress={() => Linking.openURL(DHLOTTERY_URL)}
              accessibilityRole="link"
              accessibilityHint="외부 브라우저에서 동행복권 사이트를 엽니다"
              style={[styles.btn, styles.btnLine]}
            >
              <Text style={styles.btnText}>동행복권에서 구매 ↗</Text>
            </Pressable>
          </View>
          <Text style={styles.fixedNote}>
            동행복권에서는 번호를 직접 골라 넣어야 하고, 구매 시간과 한도는 동행복권 안내를 따라요.
          </Text>

          <View style={styles.reading}>
            <View style={styles.seal}>
              <Text style={styles.sealText}>{result.seal.slice(0, 2) + '\n' + result.seal.slice(2)}</Text>
            </View>
            <Text style={styles.readingLabel}>이번 주 점괘</Text>
            <Text style={styles.headline}>{result.headline}</Text>
            <Text style={styles.body}>{result.body}</Text>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Text style={styles.h2}>로또 사기 좋은 날</Text>
              <Text style={styles.sectionNote}>판매 마감 토 {SALES_CLOSE_HOUR}시</Text>
            </View>
            <View style={styles.days}>
              {luck.days.map((day) => {
                const best = luck.best?.date.getTime() === day.date.getTime();
                return (
                  <View
                    key={day.date.getTime()}
                    accessibilityLabel={`${day.weekday}요일 ${day.date.getDate()}일, 5점 중 ${day.score}점${day.past ? ', 지난 날' : ''}`}
                    style={[styles.day, best && styles.dayBest, day.past && styles.dayPast]}
                  >
                    <Text style={[styles.dayW, best && { color: C.night }]}>{day.weekday}</Text>
                    <Text style={[styles.dayD, best && { color: C.night }]}>{day.date.getDate()}</Text>
                    <Text style={[styles.dots, best && { color: C.night }]}>{'●'.repeat(day.score).padEnd(5, '·')}</Text>
                  </View>
                );
              })}
            </View>
            {luck.best && (
              <Text style={styles.bestLine}>
                {luck.best.weekday}요일({luck.best.date.getDate()}일) {luck.best.score >= 5 ? '대길' : '길'} · {luck.best.pillar.ganKo}
                {luck.best.pillar.zhiKo}({luck.best.pillar.gan}{luck.best.pillar.zhi})일
              </Text>
            )}
          </View>

          <View style={styles.autoBox}>
            <Text style={styles.autoText}>
              점지 번호는 언제 어디서 사도 같아요. 길일과 명당은 자동(랜덤)으로 한 장 더 살 때 기운을 보태는 곳이에요.
            </Text>
          </View>

          <Pressable onPress={() => router.replace('/stores')} accessibilityRole="link" style={styles.store}>
            <Svg width={44} height={44} viewBox="0 0 44 44" accessible={false}>
              <Circle cx={22} cy={22} r={20} fill="none" stroke={C.gold} strokeWidth={1.2} />
              <Path d="M22 6 L27 22 L22 19 L17 22 Z" fill={ELEMENT_COLOR[result.directionElement]} />
              <Path d="M22 38 L27 22 L22 25 L17 22 Z" fill={C.gold} opacity={0.5} />
            </Svg>
            <View style={{ flex: 1 }}>
              <Text style={styles.storeSub}>자동으로 한 장 더 산다면</Text>
              <Text style={styles.storeMain}>이번 주 명당은 {result.direction}</Text>
            </View>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={C.gold} strokeWidth={2}>
              <Path d="M9 5l7 7-7 7" />
            </Svg>
          </Pressable>
        </>
      )}

      <Text style={styles.disclaimer}>재미로 보는 운세입니다. 당첨 확률을 높이지 않으며, 복권 구매는 만 19세 이상만 할 수 있어요.</Text>
    </Screen>
  );
}

function Chip({ text, color }: { text: string; color?: string }) {
  return (
    <View style={[styles.chip, color ? { backgroundColor: color, borderColor: 'rgba(255,255,255,0.25)' } : null]}>
      <Text style={styles.chipText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 30 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  brand: { fontFamily: F.title, fontSize: 24, color: C.hanji, letterSpacing: 1 },
  iconBtn: {
    width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(242,230,204,0.35)',
    alignItems: 'center', justifyContent: 'center',
  },
  round: { fontFamily: F.body, fontSize: 14, color: C.muted, marginTop: 14 },
  h1: { fontFamily: F.title, fontSize: 34, lineHeight: 39, color: C.cream, marginTop: 6 },
  error: { fontFamily: F.body, color: '#ffd7c2', marginTop: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  chip: {
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999,
    backgroundColor: 'rgba(242,230,204,0.12)', borderWidth: 1, borderColor: 'rgba(242,230,204,0.25)',
  },
  chipText: { fontFamily: F.body, fontSize: 13, color: C.hanji },
  grid: { gap: 10, marginTop: 20 },
  gridRow: { flexDirection: 'row', gap: 10 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  btn: { flex: 1, height: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  btnGold: { backgroundColor: C.gold },
  btnLine: { borderWidth: 1, borderColor: 'rgba(242,230,204,0.4)' },
  btnText: { fontFamily: F.body, fontSize: 16, color: C.hanji },
  fixedNote: { fontFamily: F.body, fontSize: 13, lineHeight: 19, color: C.faint, marginTop: 8 },
  reading: { marginTop: 20, backgroundColor: C.hanji, borderRadius: 14, padding: 18, paddingBottom: 16 },
  seal: {
    position: 'absolute', top: 14, right: 14, width: 44, height: 44, borderWidth: 2, borderColor: C.seal, borderRadius: 4,
    alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-6deg' }],
  },
  sealText: { fontFamily: F.title, fontSize: 13, lineHeight: 14, color: C.seal, textAlign: 'center' },
  readingLabel: { fontFamily: F.body, fontSize: 13, color: '#8a2a22' },
  headline: { fontFamily: F.title, fontSize: 20, lineHeight: 28, color: C.ink, marginTop: 6, marginRight: 56 },
  body: { fontFamily: F.body, fontSize: 14, lineHeight: 22, color: C.brownText, marginTop: 10 },
  section: { marginTop: 18 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  h2: { fontFamily: F.title, fontSize: 20, color: C.cream },
  sectionNote: { fontFamily: F.body, fontSize: 13, color: C.muted },
  days: { flexDirection: 'row', gap: 5, marginTop: 10 },
  day: {
    flex: 1, borderRadius: 8, paddingTop: 8, paddingBottom: 7, alignItems: 'center',
    backgroundColor: 'rgba(242,230,204,0.08)', borderWidth: 1, borderColor: 'rgba(242,230,204,0.18)',
  },
  dayBest: { backgroundColor: C.gold, borderColor: C.gold },
  dayPast: { opacity: 0.45 },
  dayW: { fontFamily: F.body, fontSize: 13, color: C.hanji },
  dayD: { fontFamily: F.title, fontSize: 17, color: C.hanji, marginTop: 2 },
  dots: { fontSize: 8, color: C.hanji, marginTop: 3, letterSpacing: 0.5 },
  bestLine: { fontFamily: F.body, fontSize: 14, color: C.hanji, marginTop: 8 },
  autoBox: {
    marginTop: 14, padding: 12, borderRadius: 10, borderWidth: 1, borderStyle: 'dashed',
    borderColor: 'rgba(217,178,95,0.45)',
  },
  autoText: { fontFamily: F.body, fontSize: 13, lineHeight: 20, color: C.muted },
  store: {
    marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 16,
    borderRadius: 14, borderWidth: 1, borderColor: 'rgba(217,178,95,0.55)', backgroundColor: 'rgba(62,9,20,0.55)',
  },
  storeSub: { fontFamily: F.body, fontSize: 13, color: C.muted },
  storeMain: { fontFamily: F.title, fontSize: 18, color: C.cream, marginTop: 2 },
  disclaimer: { fontFamily: F.body, fontSize: 12, lineHeight: 18, color: C.faint, marginTop: 16 },
});
