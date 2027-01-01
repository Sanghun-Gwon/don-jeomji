import { router, usePathname, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, TONE, type MethodTone } from './theme';

const TABS: Record<MethodTone, { name: string; href: Href }[]> = {
  saju: [
    { name: '점지', href: '/saju' },
    { name: '명당', href: '/stores' },
    { name: '기록', href: '/history' },
    { name: '내 사주', href: '/input' },
  ],
  star: [
    { name: '점지', href: '/star' },
    { name: '명당', href: '/stores' },
    { name: '기록', href: '/history' },
    { name: '내 별자리', href: '/birthday' },
  ],
  tarot: [
    { name: '점지', href: '/tarot' },
    { name: '명당', href: '/stores' },
    { name: '기록', href: '/history' },
  ],
};

/** 보고 있는 점법의 탭. 점지와 마지막 탭이 점법을 따라간다. */
export function TabBar({ method }: { method: MethodTone }) {
  const insets = useSafeAreaInsets();
  const path = usePathname();
  return (
    <View style={[styles.bar, { backgroundColor: TONE[method].bar }, { paddingBottom: Math.max(insets.bottom, 12) }]} accessibilityRole="tablist">
      {TABS[method].map((t) => {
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
            <Text style={[styles.label, { color: on ? C.cream : TONE[method].faint }]}>{t.name}</Text>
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
    borderTopWidth: 1,
    borderTopColor: 'rgba(217,178,95,0.3)',
  },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  label: { fontFamily: F.body, fontSize: 13 },
});
