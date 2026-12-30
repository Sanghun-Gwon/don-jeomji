import { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { distanceText, naverMapUrls, type FoundStore, type LottoStore, type Region } from '@/domain/stores/stores';
import type { StoreFinder } from '@/state/useStoreFinder';
import { Paper } from './Paper';
import { C, F, TONE, type MethodTone } from './theme';

async function openNaverMap(store: LottoStore) {
  const { app, web } = naverMapUrls(store);
  if (Platform.OS === 'web') {
    await Linking.openURL(web);
    return;
  }
  // 네이버지도 앱이 없으면 openURL이 실패하므로 웹으로 연다.
  await Linking.openURL(app).catch(() => Linking.openURL(web));
}

/** 접어 둔 목록. 처음에는 first개만 보이고 누를 때마다 10개씩 더 연다. */
export function StoreSection({
  title, stores, first, luckyTag, tagColor, showDistance, tone,
}: {
  title: string;
  stores: FoundStore[];
  first: number;
  /** 길한 곳 카드 위에 붙는 말 */
  luckyTag: string;
  tagColor: string;
  /** 지역으로 찾았을 때는 내 위치를 모르므로 거리를 적지 않는다 */
  showDistance: boolean;
  tone: MethodTone;
}) {
  const [limit, setLimit] = useState(first);
  if (stores.length === 0) return null;
  const rest = stores.length - limit;
  return (
    <View style={styles.section}>
      <Text style={styles.h2} accessibilityRole="header">{title} {stores.length}곳</Text>
      {stores.slice(0, limit).map((s) => (
        <StoreCard key={`${s.name}|${s.address}`} store={s} tag={s.lucky ? luckyTag : null} tagColor={tagColor} showDistance={showDistance} />
      ))}
      {rest > 0 && (
        <Pressable onPress={() => setLimit(limit + 10)} accessibilityRole="button" style={[styles.more, { borderColor: TONE[tone].btnLine }]}>
          <Text style={styles.moreText}>{Math.min(10, rest)}곳 더 보기</Text>
        </Pressable>
      )}
    </View>
  );
}

function StoreCard({ store: s, tag, tagColor, showDistance }: { store: FoundStore; tag: string | null; tagColor: string; showDistance: boolean }) {
  return (
    <Paper dim={tag ? 1 : 0.75} style={[styles.card, tag ? styles.cardLucky : null]}>
      <View style={styles.cardTop}>
        <View style={{ flex: 1 }}>
          {tag && <Text style={[styles.tag, { color: tagColor }]}>{tag}</Text>}
          <Text style={styles.name}>{s.name}</Text>
          {showDistance && <Text style={styles.dist}>{s.wind} {distanceText(s.km)}</Text>}
          <Text style={styles.address}>{s.address}</Text>
        </View>
        <View style={[styles.stamp, s.wins === 0 && styles.stampNone]} accessible accessibilityLabel={s.wins ? `1등 배출 ${s.wins}회` : '1등 기록 없음'}>
          <Text style={styles.stampNum}>{s.wins ? `${s.wins}회` : '–'}</Text>
          <Text style={styles.stampText}>1등 배출</Text>
        </View>
      </View>
      <View style={styles.cardBottom}>
        <Text style={styles.last}>{s.lastWin ? `최근 1등 제${s.lastWin}회` : s.wins ? '' : '1등 기록 없음'}</Text>
        <Pressable onPress={() => openNaverMap(s)} accessibilityRole="link" accessibilityLabel={`${s.name} 네이버지도로 보기`} style={styles.map}>
          <Text style={styles.mapText}>네이버지도로 보기</Text>
        </Pressable>
      </View>
    </Paper>
  );
}

/** 찾을 기준 고르기: 내 위치 또는 시/군/구 */
export function WherePanel({ finder, tone }: { finder: StoreFinder; tone: MethodTone }) {
  const { locate, mode, region, regions } = finder;
  const [picking, setPicking] = useState(false);
  const [sido, setSido] = useState<string | null>(region?.sido ?? null);
  const t = TONE[tone];
  const locating = locate === 'locating';

  function choose(r: Region) {
    finder.pickRegion(r);
    setPicking(false);
  }

  return (
    <View style={styles.where}>
      <View style={styles.whereRow}>
        <Pressable
          onPress={() => {
            setPicking(false);
            finder.useMyPosition();
          }}
          disabled={locating}
          accessibilityRole="button"
          style={[styles.btn, mode === null ? styles.btnGold : { borderWidth: 1, borderColor: t.btnLine }]}
        >
          <Text style={[styles.btnText, mode === null && { color: t.deep, fontWeight: '700' }]}>{locating ? '찾는 중…' : mode === 'position' ? '위치 다시 찾기' : '내 위치로 찾기'}</Text>
        </Pressable>
        <Pressable
          onPress={() => setPicking(!picking)}
          accessibilityRole="button"
          accessibilityState={{ expanded: picking }}
          style={[styles.btn, { borderWidth: 1, borderColor: t.btnLine }]}
        >
          <Text style={styles.btnText}>{picking ? '닫기' : '지역 고르기'}</Text>
        </Pressable>
      </View>
      {locate === 'denied' && (
        <Text style={[styles.hint, { color: t.muted }]} accessibilityLiveRegion="polite">위치를 허락하지 않으셨어요. 지역을 골라도 볼 수 있어요.</Text>
      )}
      {locate === 'failed' && (
        <Text style={[styles.hint, { color: t.muted }]} accessibilityLiveRegion="polite">지금 위치를 찾지 못했어요. 다시 누르거나 지역을 골라 주세요.</Text>
      )}
      {mode === null && !picking && locate === 'idle' && (
        <Text style={[styles.hint, { color: t.muted }]}>위치는 가까운 판매점을 찾는 데만 쓰고, 저장하거나 밖으로 보내지 않아요.</Text>
      )}
      {picking && (
        <View style={[styles.picker, { backgroundColor: t.panel }]}>
          <Options items={[...regions.keys()]} selected={sido} onPick={setSido} tone={tone} />
          {sido && (
            <>
              <View style={styles.rule} />
              <Options
                items={regions.get(sido) ?? []}
                selected={region?.sido === sido ? region.sigungu : null}
                onPick={(sigungu) => choose({ sido, sigungu })}
                tone={tone}
              />
            </>
          )}
        </View>
      )}
    </View>
  );
}

function Options({ items, selected, onPick, tone }: { items: string[]; selected: string | null; onPick: (v: string) => void; tone: MethodTone }) {
  const t = TONE[tone];
  return (
    <View style={styles.options}>
      {items.map((item) => {
        const on = item === selected;
        return (
          <Pressable
            key={item}
            onPress={() => onPick(item)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={[styles.option, { borderColor: t.chipLine, backgroundColor: on ? C.gold : t.chip }]}
          >
            <Text style={[styles.optionText, on && { color: t.deep }]}>{item}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 18, gap: 10 },
  h2: { fontFamily: F.title, fontSize: 20, color: C.cream },
  card: { backgroundColor: C.hanjiDark, borderRadius: 14, padding: 14, paddingBottom: 12, borderWidth: 1, borderColor: 'transparent' },
  cardLucky: { backgroundColor: C.hanjiLight, borderColor: C.gold },
  cardTop: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  tag: { fontFamily: F.body, fontSize: 13 },
  name: { fontFamily: F.title, fontSize: 20, lineHeight: 26, color: C.ink, marginTop: 2 },
  dist: { fontFamily: F.body, fontSize: 14, color: C.brownText, marginTop: 2 },
  address: { fontFamily: F.body, fontSize: 13, lineHeight: 19, color: C.label, marginTop: 2 },
  stamp: { alignItems: 'center', borderWidth: 1.5, borderColor: C.seal, borderRadius: 6, paddingVertical: 5, paddingHorizontal: 8 },
  stampNone: { opacity: 0.55 },
  stampNum: { fontFamily: F.title, fontSize: 20, lineHeight: 22, color: '#a8321f' },
  stampText: { fontFamily: F.body, fontSize: 11, color: '#a8321f', marginTop: 2 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 8 },
  last: { flex: 1, fontFamily: F.body, fontSize: 13, color: C.label },
  map: { height: 44, paddingHorizontal: 14, borderRadius: 8, backgroundColor: '#2a1a16', justifyContent: 'center' },
  mapText: { fontFamily: F.body, fontSize: 14, color: C.hanji },
  more: { height: 48, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontFamily: F.body, fontSize: 15, color: C.hanji },
  where: { marginTop: 14 },
  whereRow: { flexDirection: 'row', gap: 8 },
  btn: { flex: 1, height: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  btnGold: { backgroundColor: C.gold },
  btnText: { fontFamily: F.body, fontSize: 16, color: C.hanji },
  hint: { fontFamily: F.body, fontSize: 13, lineHeight: 19, marginTop: 8 },
  picker: { marginTop: 10, borderRadius: 14, padding: 12, gap: 12 },
  rule: { height: 1, backgroundColor: 'rgba(217,178,95,0.3)' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  option: { minHeight: 44, minWidth: 52, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  optionText: { fontFamily: F.body, fontSize: 15, color: C.hanji },
});
