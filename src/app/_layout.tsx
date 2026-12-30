import { GowunDodum_400Regular } from '@expo-google-fonts/gowun-dodum';
import { SongMyung_400Regular } from '@expo-google-fonts/song-myung';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StoreProvider, useStore } from '@/state/store';
import { C } from '@/ui/theme';

SplashScreen.preventAutoHideAsync();

function Root() {
  const [fontsLoaded] = useFonts({ SongMyung_400Regular, GowunDodum_400Regular });
  const { ready } = useStore();
  const done = fontsLoaded && ready;

  useEffect(() => {
    if (done) SplashScreen.hideAsync();
  }, [done]);

  if (!done) return null;
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.yeonji }, animation: 'fade' }} />
    </>
  );
}

export default function Layout() {
  return (
    <StoreProvider>
      <Root />
    </StoreProvider>
  );
}
