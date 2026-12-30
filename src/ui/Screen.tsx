import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { C } from './theme';

type Tone = 'yeonji' | 'night';

const TONES: Record<Tone, [string, string, string]> = {
  yeonji: [C.glow, C.yeonji, C.night],
  night: ['#6b1424', C.night, '#1d070d'],
};

/** 연지 바탕 + 위쪽에서 번지는 둥근 빛 (시안의 radial-gradient) */
export function Backdrop({ tone = 'yeonji' }: { tone?: Tone }) {
  const [a, b, c] = TONES[tone];
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100" accessible={false}>
      <Defs>
        <RadialGradient id="g" cx="50" cy="-10" r="120" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={a} />
          <Stop offset="0.55" stopColor={b} />
          <Stop offset="1" stopColor={c} />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="100" fill="url(#g)" />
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
