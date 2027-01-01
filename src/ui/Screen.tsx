import type { ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Tone = 'saju' | 'night' | 'star' | 'tarot';

/** 오프닝 그림의 하늘, 금빛 구름, 은하수로 만든 배경 (design/backgrounds/build.py) */
const BACKDROPS = {
  saju: { image: require('../../assets/bg/saju.webp'), color: '#4f1224' },
  night: { image: require('../../assets/bg/home.webp'), color: '#262a52' },
  star: { image: require('../../assets/bg/star.webp'), color: '#1b2450' },
  tarot: { image: require('../../assets/bg/tarot.webp'), color: '#1f1c34' },
} as const;

export function Screen({
  children,
  footer,
  tone = 'saju',
  scroll = true,
  backdrop,
}: {
  children: ReactNode;
  footer?: ReactNode;
  tone?: Tone;
  scroll?: boolean;
  /** 탭 위쪽 화면에 고정해 까는 그림. 글과 함께 움직이지 않는다 */
  backdrop?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const pad = { paddingTop: insets.top + 12, paddingBottom: footer ? 16 : insets.bottom + 24 };
  return (
    <View style={[styles.root, { backgroundColor: BACKDROPS[tone].color }]}>
      <Image source={BACKDROPS[tone].image} resizeMode="cover" style={styles.backdrop} accessible={false} />
      <View style={styles.fill}>
        {backdrop && <View style={styles.fixed}><View style={styles.column}>{backdrop}</View></View>}
        {scroll ? (
          <ScrollView contentContainerStyle={[styles.content, pad]}>{children}</ScrollView>
        ) : (
          <View style={[styles.content, styles.fill, pad]}>{children}</View>
        )}
      </View>
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  backdrop: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  fill: { flex: 1 },
  fixed: { ...StyleSheet.absoluteFill, alignItems: 'center' },
  column: { flex: 1, width: '100%', maxWidth: 480 },
  content: { paddingHorizontal: 20, width: '100%', maxWidth: 480, alignSelf: 'center' },
});
