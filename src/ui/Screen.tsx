import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { C } from './theme';

type Tone = 'yeonji' | 'night' | 'star';

const TONES: Record<Tone, [string, string, string]> = {
  yeonji: [C.glow, C.yeonji, C.night],
  night: ['#6b1424', C.night, '#1d070d'],
  star: ['#1a2456', '#142060', '#070c26'],
};

/** 연지 바탕 + 위쪽에서 번지는 둥근 빛 (시안의 radial-gradient) */
export function Backdrop({ tone = 'yeonji' }: { tone?: Tone }) {
  if (tone === 'star') return <StarBackdrop />;
  const [a, b, c] = TONES[tone];
  // 웹에서는 겹쳐 있는 화면들의 그라데이션 id가 한 문서에 모이므로 톤마다 달라야 한다.
  const id = `backdrop-${tone}`;
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100" accessible={false}>
      <Defs>
        <RadialGradient id={id} cx="50" cy="-10" r="120" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={a} />
          <Stop offset="0.55" stopColor={b} />
          <Stop offset="1" stopColor={c} />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="100" fill={`url(#${id})`} />
    </Svg>
  );
}

/**
 * 위쪽 연지빛에서 깊은 남청으로 넘어가는 밤하늘 (시안 '이번 주 별자리 번호').
 * 타원은 gradientTransform으로 만든다. rx/ry는 브라우저가 모르는 속성이라 웹에서 무시된다.
 */
function StarBackdrop() {
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100" accessible={false}>
      <Defs>
        <LinearGradient id="star-sky" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#1a2456" />
          <Stop offset="0.3" stopColor="#142060" />
          <Stop offset="0.6" stopColor="#0e1a4a" />
          <Stop offset="1" stopColor="#070c26" />
        </LinearGradient>
        <RadialGradient id="star-dusk" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse" gradientTransform="translate(50 0) scale(1.1 0.3)">
          <Stop offset="0" stopColor="#7a1a2c" stopOpacity={0.55} />
          <Stop offset="1" stopColor="#7a1a2c" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="star-glow" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse" gradientTransform="translate(80 35) scale(0.9 0.35)">
          <Stop offset="0" stopColor="#3a6ed2" stopOpacity={0.35} />
          <Stop offset="1" stopColor="#3a6ed2" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      {['star-sky', 'star-glow', 'star-dusk'].map((id) => (
        <Rect key={id} x="0" y="0" width="100" height="100" fill={`url(#${id})`} />
      ))}
    </Svg>
  );
}

export function Screen({
  children,
  footer,
  tone = 'yeonji',
  scroll = true,
}: {
  children: ReactNode;
  footer?: ReactNode;
  tone?: Tone;
  scroll?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const pad = { paddingTop: insets.top + 12, paddingBottom: footer ? 16 : insets.bottom + 24 };
  return (
    <View style={[styles.root, { backgroundColor: TONES[tone][1] }]}>
      <Backdrop tone={tone} />
      {scroll ? (
        <ScrollView contentContainerStyle={[styles.content, pad]}>{children}</ScrollView>
      ) : (
        <View style={[styles.content, styles.fill, pad]}>{children}</View>
      )}
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  content: { paddingHorizontal: 20, width: '100%', maxWidth: 480, alignSelf: 'center' },
});
