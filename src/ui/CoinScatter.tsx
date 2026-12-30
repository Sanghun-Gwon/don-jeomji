import { useMemo } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { coinTracks, STEPS, type Pt } from './coinTracks';

const COIN = require('../../assets/opening/coin.webp');
const SMALL = require('../../assets/opening/coin-small.webp');
const GLOW = require('../../assets/opening/glow.webp');

/** 던진 엽전들. t가 0이면 한 줌으로 모여 있고 1이면 다 흩어졌다. 카드 위를 날아다니므로 카드보다 나중에 그린다. */
export function CoinScatter({ t, width, height, cards, cardSize }: { t: Animated.Value; width: number; height: number; cards: Pt[]; cardSize: number }) {
  const coins = useMemo(
    () =>
      coinTracks(width, height, cards, cardSize).map((c) => {
        const at = (outputRange: number[] | string[]) => t.interpolate({ inputRange: STEPS, outputRange: outputRange as number[] });
        const deg = (v: number[]) => at(v.map((d) => `${d}deg`));
        return {
          size: c.size,
          card: c.card,
          style: {
            left: -c.size / 2, top: -c.size / 2, width: c.size, height: c.size,
            opacity: at(c.opacity),
            transform: [{ translateX: at(c.x) }, { translateY: at(c.y) }, { perspective: 700 }, { rotateX: deg(c.tiltX) }, { rotateZ: deg(c.turn) }, { scale: at(c.scale) }],
          },
        };
      }),
    [t, width, height, cards, cardSize],
  );
  const flash = t.interpolate({ inputRange: [0, 0.12, 0.24, 0.6, 1], outputRange: [0.35, 0.6, 1, 0.4, 0.28] });
  return (
    <View style={[StyleSheet.absoluteFill, styles.layer]}>
      <Animated.Image source={GLOW} resizeMode="stretch" style={[styles.glow, { left: width / 2 - 170, top: height * 0.6 - 130, opacity: flash }]} />
      {coins.map((c, i) => (
        <Animated.View key={i} style={[styles.coin, c.style]}>
          <Image source={c.card === null ? COIN : SMALL} style={styles.fill} accessible={false} />
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { pointerEvents: 'none' },
  glow: { position: 'absolute', width: 340, height: 260 },
  coin: { position: 'absolute' },
  fill: { width: '100%', height: '100%' },
});
