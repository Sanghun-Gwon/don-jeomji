import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { validateBirthInput } from '@/domain/saju/calcSaju';
import type { BirthInput } from '@/domain/types';
import { useStore } from '@/state/store';
import { Coin, CoinOutline } from '@/ui/Coin';
import { ForgetBirth } from '@/ui/ForgetBirth';
import { Paper } from '@/ui/Paper';
import { Screen } from '@/ui/Screen';
import { C, F } from '@/ui/theme';

/** 열두 시진 + 모름. hour는 시진 안의 대표 시각(짝수 시)으로 저장한다. */
const SIJIN: [string, string][] = [
  ['자', '23~1시'], ['축', '1~3시'], ['인', '3~5시'], ['묘', '5~7시'],
  ['진', '7~9시'], ['사', '9~11시'], ['오', '11~13시'], ['미', '13~15시'],
  ['신', '15~17시'], ['유', '17~19시'], ['술', '19~21시'], ['해', '21~23시'],
];
const UNKNOWN = SIJIN.length;

function sijinOf(hour: number | null): number {
  if (hour === null) return UNKNOWN;
  return Math.floor(((hour + 1) % 24) / 2);
}

export default function InputScreen() {
  const { profile, setProfile } = useStore();
  const [cal, setCal] = useState<'solar' | 'lunar'>(profile?.calendar ?? 'solar');
  const [y, setY] = useState(profile ? String(profile.year) : '');
  const [m, setM] = useState(profile ? String(profile.month) : '');
  const [d, setD] = useState(profile ? String(profile.day) : '');
  const [t, setT] = useState(profile ? sijinOf(profile.hour) : UNKNOWN);
  const [leap, setLeap] = useState(profile?.isLeapMonth ?? false);
  const [error, setError] = useState<string | null>(null);

  function submit() {
    const input: BirthInput = {
      calendar: cal,
      year: Number(y),
      month: Number(m),
      day: Number(d),
      hour: t === UNKNOWN ? null : t * 2,
      isLeapMonth: cal === 'lunar' && leap,
    };
    try {
      validateBirthInput(input);
      if (cal === 'solar' && new Date(input.year, input.month - 1, input.day) > new Date()) {
        throw new Error('미래 날짜는 넣을 수 없어요.');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '날짜를 다시 확인해 주세요.');
      return;
    }
    setError(null);
    setProfile(input);
    router.dismissTo('/saju');
  }

  const sijinNote = t === UNKNOWN ? '시간을 몰라도 괜찮아요' : `${SIJIN[t][0]}시 · ${SIJIN[t][1]}`;

  return (
    <Screen>
      <Pressable
        onPress={() => router.dismissTo('/choose')}
        accessibilityRole="button"
        accessibilityLabel="홈으로 돌아가기"
        style={styles.brandRow}
      >
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth={2}>
          <Path d="M15 5l-7 7 7 7" />
        </Svg>
        <Coin size={22} />
        <Text style={styles.brand}>돈을점지</Text>
      </Pressable>
      <Text style={styles.h1} accessibilityRole="header">
        태어난 때를 알려주시면{'\n'}돈길을 점지해 드립니다
      </Text>
      <Text style={styles.lead}>사주는 태어난 때의 여덟 글자로 봐서 생년월일시가 필요해요.</Text>

      <Paper style={styles.form}>
        <View style={styles.segment} accessibilityRole="radiogroup" accessibilityLabel="달력">
          {(['solar', 'lunar'] as const).map((k) => {
            const on = cal === k;
            return (
              <Pressable
                key={k}
                onPress={() => setCal(k)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={[styles.segBtn, on && { backgroundColor: C.yeonji }]}
              >
                <Text style={[styles.segText, { color: on ? C.cream : C.brownText }]}>{k === 'solar' ? '양력' : '음력'}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.dateRow}>
          <Field label="년" value={y} onChange={setY} max={4} flex={1.4} placeholder="1993" />
          <Field label="월" value={m} onChange={setM} max={2} flex={1} placeholder="2" />
          <Field label="일" value={d} onChange={setD} max={2} flex={1} placeholder="7" />
        </View>

        <View>
          <View style={styles.sijinHead}>
            <Text style={styles.fieldLabel}>태어난 시</Text>
            <Text style={styles.sijinNote}>{sijinNote}</Text>
          </View>
          <View style={styles.sijinGrid}>
            {[...SIJIN.map((s) => s[0]), '모름'].map((name, i) => {
              const on = t === i;
              return (
                <Pressable
                  key={name}
                  onPress={() => setT(i)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={i === UNKNOWN ? '시간 모름' : `${name}시 ${SIJIN[i][1]}`}
                  style={[styles.sijinBtn, on && styles.sijinOn, i === UNKNOWN && styles.sijinUnknown]}
                >
                  <Text style={[styles.sijinText, { color: on ? C.cream : C.ink }]}>{name}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {cal === 'lunar' && (
          <Pressable
            onPress={() => setLeap(!leap)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: leap }}
            style={styles.leapRow}
          >
            <View style={[styles.box, leap && { backgroundColor: C.seal, borderColor: C.seal }]}>
              {leap && (
                <Svg width={14} height={14} viewBox="0 0 24 24">
                  <Path d="M5 12l5 5 9-10" stroke={C.cream} strokeWidth={3} fill="none" />
                </Svg>
              )}
            </View>
            <Text style={styles.leapText}>음력 윤달이에요</Text>
          </Pressable>
        )}
      </Paper>

      {error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
      <Text style={styles.privacy}>입력한 생년월일시는 이 휴대폰에만 저장되고 밖으로 나가지 않아요.</Text>

      <Pressable onPress={submit} accessibilityRole="button" style={styles.cta}>
        <CoinOutline size={20} color={C.night} stroke={3} />
        <Text style={styles.ctaText}>점지받기</Text>
      </Pressable>
      <ForgetBirth tone="saju" />
    </Screen>
  );
}

function Field({
  label, value, onChange, max, flex, placeholder,
}: { label: string; value: string; onChange: (v: string) => void; max: number; flex: number; placeholder: string }) {
  return (
    <View style={{ flex, gap: 4 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={(v) => onChange(v.replace(/[^0-9]/g, ''))}
        keyboardType="number-pad"
        maxLength={max}
        placeholder={placeholder}
        placeholderTextColor="#b9a684"
        accessibilityLabel={label}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18, minHeight: 44, alignSelf: 'flex-start' },
  brand: { fontFamily: F.body, fontSize: 14, color: C.muted },
  h1: { fontFamily: F.title, fontSize: 32, lineHeight: 38, color: C.cream, marginTop: 6 },
  lead: { fontFamily: F.body, fontSize: 15, lineHeight: 22, color: C.muted, marginTop: 10 },
  form: { marginTop: 20, backgroundColor: C.hanji, borderRadius: 16, padding: 16, paddingVertical: 18, gap: 16 },
  segment: { flexDirection: 'row', backgroundColor: '#e3d2ad', borderRadius: 10, padding: 4 },
  segBtn: { flex: 1, height: 44, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  segText: { fontFamily: F.body, fontSize: 16 },
  dateRow: { flexDirection: 'row', gap: 8 },
  fieldLabel: { fontFamily: F.body, fontSize: 13, color: C.label },
  input: {
    height: 48, borderWidth: 1, borderColor: '#c9b48a', borderRadius: 8, backgroundColor: '#fbf5e8',
    paddingHorizontal: 10, fontSize: 18, color: C.ink, fontFamily: F.body,
  },
  sijinHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  sijinNote: { fontFamily: F.body, fontSize: 13, color: '#8a2a22' },
  sijinGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  sijinBtn: {
    width: '23.5%', height: 44, borderRadius: 8, borderWidth: 1, borderColor: '#c9b48a',
    backgroundColor: '#fbf5e8', alignItems: 'center', justifyContent: 'center',
  },
  sijinUnknown: { width: '23.5%' },
  sijinOn: { backgroundColor: C.yeonji, borderColor: C.yeonji },
  sijinText: { fontFamily: F.title, fontSize: 16 },
  leapRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 28 },
  box: { width: 20, height: 20, borderRadius: 4, borderWidth: 1.5, borderColor: '#9a8460', alignItems: 'center', justifyContent: 'center' },
  leapText: { fontFamily: F.body, fontSize: 14, color: C.brownText },
  error: { fontFamily: F.body, fontSize: 14, color: '#ffd7c2', marginTop: 12 },
  privacy: { fontFamily: F.body, fontSize: 13, lineHeight: 20, color: C.muted, marginTop: 14, marginHorizontal: 2 },
  cta: {
    marginTop: 24, height: 56, borderRadius: 12, backgroundColor: C.gold,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  ctaText: { fontFamily: F.body, fontSize: 18, fontWeight: '700', color: C.night },
});
