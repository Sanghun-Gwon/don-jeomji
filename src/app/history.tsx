import { StyleSheet, Text } from 'react-native';
import { Screen } from '@/ui/Screen';
import { TabBar } from '@/ui/TabBar';
import { C, F } from '@/ui/theme';

/** 기록: 회차별 받은 번호와 당첨번호 대조는 다음 단계. */
export default function HistoryScreen() {
  return (
    <Screen footer={<TabBar />}>
      <Text style={styles.h1} accessibilityRole="header">기록</Text>
      <Text style={styles.body}>회차마다 점지받은 번호를 이곳에 모아 둘 거예요. 다음 업데이트에서 열려요.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  h1: { fontFamily: F.title, fontSize: 30, color: C.cream, marginTop: 30 },
  body: { fontFamily: F.body, fontSize: 15, lineHeight: 22, color: C.muted, marginTop: 10 },
});
