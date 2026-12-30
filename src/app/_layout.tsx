import { GowunDodum_400Regular } from '@expo-google-fonts/gowun-dodum';
import { SongMyung_400Regular } from '@expo-google-fonts/song-myung';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { listenDrawAlarm } from '@/state/drawAlarm';
import { StoreProvider, useStore } from '@/state/store';
import { Opening } from '@/ui/Opening';
import { C } from '@/ui/theme';

SplashScreen.preventAutoHideAsync();

function Root() {
  const [fontsLoaded] = useFonts({ SongMyung_400Regular, GowunDodum_400Regular });
  const { ready } = useStore();
  const done = fontsLoaded && ready;

  // 앱을 새로 켤 때마다 한 번. 홈은 오프닝 뒤에 미리 그려 둔다.
  const [opening, setOpening] = useState(true);
  const hideSplash = useCallback(() => void SplashScreen.hideAsync(), []);
  const endOpening = useCallback(() => setOpening(false), []);

  // 추첨일 알림을 누르면 기록으로 간다.
  useEffect(() => (done ? listenDrawAlarm(() => router.push('/history')) : undefined), [done]);

  if (!done) return null;
  return (
    <View style={{ flex: 1, backgroundColor: C.yeonji }}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.yeonji }, animation: 'fade' }} />
      {opening && <Opening onReady={hideSplash} onDone={endOpening} />}
    </View>
  );
}

export default function Layout() {
  return (
    <StoreProvider>
      <Root />
    </StoreProvider>
  );
}
