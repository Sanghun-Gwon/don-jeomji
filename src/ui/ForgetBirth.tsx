import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useStore } from '@/state/store';
import { C, F, TONE } from './theme';

/** 저장된 생년월일을 지우는 단추. 사주와 별자리가 함께 쓰므로 한꺼번에 지운다. 저장된 것이 없으면 보이지 않는다. */
export function ForgetBirth({ tone }: { tone: 'saju' | 'star' }) {
  const { profile, birthday, clearProfile } = useStore();
  const [asking, setAsking] = useState(false);
  const t = TONE[tone];
  if (!profile && !birthday) return null;

  if (!asking) {
    return (
      <Pressable onPress={() => setAsking(true)} accessibilityRole="button" style={styles.open}>
        <Text style={[styles.openText, { color: t.muted }]}>저장된 생년월일 지우기</Text>
      </Pressable>
    );
  }
  return (
    <View style={[styles.box, { backgroundColor: t.panel, borderColor: t.btnLine }]} accessibilityLiveRegion="polite">
      <Text style={styles.ask}>생년월일을 지울까요?</Text>
      <Text style={[styles.what, { color: t.muted }]}>
        사주와 별자리에 넣은 생년월일이 모두 지워져요. 기록한 번호와 타로, 엽전 번호는 그대로 남아요.
      </Text>
      <View style={styles.row}>
        <Pressable onPress={() => setAsking(false)} accessibilityRole="button" style={[styles.btn, { borderColor: t.btnLine }]}>
          <Text style={styles.btnText}>그대로 두기</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            clearProfile();
            router.dismissTo('/choose');
          }}
          accessibilityRole="button"
          style={[styles.btn, styles.remove]}
        >
          <Text style={styles.btnText}>지우기</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  open: { minHeight: 44, marginTop: 12, alignItems: 'center', justifyContent: 'center' },
  openText: { fontFamily: F.body, fontSize: 14, textDecorationLine: 'underline' },
  box: { marginTop: 20, padding: 16, borderRadius: 14, borderWidth: 1 },
  ask: { fontFamily: F.title, fontSize: 18, color: C.cream },
  what: { fontFamily: F.body, fontSize: 14, lineHeight: 21, marginTop: 6 },
  row: { flexDirection: 'row', gap: 8, marginTop: 14 },
  btn: { flex: 1, height: 48, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: F.body, fontSize: 16, color: C.cream },
  remove: { backgroundColor: C.seal, borderColor: C.seal },
});
