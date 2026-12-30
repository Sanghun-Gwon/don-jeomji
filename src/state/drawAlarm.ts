import { Platform } from 'react-native';

/**
 * 추첨일 알림: 매주 토요일 밤, 서버 없이 휴대폰이 스스로 띄운다.
 * 웹에는 예약 알림이 없어 drawAlarm.web.ts가 대신 쓰인다.
 * expo-notifications는 부를 때만 읽는다 (Expo Go에서는 읽기만 해도 경고가 나온다).
 */
export const ALARM_SUPPORTED = true;

const ID = 'draw-result';
const CHANNEL = 'draw';
/** 당첨번호 파일이 올라오는 21시 5분~40분을 고려한 시각 */
const HOUR = 21;
const MINUTE = 40;

/** 켜졌으면 true, 사용자가 알림을 허락하지 않았으면 false */
export async function turnOnDrawAlarm(): Promise<boolean> {
  const N = await import('expo-notifications');
  if (Platform.OS === 'android') {
    // 안드로이드 13부터는 채널이 있어야 허락을 물을 수 있다.
    await N.setNotificationChannelAsync(CHANNEL, { name: '추첨일 알림', importance: N.AndroidImportance.DEFAULT });
  }
  if (!(await N.requestPermissionsAsync()).granted) return false;
  await N.scheduleNotificationAsync({
    identifier: ID,
    content: { title: '이번 주 추첨이 끝났어요', body: '기록해 둔 번호가 맞았는지 확인해 보세요.' },
    trigger: { type: N.SchedulableTriggerInputTypes.WEEKLY, weekday: 7, hour: HOUR, minute: MINUTE, channelId: CHANNEL },
  });
  return true;
}

export async function turnOffDrawAlarm(): Promise<void> {
  const N = await import('expo-notifications');
  await N.cancelScheduledNotificationAsync(ID);
}

/** 알림을 눌러 앱을 열면 onTap을 부른다. 돌려준 함수로 그만 듣는다. */
export function listenDrawAlarm(onTap: () => void): () => void {
  let stop = () => {};
  let stopped = false;
  import('expo-notifications')
    .then((N) => {
      if (stopped) return;
      const handle = (id: string) => {
        if (id !== ID) return;
        N.clearLastNotificationResponse();
        onTap();
      };
      // 앱이 꺼져 있을 때 누른 알림
      const last = N.getLastNotificationResponse();
      if (last) handle(last.notification.request.identifier);
      const sub = N.addNotificationResponseReceivedListener((r) => handle(r.notification.request.identifier));
      stop = () => sub.remove();
    })
    .catch(() => {});
  return () => {
    stopped = true;
    stop();
  };
}
