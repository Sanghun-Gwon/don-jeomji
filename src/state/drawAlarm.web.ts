/** 웹에는 앱이 꺼져 있을 때 울리는 예약 알림이 없다. */
export const ALARM_SUPPORTED = false;
export const turnOnDrawAlarm = async () => false;
export const turnOffDrawAlarm = async () => {};
export const listenDrawAlarm = (_onTap: () => void) => () => {};
