import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Image, Platform, StyleSheet, Text, View } from 'react-native';
import { roman, type TarotCard } from '@/domain/tarot/cards';
import { TAROT_ART, TAROT_BACK, TAROT_BLANK } from './tarotArt';
import { C, F } from './theme';

/** 그림의 비율은 2:3 */
export const tarotHeight = (width: number) => width * 1.5;

export function TarotBack({ width }: { width: number }) {
  return <Image source={TAROT_BACK} resizeMode="cover" style={{ width, height: tarotHeight(width), borderRadius: width * 0.05 }} accessible={false} />;
}

/** 카드 앞면. 그림 아래 빈자리에 크면 이름을, 작으면 로마 숫자를 넣는다. */
export function TarotFront({ card, width }: { card: TarotCard; width: number }) {
  const art = TAROT_ART[card.id];
  const big = width >= 200;
  return (
    <View style={{ width, height: tarotHeight(width), borderRadius: width * 0.05, overflow: 'hidden', backgroundColor: '#1f2644' }}>
      <Image source={art ?? TAROT_BLANK ?? TAROT_BACK} resizeMode="cover" style={styles.fill} accessible={false} />
      {!art && (
        <View style={styles.moon}>
          <Text allowFontScaling={false} style={[styles.han, { fontSize: width * 0.3, lineHeight: width * 0.38 }]}>{card.han}</Text>
        </View>
      )}
      <View style={styles.plate}>
        {/* 이름 자리에 별이나 구름이 있는 그림에서도 글자가 읽히게 한다 */}
        <LinearGradient colors={['rgba(16,16,34,0)', 'rgba(16,16,34,0.78)', 'rgba(16,16,34,0.78)', 'rgba(16,16,34,0)']} locations={[0, 0.3, 0.7, 1]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.name, { fontSize: width * (big ? 0.062 : 0.09) }]}>
          {big ? card.name : roman(card.id)}
        </Text>
      </View>
    </View>
  );
}

/** 엎어 둔 카드가 delay 뒤에 뒤집힌다. animate가 아니면 처음부터 앞면이다. */
export function TarotFlip({ card, width, animate, delay }: { card: TarotCard; width: number; animate: boolean; delay: number }) {
  // 뒤집는 중에 animate가 바뀌어도 처음 정한 대로 끝까지 간다.
  const [flips] = useState(animate);
  const flip = useRef(new Animated.Value(flips ? 0 : 1)).current;

  useEffect(() => {
    if (!flips) return;
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (!alive) return;
        if (reduce) flip.setValue(1);
        else Animated.timing(flip, { toValue: 1, duration: 600, delay, useNativeDriver: Platform.OS !== 'web' }).start();
      });
    return () => {
      alive = false;
      flip.stopAnimation();
    };
  }, [flips, delay, flip]);

  const front = flip.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });
  const back = flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  return (
    <View style={{ width, height: tarotHeight(width) }}>
      <Animated.View style={[styles.face, { transform: [{ perspective: 900 }, { rotateY: back }] }]}><TarotBack width={width} /></Animated.View>
      <Animated.View style={[styles.face, { transform: [{ perspective: 900 }, { rotateY: front }] }]}><TarotFront card={card} width={width} /></Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  face: { ...StyleSheet.absoluteFill, backfaceVisibility: 'hidden' },
  // 임시 그림 속 달의 가운데(위에서 43%)
  moon: { position: 'absolute', top: '23%', height: '40%', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  han: { fontFamily: F.title, color: '#4a3020' },
  // 그림 아래의 빈자리
  plate: { position: 'absolute', top: '89.6%', height: '8.6%', left: '22%', right: '22%', alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: F.title, color: '#f0cf85' },
});
