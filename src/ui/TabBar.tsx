import { router, usePathname, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from './theme';

const TABS: { name: string; href: Href }[] = [
  { name: '점지', href: '/saju' },
  { name: '명당', href: '/stores' },
  { name: '기록', href: '/history' },
  { name: '내 사주', href: '/input' },
];

export function TabBar() {
  const insets = useSafeAreaInsets();
  const path = usePathname();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]} accessibilityRole="tablist">
      {TABS.map((t) => {
        const on = path === t.href;
        return (
          <Pressable
            key={t.name}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => !on && router.replace(t.href)}
            style={styles.tab}
          >
            <View style={[styles.dot, on && { backgroundColor: C.gold }]} />
            <Text style={[styles.label, { color: on ? C.cream : C.faint }]}>{t.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    paddingTop: 10,
    paddingHorizontal: 8,
    backgroundColor: C.night,
    borderTopWidth: 1,
    borderTopColor: 'rgba(217,178,95,0.3)',
  },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  label: { fontFamily: F.body, fontSize: 13 },
});
