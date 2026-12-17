import * as Haptics from 'expo-haptics';
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { CoinOutline } from './Coin';
import { C, F } from './theme';

/** 번호 카드: 뒷면 엽전 → 눌러서 뒤집으면 한지 부적 (시안 '번호 카드') */
export function NumberCard({
  n, han, color, open, index, onToggle,
}: { n: number; han: string; color: string; open: boolean; index: number; onToggle: () => void }) {
  const flip = useRef(new Animated.Value(open ? 1 : 0)).current;
  const reduce = useRef(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((r) => (reduce.current = r)).catch(() => {});
  }, []);

  useEffect(() => {
    if (reduce.current) flip.setValue(open ? 1 : 0);
    else Animated.timing(flip, { toValue: open ? 1 : 0, duration: 380, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [open, flip]);

  function press() {
    if (!open && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
    onToggle();
  }

  const front = flip.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });
  const back = flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });

  return (
    <Pressable
      onPress={press}
      accessibilityRole="button"
      accessibilityLabel={open ? `${n}번, ${han} 기운` : `${index + 1}번째 카드 열기`}
      style={styles.wrap}
    >
      <Animated.View style={[styles.face, styles.back, { transform: [{ perspective: 800 }, { rotateY: back }] }]}>
        <CoinOutline size={48} />
        <Text style={styles.backText}>눌러서 열기</Text>
      </Animated.View>
      <Animated.View style={[styles.face, styles.front, { transform: [{ perspective: 800 }, { rotateY: front }] }]}>
        <View style={styles.frame}>
          <Text style={[styles.han, { color }]}>{han}</Text>
          <Text style={styles.num}>{n}</Text>
          <Text style={styles.stamp}>點指</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1, height: 156, borderRadius: 10,
    shadowColor: '#140005', shadowOpacity: 0.45, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 6,
  },
  face: { ...StyleSheet.absoluteFill, borderRadius: 10, backfaceVisibility: 'hidden' },
  back: {
    backgroundColor: C.cardBack, borderWidth: 1, borderColor: C.gold,
    alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  backText: { fontFamily: F.body, fontSize: 13, color: C.muted },
  front: { backgroundColor: C.hanji, padding: 6 },
  frame: {
    flex: 1, borderWidth: 1.5, borderColor: '#b8392b', borderRadius: 6,
    alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, paddingBottom: 9,
  },
  han: { fontFamily: F.title, fontSize: 15 },
  num: { fontFamily: F.title, fontSize: 46, lineHeight: 50, color: C.ink },
  stamp: {
    fontFamily: F.title, fontSize: 11, color: C.hanjiLight, backgroundColor: C.seal,
    paddingHorizontal: 4, paddingVertical: 3, borderRadius: 2, overflow: 'hidden',
  },
});
