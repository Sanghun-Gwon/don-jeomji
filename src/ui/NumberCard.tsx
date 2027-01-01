import * as Haptics from 'expo-haptics';
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { C, F, TONE } from './theme';

/** 무녀가 든 카드처럼 밤하늘에 금테를 두른 그림 (design/coin/build.py) */
const ART = {
  saju: { front: require('../../assets/cards/front-saju.webp'), back: require('../../assets/cards/back-saju.webp') },
  star: { front: require('../../assets/cards/front-star.webp'), back: require('../../assets/cards/back-star.webp') },
  tarot: { front: require('../../assets/cards/front-star.webp'), back: require('../../assets/cards/back-coin.webp') },
  coin: { front: require('../../assets/cards/front-star.webp'), back: require('../../assets/cards/back-coin.webp') },
};

/**
 * 번호 카드: 눌러서 뒤집으면 달 위에 번호가 뜬다.
 * 아래 도장은 사주와 엽전은 번호의 오행, 별자리와 타로는 그 번호를 고른 까닭.
 */
export function NumberCard({
  n, han, color, open, index, onToggle, look = 'saju',
}: { n: number; han: string; color: string; look?: keyof typeof ART; open: boolean; index: number; onToggle: () => void }) {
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
      accessibilityLabel={open ? `${n}번, ${TAG_NAME[han] ?? `${han} 기운`}` : `${index + 1}번째 카드 열기`}
      style={styles.wrap}
    >
      <Animated.View style={[styles.face, styles.back, { transform: [{ perspective: 800 }, { rotateY: back }] }]}>
        <Image source={ART[look].back} resizeMode="cover" style={styles.fill} accessible={false} />
        <Text style={[styles.backText, look !== 'saju' && { color: TONE.star.muted }]}>눌러서 열기</Text>
      </Animated.View>
      <Animated.View style={[styles.face, { transform: [{ perspective: 800 }, { rotateY: front }] }]}>
        <Image source={ART[look].front} resizeMode="cover" style={styles.fill} accessible={false} />
        <View style={styles.moon}><Text style={styles.num}>{n}</Text></View>
        <Text style={[styles.stamp, { backgroundColor: color }]}>{han}</Text>
      </Animated.View>
    </Pressable>
  );
}

const TAG_NAME: Record<string, string> = { 月: '달 모양의 수', 星: '별의 수', 牌: '카드의 수' };

const styles = StyleSheet.create({
  wrap: {
    flex: 1, height: 156, borderRadius: 10,
    shadowColor: '#140005', shadowOpacity: 0.45, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 6,
  },
  face: { ...StyleSheet.absoluteFill, borderRadius: 10, backfaceVisibility: 'hidden', overflow: 'hidden', alignItems: 'center' },
  fill: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  back: { justifyContent: 'flex-end', paddingBottom: 15 },
  backText: { fontFamily: F.body, fontSize: 13, color: C.muted },
  // 그림 속 달의 가운데(위에서 43%)
  moon: { position: 'absolute', top: '23%', height: '40%', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  num: { fontFamily: F.title, fontSize: 46, lineHeight: 52, color: '#33201c' },
  stamp: {
    position: 'absolute', bottom: 15, fontFamily: F.title, fontSize: 13, lineHeight: 17, color: C.hanjiLight,
    paddingHorizontal: 5, paddingVertical: 2, borderRadius: 3, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(239,210,154,0.7)',
  },
});
