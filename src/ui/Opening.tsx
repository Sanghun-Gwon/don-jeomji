import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, interpolate, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polyline } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { layoutOpening, type OpeningLayout } from './openingLayout';
import { C, F } from './theme';

/**
 * 앱을 열 때 나오는 오프닝.
 * 달빛 속 무녀 신 → 손바닥의 엽전이 하늘로 → 별자리로 흩어짐 → 네 글자 엽전 로고 → 엽전 구멍이 커지며 홈.
 * 모든 움직임은 시각 t(초) 하나에서 계산한다. 화면을 누르면 건너뛴다.
 */
const T = { coin: 0.75, toss: 1.2, burst: 1.95, gather: 2.75, logo: 3.05, open: 3.95, end: 4.6 };

const IMG = {
  scene: require('../../assets/opening/scene.webp'),
  glow: require('../../assets/opening/glow.webp'),
  coin: require('../../assets/opening/coin.webp'),
  point: require('../../assets/opening/point.webp'),
  sparkle: require('../../assets/opening/sparkle.webp'),
};

const AnimatedPolyline = Animated.createAnimatedComponent(Polyline);

type Clock = SharedValue<number>;

/** a초에서 b초까지 0→1 (부드럽게) */
function ramp(t: number, a: number, b: number) {
  'worklet';
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}
function easeOut(t: number, a: number, b: number) {
  'worklet';
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return 1 - (1 - x) ** 3;
}

export function Opening({ onReady, onDone }: { onReady: () => void; onDone: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const L = layoutOpening(width, height, insets.top);

  const t = useSharedValue(0);
  const alpha = useSharedValue(1);
  const started = useRef(false);
  const leaving = useRef(false);
  const [zooming, setZooming] = useState(false);

  const leave = useCallback(
    (duration: number, delay = 0) => {
      if (leaving.current) return;
      leaving.current = true;
      setTimeout(() => {
        alpha.set(withTiming(0, { duration }, () => scheduleOnRN(onDone)));
      }, delay);
    },
    [alpha, onDone],
  );

  // 그림이 준비된 뒤에 시작한다. 그래야 빈 화면이 번쩍이지 않는다.
  const start = useCallback(() => {
    if (started.current) return;
    started.current = true;
    onReady();
    if (reduced) {
      t.set(T.open - 0.05);
      leave(400, 1400);
      return;
    }
    t.set(withTiming(T.end, { duration: T.end * 1000, easing: Easing.linear }, (finished) => {
      if (finished) scheduleOnRN(onDone);
    }));
  }, [leave, onDone, onReady, reduced, t]);

  useEffect(() => {
    const id = setTimeout(start, 1500);
    return () => clearTimeout(id);
  }, [start]);

  function skip() {
    if (!started.current) return;
    cancelAnimation(t);
    setZooming(true);
    leave(220);
  }

  const root = useAnimatedStyle(() => ({ opacity: alpha.get() * (1 - ramp(t.get(), T.end - 0.12, T.end)) }));
  // 구멍이 열리는 동안에는 네 조각이 그림을 대신하고, 구멍 안쪽만 사라진다.
  const base = useAnimatedStyle(() => ({
    opacity: 1 - ramp(t.get(), T.open, T.open + 0.12),
    transform: [{ scale: interpolate(easeOut(t.get(), 0, T.open - 0.2), [0, 1], [1.07, 1]) }],
  }));
  const dark = useAnimatedStyle(() => ({ opacity: 1 - ramp(t.get(), 0.1, 1.1) }));
  const lights = useAnimatedStyle(() => ({ opacity: 1 - ramp(t.get(), T.open - 0.25, T.open) }));
  const moon = useAnimatedStyle(() => ({
    opacity: ramp(t.get(), 0, 0.5) * (1 - 0.75 * ramp(t.get(), 0.6, 1.5)) * 0.9,
    transform: [{ scale: interpolate(easeOut(t.get(), 0, 1.3), [0, 1], [0.35, 1]) }],
  }));
  const cards = useAnimatedStyle(() => ({
    opacity: ramp(t.get(), 0.6, 1.1) * (0.42 + 0.22 * Math.sin(t.get() * 5)),
  }));
  const hint = useAnimatedStyle(() => ({ opacity: 0.75 * ramp(t.get(), 0.9, 1.3) * (1 - ramp(t.get(), T.open - 0.3, T.open)) }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, root]} accessibilityViewIsModal>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={skip}
        accessibilityRole="button"
        accessibilityLabel="오프닝 건너뛰기"
        testID="opening"
      >
        <View style={[styles.stage, { left: L.stage.x, width: L.stage.w, height }]}>
          <HoleImage t={t} L={L} />
          <Animated.View style={[StyleSheet.absoluteFill, base]}>
            <Image source={IMG.scene} style={L.image} onLoad={start} fadeDuration={0} accessible={false} />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, styles.dark, dark]} />

          <Animated.View style={[StyleSheet.absoluteFill, lights]}>
            <Glow x={L.moon.x} y={L.moon.y} size={L.moon.r * 3.4} style={moon} />
            <Glow x={L.cards.x} y={L.cards.y} size={L.k * 330} style={cards} />
            {L.sparkles.map((p, i) => <Twinkle key={i} t={t} i={i} {...p} />)}
          </Animated.View>

          <Constellation t={t} L={L} />
          <TossedCoin t={t} L={L} />
          <Logo t={t} L={L} />
          {!zooming && (
            <Animated.Text style={[styles.hint, { bottom: insets.bottom + 18 }, hint]}>화면을 누르면 건너뛰어요</Animated.Text>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

function Glow({ x, y, size, style }: { x: number; y: number; size: number; style: object }) {
  return (
    <Animated.Image
      source={IMG.glow}
      fadeDuration={0}
      accessible={false}
      style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size }, style]}
    />
  );
}

function Twinkle({ t, i, x, y, size }: { t: Clock; i: number; x: number; y: number; size: number }) {
  const s = useAnimatedStyle(() => {
    const v = Math.max(0, Math.sin(t.get() * (2.6 + (i % 4) * 0.5) + i * 1.9));
    return { opacity: ramp(t.get(), 0.7, 1.3) * v, transform: [{ scale: 0.5 + v * 0.7 }] };
  });
  return (
    <Animated.Image
      source={IMG.sparkle}
      fadeDuration={0}
      accessible={false}
      style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size }, s]}
    />
  );
}

/** 손바닥 위에서 떠올라 돌면서 하늘로 올라가는 엽전 */
function TossedCoin({ t, L }: { t: Clock; L: OpeningLayout }) {
  const size = L.k * 92;
  const { hand, apex } = L;
  const s = useAnimatedStyle(() => {
    const now = t.get();
    const u = easeOut(now, T.toss, T.burst);
    const lift = ramp(now, T.coin, T.toss) * size * 0.35;
    return {
      opacity: ramp(now, T.coin, T.coin + 0.25) * (1 - ramp(now, T.burst - 0.04, T.burst + 0.12)),
      transform: [
        { translateX: hand.x + (apex.x - hand.x) * u },
        { translateY: hand.y - lift + (apex.y - hand.y + lift) * u },
      ],
    };
  });
  const spin = useAnimatedStyle(() => ({
    transform: [{ scaleX: t.get() < T.toss ? 1 : Math.max(0.06, Math.abs(Math.cos((t.get() - T.toss) * 16))) }],
  }));
  return (
    <Animated.View style={[styles.origin, s]} pointerEvents="none">
      <Image source={IMG.glow} fadeDuration={0} style={{ position: 'absolute', left: -size * 1.2, top: -size * 1.2, width: size * 2.4, height: size * 2.4, opacity: 0.75 }} />
      <Animated.Image source={IMG.coin} fadeDuration={0} style={[{ position: 'absolute', left: -size / 2, top: -size / 2, width: size, height: size }, spin]} />
    </Animated.View>
  );
}

/** i번째 별의 위치: 엽전이 터진 자리 → 별자리 → 로고 둘레로 돌며 모임 */
function starAt(L: OpeningLayout, i: number, now: number) {
  'worklet';
  const g = easeOut(now, T.burst, T.burst + 0.45);
  const c = ramp(now, T.gather, T.logo + 0.2);
  const p = L.stars[i];
  const a = i * (Math.PI / 3) - Math.PI / 2 + c * 2;
  const r = L.logo.size * 0.5 * (1 - c * 0.35);
  const x = L.apex.x + (p.x - L.apex.x) * g;
  const y = L.apex.y + (p.y - L.apex.y) * g;
  return { x: x + (L.logo.x + Math.cos(a) * r - x) * c, y: y + (L.logo.y + Math.sin(a) * r - y) * c };
}

function Constellation({ t, L }: { t: Clock; L: OpeningLayout }) {
  const line = useAnimatedProps(() => ({
    points: L.stars.map((_, i) => { const p = starAt(L, i, t.get()); return `${p.x},${p.y}`; }).join(' '),
    opacity: ramp(t.get(), T.burst + 0.15, T.burst + 0.5) * (1 - ramp(t.get(), T.gather, T.gather + 0.25)) * 0.9,
  }));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <AnimatedPolyline animatedProps={line} fill="none" stroke={C.gold} strokeWidth={1.4} />
      </Svg>
      {L.stars.map((_, i) => <Star key={i} t={t} L={L} i={i} />)}
    </View>
  );
}

function Star({ t, L, i }: { t: Clock; L: OpeningLayout; i: number }) {
  const size = L.k * 118;
  const s = useAnimatedStyle(() => {
    const p = starAt(L, i, t.get());
    return {
      opacity: ramp(t.get(), T.burst - 0.02, T.burst + 0.1) * (1 - ramp(t.get(), T.logo, T.logo + 0.2)),
      transform: [{ translateX: p.x - size / 2 }, { translateY: p.y - size / 2 }],
    };
  });
  return <Animated.Image source={IMG.point} fadeDuration={0} style={[styles.origin, { width: size, height: size }, s]} />;
}

function Logo({ t, L }: { t: Clock; L: OpeningLayout }) {
  const { x, y, size } = L.logo;
  const coin = useAnimatedStyle(() => ({
    opacity: ramp(t.get(), T.logo - 0.05, T.logo + 0.2),
    transform: [{ scale: interpolate(easeOut(t.get(), T.logo - 0.05, T.logo + 0.4), [0, 1], [0.7, 1]) + holeZoom(t.get()) * (L.zoom - 1) }],
  }));
  const glow = useAnimatedStyle(() => ({ opacity: 0.55 * ramp(t.get(), T.logo, T.logo + 0.3) * (1 - ramp(t.get(), T.open - 0.1, T.open + 0.1)) }));
  const word = useAnimatedStyle(() => ({
    opacity: ramp(t.get(), T.logo + 0.12, T.logo + 0.42) * (1 - ramp(t.get(), T.open - 0.05, T.open + 0.15)),
  }));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Glow x={x} y={y} size={size * 2.2} style={glow} />
      <Animated.Image source={IMG.coin} fadeDuration={0} style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size }, coin]} />
      <Animated.View style={[styles.word, { top: y + size * 0.56 }, word]}>
        <Text style={[styles.name, { fontSize: size * 0.3, lineHeight: size * 0.38 }]}>돈을점지</Text>
      </Animated.View>
    </View>
  );
}

/** 엽전 구멍이 커지는 정도 0→1 */
function holeZoom(t: number) {
  'worklet';
  return Math.min(1, Math.max(0, (t - T.open) / (T.end - T.open))) ** 3;
}

/** 엽전 구멍만큼 비워 둔 배경 그림. 위·아래·왼쪽·오른쪽 네 조각을 옮기기만 해서 구멍을 만든다. */
function HoleImage({ t, L }: { t: Clock; L: OpeningLayout }) {
  return (
    <>
      {(['top', 'bottom', 'left', 'right'] as const).map((side) => <HolePanel key={side} side={side} t={t} L={L} />)}
    </>
  );
}

function HolePanel({ side, t, L }: { side: 'top' | 'bottom' | 'left' | 'right'; t: Clock; L: OpeningLayout }) {
  const offset = (now: number) => {
    'worklet';
    // 구멍의 한 변은 엽전 지름의 49/200. 테두리 안쪽에 숨도록 조금 크게 잡는다.
    const half = L.logo.size * 0.128 * (1 + holeZoom(now) * (L.zoom - 1));
    if (side === 'top') return { x: 0, y: L.logo.y - half - L.stage.h };
    if (side === 'bottom') return { x: 0, y: L.logo.y + half };
    if (side === 'left') return { x: L.logo.x - half - L.stage.w, y: 0 };
    return { x: L.logo.x + half, y: 0 };
  };
  const outer = useAnimatedStyle(() => {
    const o = offset(t.get());
    return { opacity: t.get() >= T.open - 0.3 ? 1 : 0, transform: [{ translateX: o.x }, { translateY: o.y }] };
  });
  const inner = useAnimatedStyle(() => {
    const o = offset(t.get());
    return { transform: [{ translateX: -o.x }, { translateY: -o.y }] };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.clip, outer]}>
      <Animated.View style={[StyleSheet.absoluteFill, inner]}>
        <Image source={IMG.scene} style={L.image} fadeDuration={0} accessible={false} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { zIndex: 10, elevation: 10 },
  stage: { position: 'absolute', top: 0, overflow: 'hidden' },
  clip: { overflow: 'hidden' },
  dark: { backgroundColor: C.sky },
  origin: { position: 'absolute', left: 0, top: 0 },
  word: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  name: { fontFamily: F.title, color: C.cream, textShadowColor: 'rgba(16,18,48,0.8)', textShadowRadius: 10, textShadowOffset: { width: 0, height: 1 } },
  hint: { position: 'absolute', left: 0, right: 0, textAlign: 'center', fontFamily: F.body, fontSize: 13, color: C.cream, textShadowColor: 'rgba(16,18,48,0.9)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
});
