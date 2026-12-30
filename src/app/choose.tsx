import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Polyline, Rect } from 'react-native-svg';
import { currentRound } from '@/domain/weekly/round';
import { ZODIAC_ELEMENT_LABEL } from '@/domain/zodiac/sunSign';
import { useStore, type Method } from '@/state/store';
import { useStar } from '@/state/useStar';
import { Coin } from '@/ui/Coin';
import { Screen } from '@/ui/Screen';
import { C, F } from '@/ui/theme';

interface Way {
  key: Method;
  name: string;
  tag: string;
  desc: string;
  ready: boolean;
  bg: string;
  fg: string;
  sub: string;
  side: string;
}

const READY: Method[] = ['saju', 'star'];

export default function ChooseScreen() {
  const { profile, week, updateWeek } = useStore();
  const { sign, birthday, loading } = useStar();
  const [note, setNote] = useState('고민되면 엽전이 하나 골라 드려요');
  const round = currentRound().round;

  const isOpened = (m: Method) => (week.opened[m] ?? []).some(Boolean);
  const ways: Way[] = [
    {
      key: 'saju', name: '사주', tag: '태어난 때의 여덟 글자', desc: '오행과 일진으로 번호와 명당까지', ready: true,
      bg: C.hanji, fg: C.ink, sub: '#6b3a2f', side: C.hanjiDark,
    },
    {
      key: 'star', name: '별자리',
      tag: sign ? `${sign.name} · ${ZODIAC_ELEMENT_LABEL[sign.element]}` : '생일이 가리키는 별',
      desc: '이번 주 별의 흐름과 달 모양으로', ready: true,
      bg: '#0b1440', fg: C.cream, sub: '#c3cff0', side: 'rgba(255,255,255,0.04)',
    },
    {
      key: 'tarot', name: '타로', tag: '카드 석 장을 뽑아', desc: '지금 끌리는 카드가 번호를 정해요', ready: false,
      bg: '#141216', fg: C.hanji, sub: '#c9b991', side: '#1d1a22',
    },
  ];

  function go(m: Method) {
    updateWeek((w) => ({ ...w, method: m }));
    // 생년월일시는 사주를 처음 고를 때만 받는다.
    if (m === 'saju') router.push(profile ? '/saju' : '/input');
    // 별자리는 생일만 있으면 되고, 사주를 이미 넣었으면 묻지 않는다.
    if (m === 'star') router.push(birthday || loading ? '/star' : '/birthday');
  }

  function toss() {
    const m = READY[Math.floor(Math.random() * READY.length)];
    const name = ways.find((w) => w.key === m)!.name;
    setNote(`엽전이 ${name}를 골랐어요`);
    go(m);
  }

  return (
    <Screen tone="night">
      <View style={styles.head}>
        <Coin size={30} hole={C.night} />
        <Text style={styles.brand}>돈을점지</Text>
        <Text style={styles.round}>제{round}회</Text>
      </View>
      <Text style={styles.h1} accessibilityRole="header">이번 주는 무엇으로{'\n'}점지받을까요?</Text>
      <Text style={styles.lead}>점법마다 이번 주 번호가 따로 나와요.</Text>

      <View style={styles.list}>
        {ways.map((w) => {
          const on = week.method === w.key;
          const status = !w.ready
            ? '준비 중'
            : w.key === 'saju' && !profile ? '태어난 때를 알려 주세요'
            : w.key === 'star' && !birthday && !loading ? '생일만 알려 주세요'
            : isOpened(w.key) ? '이번 주 번호 받음' : '아직 안 열어봤어요';
          return (
            <Pressable
              key={w.key}
              disabled={!w.ready}
              onPress={() => go(w.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: on, disabled: !w.ready }}
              accessibilityLabel={`${w.name}, ${w.desc}, ${status}`}
              style={[styles.card, { backgroundColor: w.bg, borderColor: on ? C.gold : 'transparent', opacity: w.ready ? 1 : 0.72 }]}
            >
              <View style={styles.cardBody}>
                <Text style={[styles.tag, { color: w.sub }]}>{w.tag}</Text>
                <Text style={[styles.name, { color: w.fg }]}>{w.name}</Text>
                <Text style={[styles.desc, { color: w.sub }]}>{w.desc}</Text>
                <Text style={[styles.status, { color: w.sub }]}>{status}</Text>
              </View>
              <View style={[styles.side, { backgroundColor: w.side }]}>
                {w.key === 'saju' && (
                  <View style={styles.seal}>
                    <Text style={styles.sealText}>四柱{'\n'}八字</Text>
                  </View>
                )}
                {w.key === 'star' && <StarArt />}
                {w.key === 'tarot' && <TarotArt />}
              </View>
            </Pressable>
          );
        })}
      </View>

      <Pressable onPress={toss} accessibilityRole="button" style={styles.toss}>
        <Coin size={26} hole={C.deep} ring={false} />
        <Text style={styles.tossText}>운에 맡기기 · 엽전 던지기</Text>
      </Pressable>
      <Text style={styles.note} accessibilityLiveRegion="polite">{note}</Text>
    </Screen>
  );
}

function StarArt() {
  return (
    <Svg width={84} height={84} viewBox="0 0 84 84" accessible={false}>
      <Circle cx={42} cy={42} r={38} fill="none" stroke="rgba(217,178,95,0.45)" />
      <Polyline points="14,30 28,22 40,34 54,26 64,44 52,58 70,66" fill="none" stroke={C.gold} strokeWidth={1.3} />
      <G fill={C.cream}>
        <Circle cx={14} cy={30} r={2} /><Circle cx={28} cy={22} r={2.5} /><Circle cx={40} cy={34} r={2} />
        <Circle cx={54} cy={26} r={3.2} /><Circle cx={64} cy={44} r={2.2} /><Circle cx={52} cy={58} r={2.5} />
        <Circle cx={70} cy={66} r={2} />
      </G>
    </Svg>
  );
}

function TarotArt() {
  return (
    <Svg width={62} height={96} viewBox="0 0 62 96" accessible={false}>
      <Rect x={1} y={1} width={60} height={94} rx={5} fill="#1a1720" stroke={C.gold} strokeWidth={1.4} />
      <Rect x={6} y={6} width={50} height={84} rx={3} fill="none" stroke={C.gold} strokeWidth={0.7} />
      <Circle cx={31} cy={44} r={14} fill="none" stroke={C.gold} strokeWidth={1.2} />
      <Path d="M31 26v-6M31 62v6M13 44h-6M49 44h6M18 31l-4-4M44 31l4-4M18 57l-4 4M44 57l4 4" stroke={C.gold} strokeWidth={1} />
      <Circle cx={31} cy={44} r={4} fill={C.gold} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 30 },
  brand: { fontFamily: F.title, fontSize: 22, color: C.hanji },
  round: { marginLeft: 'auto', fontFamily: F.body, fontSize: 13, color: C.muted },
  h1: { fontFamily: F.title, fontSize: 32, lineHeight: 38, color: C.cream, marginTop: 20 },
  lead: { fontFamily: F.body, fontSize: 15, color: C.muted, marginTop: 8 },
  list: { gap: 12, marginTop: 20 },
  card: {
    height: 144, borderRadius: 16, borderWidth: 2, flexDirection: 'row', overflow: 'hidden',
    shadowColor: '#0a0004', shadowOpacity: 0.45, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 6,
  },
  cardBody: { flex: 1, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14 },
  tag: { fontFamily: F.body, fontSize: 13 },
  name: { fontFamily: F.title, fontSize: 28, lineHeight: 31, marginTop: 4 },
  desc: { fontFamily: F.body, fontSize: 14, lineHeight: 20, marginTop: 6 },
  status: { fontFamily: F.body, fontSize: 13, marginTop: 'auto' },
  side: { width: 108, alignItems: 'center', justifyContent: 'center' },
  seal: {
    width: 58, height: 58, borderWidth: 2.5, borderColor: C.seal, borderRadius: 6,
    alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-6deg' }],
  },
  sealText: { fontFamily: F.title, fontSize: 20, lineHeight: 21, color: C.seal, textAlign: 'center' },
  toss: {
    marginTop: 28, height: 56, borderRadius: 12, borderWidth: 1, borderColor: C.gold,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  tossText: { fontFamily: F.body, fontSize: 17, color: C.hanji },
  note: { fontFamily: F.body, fontSize: 13, color: C.faint, textAlign: 'center', marginTop: 10 },
});
