import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { PICKS, SPOTS } from '@/domain/tarot/cards';
import { TarotBack, tarotHeight } from './TarotCard';
import { C, F, TONE } from './theme';

/** 22장을 세 줄로. 한 줄이 여덟 장을 넘지 않아야 겹쳐도 손가락으로 고를 수 있다. */
const ROWS = [[0, 1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12, 13, 14], [15, 16, 17, 18, 19, 20, 21]];
const MOST = 8;
const LIFT = 14;

/** 엎어 놓은 카드에서 석 장을 고른다. 확정하기 전에는 다시 눌러 뺄 수 있다. */
export function TarotSpread({ deck, onDone }: { deck: number[]; onDone: (picks: number[]) => void }) {
  const [width, setWidth] = useState(0);
  const [chosen, setChosen] = useState<number[]>([]);
  const full = chosen.length === PICKS;
  const cardW = Math.min(76, width * 0.21);
  const step = (width - cardW) / (MOST - 1);

  function toggle(i: number) {
    if (!chosen.includes(i) && full) return;
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
    setChosen(chosen.includes(i) ? chosen.filter((c) => c !== i) : [...chosen, i]);
  }

  return (
    <>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.spread}>
        {width > 0 && ROWS.map((row, r) => (
          <View key={r} style={{ height: tarotHeight(cardW) + LIFT + 8 }}>
            {row.map((i, k) => {
              const off = k - (row.length - 1) / 2;
              const at = chosen.indexOf(i);
              const on = at >= 0;
              return (
                <Pressable
                  key={i}
                  onPress={() => toggle(i)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on, disabled: full && !on }}
                  accessibilityLabel={on ? `${i + 1}번째 카드, ${SPOTS[at]} 자리로 고름` : `${i + 1}번째 엎어 놓은 카드`}
                  style={[
                    styles.card,
                    {
                      left: width / 2 + off * step - cardW / 2,
                      // 부채처럼 가운데가 살짝 솟는다
                      top: LIFT + off * off * 0.55,
                      width: cardW, height: tarotHeight(cardW), borderRadius: cardW * 0.05,
                      transform: [{ rotate: `${off * 1.3}deg` }, { translateY: on ? -LIFT : 0 }],
                    },
                    on && styles.cardOn,
                  ]}
                >
                  <TarotBack width={on ? cardW - 4 : cardW} />
                  {full && !on && <View style={styles.cardOff} />}
                  {on && <Text allowFontScaling={false} style={styles.badge}>{at + 1}</Text>}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.spots}>
        {SPOTS.map((s, i) => (
          <Text key={s} style={[styles.spot, i < chosen.length && styles.spotOn]}>{i + 1} {s}</Text>
        ))}
      </View>
      <Pressable
        onPress={() => onDone(chosen.map((i) => deck[i]))}
        disabled={!full}
        accessibilityRole="button"
        accessibilityState={{ disabled: !full }}
        style={[styles.done, !full && styles.doneOff]}
      >
        <Text style={[styles.doneText, !full && { color: C.hanji }]}>{full ? '이 석 장 펼치기' : `${PICKS - chosen.length}장 더 골라 주세요`}</Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  spread: { marginTop: 14 },
  card: {
    position: 'absolute',
    shadowColor: '#05030c', shadowOpacity: 0.5, shadowRadius: 6, shadowOffset: { width: -2, height: 3 }, elevation: 4,
  },
  cardOn: { borderWidth: 2, borderColor: '#ffe3a0' },
  // 카드를 투명하게 하면 겹친 카드가 비치므로 어둠을 덮는다
  cardOff: { ...StyleSheet.absoluteFill, borderRadius: 4, backgroundColor: 'rgba(20,16,38,0.6)' },
  badge: {
    position: 'absolute', top: 5, left: 5, width: 24, height: 24, borderRadius: 12, overflow: 'hidden', textAlign: 'center',
    fontFamily: F.title, fontSize: 15, lineHeight: 24, color: TONE.tarot.deep, backgroundColor: C.gold,
  },
  spots: { flexDirection: 'row', gap: 8, marginTop: 6 },
  spot: {
    flex: 1, textAlign: 'center', paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: TONE.tarot.cellLine,
    fontFamily: F.body, fontSize: 14, color: TONE.tarot.muted, overflow: 'hidden',
  },
  spotOn: { borderColor: C.gold, color: C.gold },
  done: { height: 52, marginTop: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: C.gold },
  doneOff: { backgroundColor: 'rgba(239,210,154,0.14)' },
  doneText: { fontFamily: F.body, fontSize: 17, color: TONE.tarot.deep },
});
