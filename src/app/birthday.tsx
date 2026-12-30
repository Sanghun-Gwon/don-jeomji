import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { isMonthDay, sunSign, ZODIAC_ELEMENT_LABEL } from '@/domain/zodiac/sunSign';
import { useStore } from '@/state/store';
import { useStar } from '@/state/useStar';
import { Coin } from '@/ui/Coin';
import { Screen } from '@/ui/Screen';
import { StarGlyph, StarSky } from '@/ui/StarArt';
import { C, F, STAR, TONE } from '@/ui/theme';

/** 별자리 점법의 입력: 양력 생일의 월과 일만 받는다. */
export default function BirthdayScreen() {
  const { setBirthday } = useStore();
  const { birthday } = useStar();
  // 고치기 전에는 저장된 생일을 보여 준다. (사주에서 가져온 생일은 화면이 뜬 뒤에 도착할 수 있다)
  const [draft, setDraft] = useState<{ m: string; d: string } | null>(null);
  const [error, setError] = useState(false);
  const { m, d } = draft ?? { m: birthday ? String(birthday.month) : '', d: birthday ? String(birthday.day) : '' };

  const valid = m !== '' && d !== '' && isMonthDay(Number(m), Number(d));
  const sign = valid ? sunSign(Number(m), Number(d)) : null;

  function edit(next: { m: string; d: string }) {
    setDraft(next);
    setError(false);
  }

  function submit() {
    if (!valid) {
      setError(true);
      return;
    }
    setBirthday({ month: Number(m), day: Number(d) });
    router.dismissTo('/star');
  }

  return (
    <Screen tone="star">
      <View style={styles.sky} pointerEvents="none"><StarSky /></View>
      <Pressable
        onPress={() => router.dismissTo('/choose')}
        accessibilityRole="button"
        accessibilityLabel="홈으로 돌아가기"
        style={styles.brandRow}
      >
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={TONE.star.muted} strokeWidth={2}>
          <Path d="M15 5l-7 7 7 7" />
        </Svg>
        <Coin size={22} ring={false} hole={STAR.sky} />
        <Text style={styles.brand}>돈을점지</Text>
      </Pressable>
      <Text style={styles.h1} accessibilityRole="header">생일을 알려주시면{'\n'}별에게 물어볼게요</Text>
      <Text style={styles.lead}>별자리는 태어난 달과 날이면 충분해요.</Text>

      <View style={styles.form}>
        <View style={styles.row}>
          <Field label="월" value={m} placeholder="2" onChange={(v) => edit({ m: v, d })} onSubmit={submit} />
          <Field label="일" value={d} placeholder="7" onChange={(v) => edit({ m, d: v })} onSubmit={submit} />
        </View>
        <View style={styles.sign} accessibilityLiveRegion="polite">
          <StarGlyph />
          <Text style={styles.signText}>
            {sign ? `${sign.name} · ${ZODIAC_ELEMENT_LABEL[sign.element]}` : '양력 생일을 넣어 주세요'}
          </Text>
        </View>
      </View>

      {error && <Text style={styles.error} accessibilityLiveRegion="polite">달력에 없는 날이에요. 월과 일을 다시 확인해 주세요.</Text>}
      <Text style={styles.privacy}>입력한 생일은 이 휴대폰에만 저장되고 밖으로 나가지 않아요.</Text>

      <Pressable onPress={submit} accessibilityRole="button" style={styles.cta}>
        <Text style={styles.ctaText}>별에게 점지받기</Text>
      </Pressable>
    </Screen>
  );
}

function Field({
  label, value, placeholder, onChange, onSubmit,
}: { label: string; value: string; placeholder: string; onChange: (v: string) => void; onSubmit: () => void }) {
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={(v) => onChange(v.replace(/[^0-9]/g, ''))}
        onSubmitEditing={onSubmit}
        keyboardType="number-pad"
        maxLength={2}
        placeholder={placeholder}
        placeholderTextColor="#b9a684"
        accessibilityLabel={label}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sky: { position: 'absolute', top: 40, right: -70, opacity: 0.35 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18, minHeight: 44, alignSelf: 'flex-start' },
  brand: { fontFamily: F.body, fontSize: 14, color: TONE.star.muted },
  h1: { fontFamily: F.title, fontSize: 32, lineHeight: 38, color: C.cream, marginTop: 6 },
  lead: { fontFamily: F.body, fontSize: 15, lineHeight: 22, color: TONE.star.muted, marginTop: 10 },
  form: { marginTop: 20, backgroundColor: C.hanji, borderRadius: 16, padding: 16, paddingVertical: 18, gap: 16 },
  row: { flexDirection: 'row', gap: 8 },
  label: { fontFamily: F.body, fontSize: 13, color: C.label },
  input: {
    height: 56, width: '100%', borderWidth: 1, borderColor: '#c9b48a', borderRadius: 8, backgroundColor: '#fbf5e8',
    paddingHorizontal: 14, fontSize: 22, color: STAR.ink, fontFamily: F.body,
  },
  sign: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 28 },
  signText: { fontFamily: F.title, fontSize: 18, color: STAR.blue },
  error: { fontFamily: F.body, fontSize: 14, color: '#ffd7c2', marginTop: 12 },
  privacy: { fontFamily: F.body, fontSize: 13, lineHeight: 20, color: TONE.star.muted, marginTop: 14, marginHorizontal: 2 },
  cta: { marginTop: 24, height: 56, borderRadius: 12, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  ctaText: { fontFamily: F.body, fontSize: 18, fontWeight: '700', color: TONE.star.deep },
});
