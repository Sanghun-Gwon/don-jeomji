import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SHARE_H, SHARE_W, type ShareContent } from './shareCard';
import { C, F } from './theme';
import { useShareImage } from './useShareImage';

/** 결과 카드를 미리 보고 보내거나 저장하는 창 */
export function ShareSheet({ content, onClose }: { content: ShareContent; onClose: () => void }) {
  const win = useWindowDimensions();
  const width = Math.max(200, Math.min(win.width - 48, 420, ((win.height - 250) * SHARE_W) / SHARE_H));
  const image = useShareImage(content, width);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const off = busy || !image.ready;

  async function run(job: () => Promise<string | null>) {
    setBusy(true);
    setNote(null);
    try {
      setNote(await job());
    } catch {
      setNote('그림을 내보내지 못했어요. 다시 눌러 주세요.');
    }
    setBusy(false);
  }

  const { share, save } = image;
  const message = image.failed ? '그림을 만들지 못했어요. 닫고 다시 열어 주세요.' : (note ?? image.hint);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <ScrollView style={styles.back} contentContainerStyle={styles.content}>
        <Text style={styles.title} accessibilityRole="header">결과 카드</Text>
        <View style={styles.frame}>{image.preview}</View>
        <Text style={styles.privacy}>생년월일은 그림에 들어가지 않아요.</Text>
        <View style={[styles.actions, { width }]}>
          {share && (
            <Pressable onPress={() => run(async () => { await share(); return null; })} disabled={off} accessibilityRole="button" style={[styles.btn, styles.gold, off && styles.off]}>
              <Text style={[styles.btnText, styles.goldText]}>보내기</Text>
            </Pressable>
          )}
          {save && (
            <Pressable
              onPress={() => run(async () => ((await save()) ? '저장했어요.' : '휴대폰 설정에서 사진 저장을 허용해 주세요.'))}
              disabled={off}
              accessibilityRole="button"
              style={[styles.btn, share ? styles.line : styles.gold, off && styles.off]}
            >
              <Text style={[styles.btnText, !share && styles.goldText]}>{image.saveText}</Text>
            </Pressable>
          )}
        </View>
        {message && <Text style={[styles.note, { maxWidth: width }]} accessibilityLiveRegion="polite">{message}</Text>}
        <Pressable onPress={onClose} accessibilityRole="button" style={styles.close}>
          <Text style={styles.closeText}>닫기</Text>
        </Pressable>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(10,8,20,0.94)' },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 24 },
  title: { fontFamily: F.title, fontSize: 20, color: C.cream, marginBottom: 12 },
  frame: { borderRadius: 12, overflow: 'hidden' },
  privacy: { fontFamily: F.body, fontSize: 13, color: C.muted, marginTop: 10 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  btn: { flex: 1, height: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  gold: { backgroundColor: C.gold },
  line: { borderWidth: 1, borderColor: 'rgba(242,230,204,0.4)' },
  off: { opacity: 0.5 },
  btnText: { fontFamily: F.body, fontSize: 16, color: C.hanji },
  goldText: { color: C.night, fontWeight: '700' },
  note: { fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.hanji, textAlign: 'center', marginTop: 10 },
  close: { minHeight: 44, minWidth: 88, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  closeText: { fontFamily: F.body, fontSize: 15, color: C.muted },
});
