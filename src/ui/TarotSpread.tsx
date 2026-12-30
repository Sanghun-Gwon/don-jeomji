import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { PICKS, SPOTS } from '@/domain/tarot/cards';
import { newCoinSeed } from '@/domain/weekly/coinWeekly';
import { shuffledDeck } from '@/domain/weekly/tarotWeekly';
import { TarotBack, tarotHeight } from './TarotCard';
import { cardWidth, MAT_RATIO, SHUFFLE_STEPS, STACKED, tarotTracks } from './tarotTracks';
import { C, F, TONE } from './theme';

const MAT = require('../../assets/tarot/mat.webp');
const SHUFFLE_MS = 3600;
const LIFT = 12;

type Phase = 'stacked' | 'shuffling' | 'laid';

/** 타로판. 모아 둔 카드를 섞으면 판에 깔리고, 그중 석 장을 고른다. 펼치기 전에는 다시 눌러 빼거나 다시 섞을 수 있다. */
export function TarotSpread({ onDone }: { onDone: (picks: number[]) => void }) {
  const [width, setWidth] = useState(0);
  const [phase, setPhase] = useState<Phase>('stacked');
  const [deck, setDeck] = useState<number[]>([]);
  const [chosen, setChosen] = useState<number[]>([]);
  const t = useRef(new Animated.Value(0)).current;
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      t.stopAnimation();
    };
  }, [t]);

  const cardW = cardWidth(width);
  const cardH = tarotHeight(cardW);
  const full = chosen.length === PICKS;
  const moves = useMemo(
    () =>
      tarotTracks(width).map((c) => {
        const at = (outputRange: number[] | string[]) => t.interpolate({ inputRange: SHUFFLE_STEPS, outputRange: outputRange as number[] });
        return [{ translateX: at(c.x) }, { translateY: at(c.y) }, { rotateZ: at(c.turn.map((d) => `${d}deg`)) }];
      }),
    [t, width],
  );

  async function shuffle() {
    if (phase === 'shuffling') return;
    setPhase('shuffling');
    setChosen([]);
    setDeck(shuffledDeck(newCoinSeed()));
    const reduce = await AccessibilityInfo.isReduceMotionEnabled().catch(() => false);
    if (!alive.current) return;
    if (reduce) {
      t.setValue(1);
      setPhase('laid');
      return;
    }
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const native = { easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' };
    const mix = () => {
      t.setValue(0);
      Animated.timing(t, { toValue: 1, duration: SHUFFLE_MS, ...native }).start(({ finished }) => finished && alive.current && setPhase('laid'));
    };
    // 이미 깔려 있으면 깔던 순서를 거꾸로 돌려 한 벌로 거둔 다음 섞는다.
    if (phase === 'laid') Animated.timing(t, { toValue: STACKED, duration: 600, ...native }).start(({ finished }) => finished && alive.current && mix());
    else mix();
  }

  function toggle(i: number) {
    if (!chosen.includes(i) && full) return;
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
    setChosen(chosen.includes(i) ? chosen.filter((c) => c !== i) : [...chosen, i]);
  }

  const laid = phase === 'laid';
  return (
    <>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.mat}>
        <Image source={MAT} resizeMode="stretch" style={styles.cloth} accessible={false} />
        {width > 0 && moves.map((transform, i) => {
          const at = chosen.indexOf(i);
          const on = at >= 0;
          return (
            <Animated.View key={i} style={[styles.card, { left: -cardW / 2, top: -cardH / 2, width: cardW, height: cardH, transform }]}>
              <Pressable
                onPress={() => toggle(i)}
                disabled={!laid}
                accessible={laid}
                accessibilityRole="button"
                accessibilityState={{ selected: on, disabled: !laid || (full && !on) }}
                accessibilityLabel={on ? `${i + 1}번째 카드, ${SPOTS[at]} 자리로 고름` : `${i + 1}번째 엎어 놓은 카드`}
                style={[styles.face, { borderRadius: cardW * 0.05 }, on && styles.faceOn]}
              >
                <TarotBack width={on ? cardW - 4 : cardW} />
                {full && !on && <View style={styles.faceOff} />}
                {on && <Text allowFontScaling={false} style={styles.badge}>{at + 1}</Text>}
              </Pressable>
            </Animated.View>
          );
        })}
      </View>

      {laid ? (
        <>
          <View style={styles.row}>
            {SPOTS.map((s, i) => (
              <Text key={s} style={[styles.spot, i < chosen.length && styles.spotOn]}>{i + 1} {s}</Text>
            ))}
          </View>
          <View style={styles.row}>
            <Pressable onPress={shuffle} accessibilityRole="button" style={[styles.btn, styles.again]}>
              <Text style={[styles.btnText, { color: C.hanji }]}>다시 섞기</Text>
            </Pressable>
            <Pressable
              onPress={() => onDone(chosen.map((i) => deck[i]))}
              disabled={!full}
              accessibilityRole="button"
              accessibilityState={{ disabled: !full }}
              style={[styles.btn, styles.gold, !full && styles.off]}
            >
              <Text style={[styles.btnText, !full && { color: C.hanji }]}>{full ? '석 장 펼치기' : `${PICKS - chosen.length}장 더 고르기`}</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <View style={styles.row}>
          <Pressable onPress={shuffle} disabled={phase === 'shuffling'} accessibilityRole="button" style={[styles.btn, styles.gold, phase === 'shuffling' && styles.off]}>
            <Text style={[styles.btnText, phase === 'shuffling' && { color: C.hanji }]}>{phase === 'shuffling' ? '섞는 중…' : '카드 섞기'}</Text>
          </Pressable>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  mat: { marginTop: 14, width: '100%', aspectRatio: 1 / MAT_RATIO, borderRadius: 14, overflow: 'hidden' },
  cloth: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  card: { position: 'absolute' },
  face: {
    flex: 1,
    shadowColor: '#05030c', shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: -1, height: 3 }, elevation: 4,
  },
  faceOn: { borderWidth: 2, borderColor: '#ffe3a0', transform: [{ translateY: -LIFT }] },
  // 카드를 투명하게 하면 겹친 카드가 비치므로 어둠을 덮는다
  faceOff: { ...StyleSheet.absoluteFill, borderRadius: 4, backgroundColor: 'rgba(20,16,38,0.6)' },
  badge: {
    position: 'absolute', top: 4, left: 4, width: 24, height: 24, borderRadius: 12, overflow: 'hidden', textAlign: 'center',
    fontFamily: F.title, fontSize: 15, lineHeight: 24, color: TONE.tarot.deep, backgroundColor: C.gold,
  },
  row: { flexDirection: 'row', gap: 8, marginTop: 10 },
  spot: {
    flex: 1, textAlign: 'center', paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: TONE.tarot.cellLine,
    fontFamily: F.body, fontSize: 14, color: TONE.tarot.muted, overflow: 'hidden',
  },
  spotOn: { borderColor: C.gold, color: C.gold },
  btn: { height: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  again: { flex: 1, borderWidth: 1, borderColor: TONE.tarot.btnLine },
  gold: { flex: 2, backgroundColor: C.gold },
  off: { backgroundColor: 'rgba(239,210,154,0.14)' },
  btnText: { fontFamily: F.body, fontSize: 17, color: TONE.tarot.deep },
});
