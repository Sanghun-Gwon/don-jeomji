import { LinearGradient } from 'expo-linear-gradient';
import { useRef, useState, type ReactNode } from 'react';
import { Animated, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { TarotMatPreload } from './TarotMat';
import { C, F, TONE } from './theme';

/** 사용자가 만든 '카드를 섞는 무녀' (design/tarot/build.py). 아래쪽 4분의 1은 글과 단추 자리로 비어 있다 */
const SCENE = require('../../assets/tarot/scene.webp');

/** 섞기 전 장면. 단추를 누르면 그림이 스러지고 타로판으로 넘어간다. children은 그림 위쪽에 얹는 머리글. */
export function TarotScene({ onShuffle, children }: { onShuffle: () => void; children: ReactNode }) {
  const fade = useRef(new Animated.Value(1)).current;
  const [size, setSize] = useState({ width: 0, height: 0 });
  // 위를 맞춰 채운다. 짧은 화면에서는 얼굴 대신 아래쪽 빈자리가 잘린다.
  const k = Math.max(size.width / 941, size.height / 1672);
  const going = useRef(false);

  function go() {
    if (going.current) return;
    going.current = true;
    Animated.timing(fade, { toValue: 0, duration: 320, useNativeDriver: Platform.OS !== 'web' }).start(onShuffle);
  }

  return (
    <>
      <Animated.View onLayout={(e) => setSize(e.nativeEvent.layout)} style={[StyleSheet.absoluteFill, styles.scene, { opacity: fade }]}>
        <Image source={SCENE} style={{ position: 'absolute', top: 0, left: (size.width - 941 * k) / 2, width: 941 * k, height: 1672 * k }} accessibilityLabel="달빛 아래에서 타로 카드를 섞는 무녀" />
        <LinearGradient colors={['rgba(20,20,46,0.8)', 'rgba(20,20,46,0.5)', 'rgba(20,20,46,0)']} style={styles.top} />
        <LinearGradient colors={['rgba(28,27,54,0)', 'rgba(28,27,54,0.9)', '#1c1b36']} locations={[0, 0.45, 1]} style={styles.shade} />
      </Animated.View>
      <TarotMatPreload />
      {children}
      <Animated.View style={[styles.bottom, { opacity: fade }]}>
        <Text style={styles.h1} accessibilityRole="header">마음속으로 바라는 것을{'\n'}떠올려 보세요</Text>
        <Text style={styles.lead}>준비되면 카드를 섞고 석 장을 골라 주세요.</Text>
        <Pressable onPress={go} accessibilityRole="button" style={styles.btn}>
          <Text style={styles.btnText}>카드 섞기</Text>
        </Pressable>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  scene: { overflow: 'hidden' },
  top: { position: 'absolute', left: 0, right: 0, top: 0, height: 165 },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 260 },
  bottom: { marginTop: 'auto' },
  h1: { fontFamily: F.title, fontSize: 28, lineHeight: 35, color: C.cream, textAlign: 'center' },
  lead: { fontFamily: F.body, fontSize: 14, lineHeight: 21, color: TONE.tarot.muted, textAlign: 'center', marginTop: 6 },
  btn: { height: 52, marginTop: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: C.gold },
  btnText: { fontFamily: F.body, fontSize: 17, color: TONE.tarot.deep },
});
