import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ELEMENT_COLOR, ELEMENT_HAN, numberToElement } from '@/domain/constants';
import { coinNumbers, newCoinSeed } from '@/domain/weekly/coinWeekly';
import { currentRound } from '@/domain/weekly/round';
import { MAX_VARIATIONS } from '@/domain/weekly/sajuWeekly';
import { useStore } from '@/state/store';
import { Coin } from '@/ui/Coin';
import { NumberCard } from '@/ui/NumberCard';
import { Screen } from '@/ui/Screen';
import { C, F } from '@/ui/theme';
import { CardActions, Disclaimer } from '@/ui/WeekParts';

const COIN = require('@/assets/opening/coin.webp');
const ALL = [true, true, true, true, true, true];
const NONE = ALL.map(() => false);
const TOSS_MS = 1300;
const REVEAL_MS = 130;

/** 운에 맡기기: 아무것도 묻지 않고 엽전을 던져 이번 주 번호를 준다. */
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
  const fly = useRef(new Animated.Value(0)).current;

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
          setOpened(ALL);
          setFlying(false);
          return;
        }
        Animated.timing(fly, { toValue: 1, duration: TOSS_MS, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }).start();
        ALL.forEach((_, i) => timers.push(setTimeout(() => setOpened(ALL.map((_, k) => k <= i)), TOSS_MS + i * REVEAL_MS)));
        timers.push(setTimeout(() => setFlying(false), TOSS_MS + ALL.length * REVEAL_MS));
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

  // 위로 던졌다 떨어지는 포물선
  const y = fly.interpolate({ inputRange: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1], outputRange: [0, -31, -52, -66, -70, -66, -52, -31, 0] });
  const spin = fly.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '1440deg'] });
  const scale = fly.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.15, 1] });

  return (
    <Screen tone="night">
      <Pressable onPress={() => router.dismissTo('/choose')} accessibilityRole="button" accessibilityLabel="홈, 점법 고르기" style={styles.brandRow}>
        <Coin size={34} />
        <Text style={styles.brand}>돈을점지</Text>
      </Pressable>
      <Text style={styles.round}>제{info.round}회 · {info.drawDate.getMonth() + 1}월 {info.drawDate.getDate()}일(토) 추첨</Text>
      <Text style={styles.h1} accessibilityRole="header">{flying ? '엽전을\n던졌어요' : '이번 주,\n엽전이 고른 여섯 수'}</Text>

      <View style={styles.stage}>
        <Animated.Image
          source={COIN}
          accessible={false}
          style={[styles.coin, { transform: [{ perspective: 900 }, { translateY: y }, { rotateX: spin }, { scale }] }]}
        />
      </View>

      {numbers && (
        <>
          <View style={styles.grid} accessibilityLabel="이번 주 번호 카드">
            {[0, 3].map((from) => (
              <View key={from} style={styles.gridRow}>
                {numbers.slice(from, from + 3).map((n, j) => {
                  const i = from + j;
                  const el = numberToElement(n);
                  return (
                    <NumberCard
                      key={`${variation}-${n}`}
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
          <CardActions tone="saju" method="coin" round={info.round} numbers={numbers} variation={variation} onNext={again} nextText="다시 던지기" busy={flying} />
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
  stage: { height: 165, alignItems: 'center', justifyContent: 'flex-end' },
  coin: { width: 112, height: 112 },
  grid: { gap: 10, marginTop: 20 },
  gridRow: { flexDirection: 'row', gap: 10 },
  note: { fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.muted, marginTop: 16 },
});
