import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, View } from 'react-native';
import { TAROT_BACK } from './tarotArt';

/**
 * 사용자가 만든 타로판 그림 (design/tarot/build.py).
 * 구름과 별이 있는 위아래는 비율을 지키고, 벨벳뿐인 가운데만 늘여 어떤 화면 길이에도 테두리가 잘리지 않는다.
 */
const TOP = require('../../assets/tarot/mat-top.webp');
const MID = require('../../assets/tarot/mat-mid.webp');
const BOTTOM = require('../../assets/tarot/mat-bottom.webp');

export function TarotMat() {
  return (
    <View style={styles.mat}>
      <View style={styles.top}><Image source={TOP} resizeMode="stretch" style={styles.fill} accessible={false} /></View>
      <View style={styles.mid}><Image source={MID} resizeMode="stretch" style={styles.fill} accessible={false} /></View>
      <View style={styles.bottom}><Image source={BOTTOM} resizeMode="stretch" style={styles.fill} accessible={false} /></View>
      <LinearGradient colors={['rgba(30,6,14,0.82)', 'rgba(30,6,14,0.55)', 'rgba(30,6,14,0)']} style={styles.shade} />
    </View>
  );
}

/** 판으로 넘어가자마자 보이도록 앞 장면에서 그림을 미리 받아 둔다 */
export function TarotMatPreload() {
  return (
    <View style={styles.preload}>
      {[TOP, MID, BOTTOM, TAROT_BACK].map((s, i) => <Image key={i} source={s} style={styles.dot} accessible={false} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  mat: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  top: { width: '100%', aspectRatio: 941 / 560 },
  // 이음매가 벌어져 보이지 않게 1씩 겹친다
  mid: { width: '100%', flex: 1, marginVertical: -1 },
  bottom: { width: '100%', aspectRatio: 941 / 672 },
  shade: { position: 'absolute', top: 0, left: 0, right: 0, height: 250 },
  preload: { position: 'absolute', opacity: 0, pointerEvents: 'none' },
  dot: { width: 1, height: 1 },
});
