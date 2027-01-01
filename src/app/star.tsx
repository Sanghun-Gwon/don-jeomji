import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { ELEMENT_COLOR, ELEMENT_HAN, numberToElement } from '@/domain/constants';
import { currentRound } from '@/domain/weekly/round';
import { MAX_VARIATIONS } from '@/domain/weekly/sajuWeekly';
import { starDays, starWeekly, type StarDay } from '@/domain/weekly/starWeekly';
import { MOON_PHASE_LABEL } from '@/domain/zodiac/moon';
import { DAY_PLANETS, ZODIAC_ELEMENT_LABEL, type SunSign, type ZodiacElement } from '@/domain/zodiac/sunSign';
import { useStore } from '@/state/store';
import { useStar } from '@/state/useStar';
import { Coin } from '@/ui/Coin';
import { NumberCard } from '@/ui/NumberCard';
import { Paper } from '@/ui/Paper';
import { Screen } from '@/ui/Screen';
import { TabBar } from '@/ui/TabBar';
import { C, F, STAR, TONE } from '@/ui/theme';
import { AutoNote, CardActions, Chip, DayStrip, Disclaimer, StoreLink } from '@/ui/WeekParts';

const CLOSED = [false, false, false, false, false, false];

/** 나침반 바늘 각도 (위가 북쪽) */
const NEEDLE: Record<ZodiacElement, number> = { water: 0, air: 90, fire: 180, earth: 270 };

/** 별의 길일 한 줄. 수호성의 요일이 이미 지났으면 남은 날을 권한다. */
function bestLine(sign: SunSign, best: StarDay): string {
  const day = `${best.weekday}요일(${best.date.getDate()}일)`;
  const w = best.date.getDay();
  if (w === sign.rulerDay) return `${day} 대길 · ${sign.name}의 수호성, ${DAY_PLANETS[w]}의 날`;
  return `남은 날 중에는 ${day} · ${DAY_PLANETS[w]}의 날`;
}

/** 도장이 번호의 오행이면 오행 색, 달이나 별이면 남청 */
function tagColor(n: number, tag: string): string {
  const el = numberToElement(n);
  return tag === ELEMENT_HAN[el] ? ELEMENT_COLOR[el] : STAR.bright;
}

export default function StarHome() {
  const { week, updateWeek } = useStore();
  const { birthday, loading } = useStar();
  const info = useMemo(() => currentRound(), []);
  const variation = week.variation.star ?? 0;
  const opened = week.opened.star ?? CLOSED;
  const month = birthday?.month;
  const day = birthday?.day;

  const result = useMemo(
    () => (month && day ? starWeekly({ month, day }, info, variation) : null),
    [month, day, info, variation],
  );
  const luck = useMemo(() => (result ? starDays(result.sign, info) : null), [result, info]);

  const setOpened = (o: boolean[]) =>
    updateWeek((w) => ({ ...w, method: 'star', opened: { ...w.opened, star: o } }));
  const nextCombo = () =>
    updateWeek((w) => ({
      ...w,
      variation: { ...w.variation, star: ((w.variation.star ?? 0) + 1) % MAX_VARIATIONS },
      opened: { ...w.opened, star: CLOSED },
    }));

  // 새로고침이나 회차가 바뀐 뒤에도 하단 탭이 이 점법을 따르게 한다.
  useFocusEffect(
    useCallback(() => {
      if (week.method !== 'star') updateWeek((w) => ({ ...w, method: 'star' }));
    }, [week.method, updateWeek]),
  );

  if (!birthday && !loading) return <Redirect href="/birthday" />;

  return (
    <Screen tone="star" footer={<TabBar method="star" />}>
      <View style={styles.header}>
        <Pressable onPress={() => router.dismissTo('/choose')} accessibilityRole="button" accessibilityLabel="홈, 점법 고르기" style={styles.brandRow}>
          <Coin size={34} />
          <Text style={styles.brand}>돈을점지</Text>
        </Pressable>
        <Pressable onPress={() => router.dismissTo('/choose')} accessibilityRole="button" accessibilityLabel="점법 바꾸기, 지금은 별자리" style={styles.pill}>
          <Text style={styles.pillText}>별자리 ▾</Text>
        </Pressable>
      </View>

      <Text style={styles.round}>제{info.round}회 · {info.drawDate.getMonth() + 1}월 {info.drawDate.getDate()}일(토) 추첨</Text>
      <Text style={styles.h1} accessibilityRole="header">이번 주,{'\n'}별이 점지한 여섯 수</Text>

      {result && luck && (
        <>
          <View style={styles.chips}>
            <Chip tone="star" text={`${result.sign.name} · ${ZODIAC_ELEMENT_LABEL[result.sign.element]}`} />
            <Chip tone="star" text={`수호성 ${DAY_PLANETS[result.sign.rulerDay]}`} />
            <Chip tone="star" text={MOON_PHASE_LABEL[result.moon.phase]} />
            <Chip tone="star" text={`이번 주 기운 ${ELEMENT_HAN[result.weeklyElement]}`} color={ELEMENT_COLOR[result.weeklyElement]} />
          </View>

          <View style={styles.grid} accessibilityLabel="이번 주 별자리 번호 카드">
            {[0, 1].map((row) => (
              <View key={row} style={styles.gridRow}>
                {result.lotto.numbers.slice(row * 3, row * 3 + 3).map((n, j) => {
                  const i = row * 3 + j;
                  const tag = result.tags[i];
                  return (
                    <NumberCard
                      key={`${variation}-${n}`}
                      look="star"
                      n={n}
                      han={tag}
                      color={tagColor(n, tag)}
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
            tone="star"
            method="star"
            round={info.round}
            numbers={result.lotto.numbers}
            variation={variation}
            share={{
              tags: result.tags,
              colors: result.lotto.numbers.map((n, i) => tagColor(n, result.tags[i])),
              label: '이번 주 별점',
              headline: `${result.headline}\n${result.advice}`,
            }}
            onOpenAll={() => setOpened(opened.map(() => true))}
            onNext={nextCombo}
          />

          <Paper style={styles.reading}>
            <View style={styles.seal}><Text style={styles.sealText}>星</Text></View>
            <Text style={styles.readingLabel}>이번 주 별점</Text>
            <Text style={styles.headline}>{result.headline}{'\n'}{result.advice}</Text>
            <Text style={styles.body}>{result.body}</Text>
          </Paper>

          <DayStrip tone="star" title="이번 주 별의 길일" days={luck.days} best={luck.best.date} line={bestLine(result.sign, luck.best)} />
          <AutoNote tone="star" />
          <StoreLink
            tone="star"
            title={`이번 주 별의 명당은 ${result.direction}`}
            icon={
              <Svg width={44} height={44} viewBox="0 0 44 44" accessible={false}>
                <Circle cx={22} cy={22} r={20} fill="none" stroke={C.gold} strokeWidth={1.2} />
                <G transform={`rotate(${NEEDLE[result.sign.element]} 22 22)`}>
                  <Path d="M22 6 L27 22 L22 19 L17 22 Z" fill="#7fb0ff" />
                  <Path d="M22 38 L27 22 L22 25 L17 22 Z" fill={C.gold} opacity={0.5} />
                </G>
              </Svg>
            }
          />
        </>
      )}
      <Disclaimer tone="star" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 30 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  brand: { fontFamily: F.title, fontSize: 24, color: C.hanji, letterSpacing: 1 },
  pill: {
    height: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(195,207,240,0.4)',
    backgroundColor: 'rgba(20,32,96,0.7)', justifyContent: 'center',
  },
  pillText: { fontFamily: F.body, fontSize: 14, color: TONE.star.muted },
  round: { fontFamily: F.body, fontSize: 14, color: TONE.star.muted, marginTop: 14 },
  h1: { fontFamily: F.title, fontSize: 34, lineHeight: 39, color: C.cream, marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  grid: { gap: 10, marginTop: 20 },
  gridRow: { flexDirection: 'row', gap: 10 },
  reading: { marginTop: 20, backgroundColor: C.hanji, borderRadius: 14, padding: 18, paddingBottom: 16 },
  seal: {
    position: 'absolute', top: 14, right: 14, width: 40, height: 40, borderWidth: 2, borderColor: STAR.blue, borderRadius: 4,
    alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-6deg' }],
  },
  sealText: { fontFamily: F.title, fontSize: 22, lineHeight: 26, color: STAR.blue },
  readingLabel: { fontFamily: F.body, fontSize: 13, color: STAR.blue },
  headline: { fontFamily: F.title, fontSize: 20, lineHeight: 28, color: C.ink, marginTop: 6, marginRight: 48 },
  body: { fontFamily: F.body, fontSize: 14, lineHeight: 22, color: C.brownText, marginTop: 10 },
});
