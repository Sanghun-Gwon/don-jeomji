import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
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
  /** 오프닝 그림에서 잘라 낸 장면 */
  art: ImageSourcePropType;
  /** 글자 아래에 까는 어둠의 색 (r,g,b) */
  shade: string;
}

export default function ChooseScreen() {
  const { profile, week, records, updateWeek } = useStore();
  const { sign, birthday, loading } = useStar();
  const round = currentRound().round;

  const isOpened = (m: Method) => (week.opened[m] ?? []).some(Boolean);
  const ways: Way[] = [
    {
      key: 'saju', name: '사주', tag: '태어난 때의 여덟 글자', desc: '오행과 일진으로 번호와 명당까지', ready: true,
      art: require('@/assets/bg/card-saju.webp'), shade: '58,10,24',
    },
    {
      key: 'star', name: '별자리',
      tag: sign ? `${sign.name} · ${ZODIAC_ELEMENT_LABEL[sign.element]}` : '생일이 가리키는 별',
      desc: '이번 주 별의 흐름과 달 모양으로', ready: true,
      art: require('@/assets/bg/card-star.webp'), shade: '18,26,70',
    },
    {
      key: 'tarot', name: '타로', tag: '카드 석 장을 뽑아', desc: '지금 끌리는 카드가 번호를 정해요', ready: false,
      art: require('@/assets/bg/card-tarot.webp'), shade: '30,28,62',
    },
  ];

  function go(m: Method) {
    updateWeek((w) => ({ ...w, method: m }));
    // 생년월일시는 사주를 처음 고를 때만 받는다.
    if (m === 'saju') router.push(profile ? '/saju' : '/input');
    // 별자리는 생일만 있으면 되고, 사주를 이미 넣었으면 묻지 않는다.
    if (m === 'star') router.push(birthday || loading ? '/star' : '/birthday');
  }

  return (
    <Screen tone="night">
      <View style={styles.head}>
        <Coin size={30} />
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
              style={[styles.card, { borderColor: on ? C.gold : 'rgba(217,178,95,0.4)' }]}
            >
              <Image source={w.art} resizeMode="cover" style={styles.art} accessible={false} />
              <LinearGradient
                colors={w.ready ? [`rgba(${w.shade},0.95)`, `rgba(${w.shade},0.8)`, `rgba(${w.shade},0)`] : [`rgba(${w.shade},0.96)`, `rgba(${w.shade},0.86)`, `rgba(${w.shade},0.35)`]}
                locations={[0, 0.5, 0.86]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.cardBody}>
                <Text style={styles.tag}>{w.tag}</Text>
                <Text style={styles.name}>{w.name}</Text>
                <Text style={styles.desc}>{w.desc}</Text>
                <Text style={styles.status}>{status}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <Pressable onPress={() => router.push('/coin')} accessibilityRole="button" style={styles.toss}>
        <Coin size={26} ring={false} />
        <Text style={styles.tossText}>운에 맡기기 · 엽전 던지기</Text>
      </Pressable>
      <Text style={styles.note}>
        {week.coinSeed === undefined ? '생일을 넣지 않아도 바로 번호가 나와요' : '이번 주 엽전 번호를 받았어요 · 눌러서 다시 보기'}
      </Text>
      {records.length > 0 && (
        <Pressable onPress={() => router.push('/history')} accessibilityRole="link" style={styles.history}>
          <Text style={styles.historyText}>기록한 번호 {records.length}개 · 당첨 확인 ›</Text>
        </Pressable>
      )}
    </Screen>
  );
}

const SUB = '#eadcc8';

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 30 },
  brand: { fontFamily: F.title, fontSize: 22, color: C.hanji },
  round: { marginLeft: 'auto', fontFamily: F.body, fontSize: 13, color: C.muted },
  h1: { fontFamily: F.title, fontSize: 32, lineHeight: 38, color: C.cream, marginTop: 20 },
  lead: { fontFamily: F.body, fontSize: 15, color: C.muted, marginTop: 8 },
  list: { gap: 12, marginTop: 20 },
  card: {
    height: 144, borderRadius: 16, borderWidth: 1.5, flexDirection: 'row', overflow: 'hidden',
    shadowColor: '#0a0004', shadowOpacity: 0.45, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 6,
  },
  art: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  cardBody: { flex: 1, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14 },
  tag: { fontFamily: F.body, fontSize: 13, color: SUB },
  name: { fontFamily: F.title, color: C.cream, fontSize: 28, lineHeight: 31, marginTop: 4 },
  desc: { fontFamily: F.body, color: SUB, fontSize: 14, lineHeight: 20, marginTop: 6 },
  status: { fontFamily: F.body, color: C.gold, fontSize: 13, marginTop: 'auto' },
  toss: {
    marginTop: 28, height: 56, borderRadius: 12, borderWidth: 1, borderColor: C.gold, backgroundColor: 'rgba(20,22,54,0.55)',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  tossText: { fontFamily: F.body, fontSize: 17, color: C.hanji },
  note: { fontFamily: F.body, fontSize: 13, color: SUB, textAlign: 'center', marginTop: 10 },
  history: { minHeight: 48, justifyContent: 'center', marginTop: 8 },
  historyText: { fontFamily: F.body, fontSize: 15, color: C.gold, textAlign: 'center' },
});
