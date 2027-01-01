import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ELEMENT_COLOR, ELEMENT_HAN, numberToElement } from '@/domain/constants';
import { coinNumbers, newCoinSeed } from '@/domain/weekly/coinWeekly';
import { currentRound } from '@/domain/weekly/round';
import { MAX_VARIATIONS } from '@/domain/weekly/sajuWeekly';
import { useStore } from '@/state/store';
import { Coin } from '@/ui/Coin';
import { CoinScatter } from '@/ui/CoinScatter';
import { coinTracks } from '@/ui/coinTracks';
import { NumberCard } from '@/ui/NumberCard';
import { Screen } from '@/ui/Screen';
import { C, F } from '@/ui/theme';
import { CardActions, Disclaimer } from '@/ui/WeekParts';

const ALL = [true, true, true, true, true, true];
const NONE = ALL.map(() => false);
const TOSS_MS = 2600;
const STAGE = 165;
const GRID_TOP = 20;
const GAP = 10;
const CARD_H = 156;
/** 카드 뒷면에 그려진 엽전의 크기와 높이. 날아온 엽전이 이 위에 포개진다 */
const CARD_COIN = 44;
const CARD_COIN_Y = 65;

/** 무대 왼쪽 위를 기준으로 한 카드 속 엽전 자리 */
function cardSpots(width: number) {
  const w = (width - GAP * 2) / 3;
  return ALL.map((_, i) => ({ x: w / 2 + (i % 3) * (w + GAP), y: STAGE + GRID_TOP + Math.floor(i / 3) * (CARD_H + GAP) + CARD_COIN_Y }));
}
/** 카드마다 엽전이 닿아 뒤집히기 시작하는 때 */
const LAND_MS = coinTracks(350, STAGE, cardSpots(350), CARD_COIN).filter((c) => c.card !== null).map((c) => (c.land + 0.1) * TOSS_MS);

/** 운에 맡기기: 아무것도 묻지 않고 엽전 한 줌을 뿌려 이번 주 번호를 준다. */
export default function CoinScreen() {
  const { week, updateWeek } = useStore();
  const info = useMemo(() => currentRound(), []);
  const seed = week.coinSeed;
  const variation = week.variation.coin ?? 0;
  const numbers = useMemo(() => (seed === undefined ? null : coinNumbers(seed, info.round, variation)), [seed, info, variation]);

  // 이번 주에 처음이면 들어오자마자 던지고, 이미 던졌으면 받은 번호를 그대로 보여 준다.
  const [toss, setToss] = useState(seed === undefined ? 1 : 0);
  const [opened, setOpened] = useState(seed === undefined ? NONE : ALL);
  const [flying, setFlying] = useState(seed === undefined);
  const fly = useRef(new Animated.Value(seed === undefined ? 0 : 1)).current;
  const [width, setWidth] = useState(0);
  const spots = useMemo(() => cardSpots(width), [width]);

  useEffect(() => {
    if (seed === undefined) {
      const coinSeed = newCoinSeed();
      updateWeek((w) => ({ ...w, coinSeed }));
    }
  }, [seed, updateWeek]);

  useEffect(() => {
    if (toss === 0) return;
    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    fly.setValue(0);
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (!alive) return;
        if (reduce) {
          fly.setValue(1);
          setOpened(ALL);
          setFlying(false);
          return;
        }
        Animated.timing(fly, { toValue: 1, duration: TOSS_MS, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }).start();
        LAND_MS.forEach((ms, i) =>
          timers.push(
            setTimeout(() => {
              setOpened(ALL.map((_, k) => k <= i));
              if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            }, ms),
          ),
        );
        timers.push(setTimeout(() => setFlying(false), TOSS_MS));
      });
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      fly.stopAnimation();
    };
  }, [toss, fly]);

  function again() {
    if (flying) return;
    setFlying(true);
    setOpened(NONE);
    updateWeek((w) => ({ ...w, variation: { ...w.variation, coin: ((w.variation.coin ?? 0) + 1) % MAX_VARIATIONS } }));
    setToss(toss + 1);
  }

  return (
    <Screen tone="night">
      <Pressable onPress={() => router.dismissTo('/choose')} accessibilityRole="button" accessibilityLabel="홈, 점법 고르기" style={styles.brandRow}>
        <Coin size={34} />
        <Text style={styles.brand}>돈을점지</Text>
      </Pressable>
      <Text style={styles.round}>제{info.round}회 · {info.drawDate.getMonth() + 1}월 {info.drawDate.getDate()}일(토) 추첨</Text>
      <Text style={styles.h1} accessibilityRole="header">{flying ? '엽전 한 줌을\n뿌렸어요' : '이번 주,\n엽전이 고른 여섯 수'}</Text>

      {numbers && (
        <>
          <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
            <View style={styles.grid} accessibilityLabel="이번 주 번호 카드">
              {[0, 3].map((from) => (
                <View key={from} style={styles.gridRow}>
                  {numbers.slice(from, from + 3).map((n, j) => {
                    const i = from + j;
                    const el = numberToElement(n);
                    return (
                      <NumberCard
                        key={`${variation}-${n}`}
                        look="coin"
                        n={n}
                        han={ELEMENT_HAN[el]}
                        color={ELEMENT_COLOR[el]}
                        open={opened[i]}
                        index={i}
                        onToggle={() => !flying && setOpened(opened.map((o, k) => (k === i ? !o : o)))}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
            {width > 0 && <CoinScatter t={fly} width={width} height={STAGE} cards={spots} cardSize={CARD_COIN} />}
          </View>
          <CardActions tone="saju" method="coin" round={info.round} numbers={numbers} variation={variation} onNext={again} nextText="다시 던지기" busy={flying}
            share={{
              tags: numbers.map((n) => ELEMENT_HAN[numberToElement(n)]),
              colors: numbers.map((n) => ELEMENT_COLOR[numberToElement(n)]),
              label: '엽전 던지기',
              headline: '엽전 한 줌을 뿌려 운에 맡긴 번호예요.',
            }}
          />
        </>
      )}

      <Text style={styles.note}>
        생일이나 점법 없이 1부터 45까지 고르게 뽑은 번호예요. 던져서 받은 번호는 이번 회차 동안 그대로 남아 있어요.
      </Text>
      <Disclaimer tone="saju" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, marginTop: 30, alignSelf: 'flex-start' },
  brand: { fontFamily: F.title, fontSize: 24, color: C.hanji, letterSpacing: 1 },
  round: { fontFamily: F.body, fontSize: 14, color: C.muted, marginTop: 14 },
  h1: { fontFamily: F.title, fontSize: 34, lineHeight: 39, color: C.cream, marginTop: 6 },
  grid: { gap: GAP, marginTop: STAGE + GRID_TOP },
  gridRow: { flexDirection: 'row', gap: GAP },
  note: { fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.muted, marginTop: 16 },
});
