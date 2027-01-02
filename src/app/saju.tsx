import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { ELEMENT_COLOR, ELEMENT_HAN, ELEMENT_KO, numberToElement } from '@/domain/constants';
import { currentRound } from '@/domain/weekly/round';
import { weekLuck } from '@/domain/weekly/luckyDays';
import { MAX_VARIATIONS, sajuWeekly } from '@/domain/weekly/sajuWeekly';
import { ZODIAC_ELEMENT_LABEL } from '@/domain/zodiac/sunSign';
import { useStore } from '@/state/store';
import { useSaju } from '@/state/useSaju';
import { Coin } from '@/ui/Coin';
import { NumberCard } from '@/ui/NumberCard';
import { Paper } from '@/ui/Paper';
import { Screen } from '@/ui/Screen';
import { TabBar } from '@/ui/TabBar';
import { C, F } from '@/ui/theme';
import { AutoNote, CardActions, Chip, DayStrip, Disclaimer, StoreLink } from '@/ui/WeekParts';

const CLOSED = [false, false, false, false, false, false];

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

  // 새로고침이나 회차가 바뀐 뒤에도 하단 탭이 이 점법을 따르게 한다.
  useFocusEffect(
    useCallback(() => {
      if (week.method !== 'saju') updateWeek((w) => ({ ...w, method: 'saju' }));
    }, [week.method, updateWeek]),
  );

  if (!profile) return <Redirect href="/input" />;

  const m = info.drawDate.getMonth() + 1;
  const d = info.drawDate.getDate();

  return (
    <Screen footer={<TabBar method="saju" />}>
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
            <Chip tone="saju" text={`${data.profile.dayGanKo}${ELEMENT_KO[data.profile.dayElement]}(${data.profile.dayGan}${ELEMENT_HAN[data.profile.dayElement]}) 일간`} />
            <Chip tone="saju" text={`${data.sign.name} · ${ZODIAC_ELEMENT_LABEL[data.sign.element]}`} />
            <Chip tone="saju" text={`이번 주 기운 ${ELEMENT_HAN[result.weeklyElement]}`} color={ELEMENT_COLOR[result.weeklyElement]} />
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
          <CardActions
            tone="saju"
            method="saju"
            round={info.round}
            numbers={result.lotto.numbers}
            variation={variation}
            share={{
              tags: result.lotto.numbers.map((n) => ELEMENT_HAN[numberToElement(n)]),
              colors: result.lotto.numbers.map((n) => ELEMENT_COLOR[numberToElement(n)]),
              label: '이번 주 점괘',
              headline: result.headline,
            }}
            onOpenAll={() => setOpened(opened.map(() => true))}
            onNext={nextCombo}
          />

          <Paper style={styles.reading}>
            <View style={styles.seal}>
              <Text style={styles.sealText}>{result.seal.slice(0, 2) + '\n' + result.seal.slice(2)}</Text>
            </View>
            <Text style={styles.readingLabel}>이번 주 점괘</Text>
            <Text style={styles.headline}>{result.headline}</Text>
            <Text style={styles.body}>{result.body}</Text>
          </Paper>

          <DayStrip
            tone="saju"
            title="로또 사기 좋은 날"
            days={luck.days}
            best={luck.best?.date ?? null}
            line={
              luck.best &&
              `${luck.best.weekday}요일(${luck.best.date.getDate()}일) ${luck.best.score >= 5 ? '대길' : '길'} · ` +
                `${luck.best.pillar.ganKo}${luck.best.pillar.zhiKo}(${luck.best.pillar.gan}${luck.best.pillar.zhi})일`
            }
          />
          <AutoNote tone="saju" />
          <StoreLink
            tone="saju"
            title={`이번 주 명당은 ${result.direction}`}
            icon={
              <Svg width={44} height={44} viewBox="0 0 44 44" accessible={false}>
                <Circle cx={22} cy={22} r={20} fill="none" stroke={C.gold} strokeWidth={1.2} />
                <Path d="M22 6 L27 22 L22 19 L17 22 Z" fill={ELEMENT_COLOR[result.directionElement]} />
                <Path d="M22 38 L27 22 L22 25 L17 22 Z" fill={C.gold} opacity={0.5} />
              </Svg>
            }
          />
        </>
      )}

      <Disclaimer tone="saju" />
    </Screen>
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
  grid: { gap: 10, marginTop: 20 },
  gridRow: { flexDirection: 'row', gap: 10 },
  reading: { marginTop: 20, backgroundColor: C.hanji, borderRadius: 14, padding: 18, paddingBottom: 16 },
  seal: {
    position: 'absolute', top: 14, right: 14, width: 44, height: 44, borderWidth: 2, borderColor: C.seal, borderRadius: 4,
    alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-6deg' }],
  },
  sealText: { fontFamily: F.title, fontSize: 13, lineHeight: 14, color: C.seal, textAlign: 'center' },
  readingLabel: { fontFamily: F.body, fontSize: 13, color: '#8a2a22' },
  headline: { fontFamily: F.title, fontSize: 20, lineHeight: 28, color: C.ink, marginTop: 6, marginRight: 56 },
  body: { fontFamily: F.body, fontSize: 14, lineHeight: 22, color: C.brownText, marginTop: 10 },
});
