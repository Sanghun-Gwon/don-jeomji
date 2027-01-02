import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { ELEMENT_COLOR, ELEMENT_HAN, numberToElement } from '@/domain/constants';
import { roman, SPOTS } from '@/domain/tarot/cards';
import { currentRound } from '@/domain/weekly/round';
import { MAX_VARIATIONS } from '@/domain/weekly/sajuWeekly';
import { isTarotPicks, tarotWeekly, type TarotWeekly } from '@/domain/weekly/tarotWeekly';
import { useStore } from '@/state/store';
import { Coin } from '@/ui/Coin';
import { NumberCard } from '@/ui/NumberCard';
import { Paper } from '@/ui/Paper';
import { Screen } from '@/ui/Screen';
import { TabBar } from '@/ui/TabBar';
import { TarotFlip, TarotFront } from '@/ui/TarotCard';
import { TarotMat } from '@/ui/TarotMat';
import { TarotScene } from '@/ui/TarotScene';
import { TarotSpread } from '@/ui/TarotSpread';
import { C, F, TAROT_INK, TONE } from '@/ui/theme';
import { AutoNote, CardActions, Disclaimer, StoreLink } from '@/ui/WeekParts';

const CLOSED = [false, false, false, false, false, false];

/** 카드에서 꺼낸 수는 타로 색, 나머지는 오행 색 */
const stampColor = (r: TarotWeekly, n: number) => (r.own.includes(n) ? TAROT_INK : ELEMENT_COLOR[numberToElement(n)]);

/** 타로: 엎어 놓은 22장에서 석 장을 고르면 그 카드로 이번 주 번호를 준다. 고른 카드는 한 주 동안 그대로다. */
export default function TarotHome() {
  const { week, updateWeek } = useStore();
  const info = useMemo(() => currentRound(), []);
  // 방금 골랐을 때만 카드가 차례로 뒤집힌다.
  const [fresh, setFresh] = useState(false);
  // 무녀 장면에서 섞기를 누르면 타로판으로 넘어간다.
  const [onMat, setOnMat] = useState(false);
  const variation = week.variation.tarot ?? 0;
  const opened = week.opened.tarot ?? CLOSED;
  const picks = isTarotPicks(week.tarot) ? week.tarot : null;
  const result = useMemo(() => (picks ? tarotWeekly(picks, info.round, variation) : null), [picks, info, variation]);

  const setOpened = (o: boolean[]) => updateWeek((w) => ({ ...w, method: 'tarot', opened: { ...w.opened, tarot: o } }));
  const nextCombo = () =>
    updateWeek((w) => ({
      ...w,
      variation: { ...w.variation, tarot: ((w.variation.tarot ?? 0) + 1) % MAX_VARIATIONS },
      opened: { ...w.opened, tarot: CLOSED },
    }));

  useFocusEffect(
    useCallback(() => {
      if (week.method !== 'tarot') updateWeek((w) => ({ ...w, method: 'tarot' }));
    }, [week.method, updateWeek]),
  );

  const head = (
    <>
      <View style={styles.header}>
        <Pressable onPress={() => router.dismissTo('/choose')} accessibilityRole="button" accessibilityLabel="홈, 점법 고르기" style={styles.brandRow}>
          <Coin size={34} />
          <Text style={styles.brand}>돈을점지</Text>
        </Pressable>
        <Pressable onPress={() => router.dismissTo('/choose')} accessibilityRole="button" accessibilityLabel="점법 바꾸기, 지금은 타로" style={styles.pill}>
          <Text style={styles.pillText}>타로 ▾</Text>
        </Pressable>
      </View>
      <Text style={styles.round}>제{info.round}회 · {info.drawDate.getMonth() + 1}월 {info.drawDate.getDate()}일(토) 추첨</Text>
    </>
  );

  if (!result && !onMat) {
    return (
      <Screen key="scene" tone="tarot" scroll={false} footer={<TabBar method="tarot" />}>
        <TarotScene onShuffle={() => setOnMat(true)}>{head}</TarotScene>
      </Screen>
    );
  }

  return (
    // 고르기와 결과는 길이가 달라, 바뀔 때 맨 위에서 다시 시작한다.
    <Screen key={result ? 'result' : 'pick'} tone="tarot" backdrop={result ? undefined : <TarotMat />} footer={<TabBar method="tarot" />}>
      {head}

      {result ? (
        <>
          <Text style={styles.h1} accessibilityRole="header">이번 주,{'\n'}카드가 점지한 여섯 수</Text>
          <PickedCards result={result} animate={fresh} />

          <View style={styles.grid} accessibilityLabel="이번 주 타로 번호 카드">
            {[0, 3].map((from) => (
              <View key={from} style={styles.gridRow}>
                {result.numbers.slice(from, from + 3).map((n, j) => {
                  const i = from + j;
                  return (
                    <NumberCard
                      key={`${variation}-${n}`}
                      look="tarot"
                      n={n}
                      han={result.tags[i]}
                      color={stampColor(result, n)}
                      open={opened[i]}
                      index={i}
                      onToggle={() => setOpened(opened.map((o, k) => (k === i ? !o : o)))}
                    />
                  );
                })}
              </View>
            ))}
          </View>
          <CardActions
            tone="tarot"
            method="tarot"
            round={info.round}
            numbers={result.numbers}
            variation={variation}
            share={{
              tags: result.tags,
              colors: result.numbers.map((n) => stampColor(result, n)),
              label: `이번 주 · ${result.cards[2].name}`,
              headline: result.cards[2].lines[2],
              cards: result.cards,
            }}
            onOpenAll={() => setOpened(opened.map(() => true))}
            onNext={nextCombo}
          />

          <Paper style={styles.reading}>
            <View style={styles.seal}><Text style={styles.sealText}>牌</Text></View>
            <Text style={styles.readingLabel}>이번 주 · {result.cards[2].name}</Text>
            <Text style={styles.headline}>{result.cards[2].lines[2]}</Text>
            <Text style={styles.lineSub}>{result.cards[2].keywords}</Text>
            {result.cards.slice(0, 2).map((c, i) => (
              <View key={c.id} style={styles.line}>
                <Text style={styles.lineHead}>{SPOTS[i]} · {c.name}</Text>
                <Text style={styles.lineSub}>{c.keywords}</Text>
                <Text style={styles.body}>{c.lines[i]}</Text>
              </View>
            ))}
            <Text style={[styles.body, styles.why]}>{result.body}</Text>
          </Paper>

          <AutoNote tone="tarot" />
          <StoreLink
            tone="tarot"
            title={`이번 주 카드의 명당은 ${result.direction}`}
            icon={<TarotFront card={result.cards[2]} width={34} />}
          />
        </>
      ) : (
        <>
          <Text style={styles.h1} accessibilityRole="header">끌리는 카드{'\n'}석 장을 고르세요</Text>
          <Text style={styles.lead}>펼친 카드는 추첨일까지 바뀌지 않아요.</Text>
          <TarotSpread
            onDone={(tarot) => {
              setFresh(true);
              updateWeek((w) => ({ ...w, method: 'tarot', tarot }));
            }}
          />
        </>
      )}
      {/* 판 그림 위에서는 작은 글씨가 안 읽혀, 번호가 나오는 결과에만 둔다 */}
      {result && <Disclaimer tone="tarot" />}
    </Screen>
  );
}

/** 뽑은 석 장. 누르면 그림을 크게 본다. */
function PickedCards({ result, animate }: { result: TarotWeekly; animate: boolean }) {
  const [width, setWidth] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);
  const win = useWindowDimensions();
  const cardW = (width - 20) / 3;
  const bigW = Math.min(win.width - 56, 400, (win.height - 230) / 1.5);
  const big = zoom === null ? null : result.cards[zoom];

  return (
    <>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.picked}>
        {width > 0 && result.cards.map((c, i) => (
          <Pressable
            key={c.id}
            onPress={() => setZoom(i)}
            accessibilityRole="button"
            accessibilityLabel={`${SPOTS[i]}, ${c.name} 카드, 크게 보기`}
            style={{ width: cardW }}
          >
            <TarotFlip card={c} width={cardW} animate={animate} delay={350 + i * 550} />
            <Text style={styles.spot}>{SPOTS[i]}</Text>
            <Text style={styles.cardName}>{c.name}</Text>
          </Pressable>
        ))}
      </View>
      <Modal visible={big !== null} transparent animationType="fade" onRequestClose={() => setZoom(null)}>
        {big && zoom !== null && (
          <Pressable onPress={() => setZoom(null)} accessibilityRole="button" accessibilityLabel={`${big.name} 카드, ${big.lines[zoom]} 눌러서 닫기`} style={styles.modal}>
            <TarotFront card={big} width={bigW} />
            <Text style={styles.modalHead}>{roman(big.id)} · {big.keywords}</Text>
            <Text style={styles.modalText}>{big.lines[zoom]}</Text>
            <Text style={styles.modalClose}>눌러서 닫기</Text>
          </Pressable>
        )}
      </Modal>
    </>
  );
}

const T = TONE.tarot;

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 30 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  brand: { fontFamily: F.title, fontSize: 24, color: C.hanji, letterSpacing: 1 },
  pill: { height: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: T.btnLine, backgroundColor: T.panel, justifyContent: 'center' },
  pillText: { fontFamily: F.body, fontSize: 14, color: T.muted },
  round: { fontFamily: F.body, fontSize: 14, color: T.muted, marginTop: 14, textShadowColor: 'rgba(14,12,30,0.9)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 0 } },
  h1: { fontFamily: F.title, fontSize: 34, lineHeight: 39, color: C.cream, marginTop: 6 },
  lead: { fontFamily: F.body, fontSize: 15, lineHeight: 22, color: T.muted, marginTop: 8 },
  picked: { flexDirection: 'row', gap: 10, marginTop: 18, minHeight: 210 },
  spot: { fontFamily: F.body, fontSize: 13, color: T.muted, textAlign: 'center', marginTop: 8 },
  cardName: { fontFamily: F.title, fontSize: 17, lineHeight: 22, color: C.cream, textAlign: 'center', marginTop: 2 },
  grid: { gap: 10, marginTop: 20 },
  gridRow: { flexDirection: 'row', gap: 10 },
  reading: { marginTop: 20, backgroundColor: C.hanji, borderRadius: 14, padding: 18, paddingBottom: 16 },
  seal: {
    position: 'absolute', top: 14, right: 14, width: 40, height: 40, borderWidth: 2, borderColor: TAROT_INK, borderRadius: 4,
    alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-6deg' }],
  },
  sealText: { fontFamily: F.title, fontSize: 22, lineHeight: 26, color: TAROT_INK },
  readingLabel: { fontFamily: F.body, fontSize: 13, color: TAROT_INK },
  headline: { fontFamily: F.title, fontSize: 20, lineHeight: 28, color: C.ink, marginTop: 6, marginRight: 48 },
  line: { marginTop: 12 },
  lineHead: { fontFamily: F.title, fontSize: 16, color: C.ink },
  lineSub: { fontFamily: F.body, fontSize: 13, color: TAROT_INK, marginTop: 2 },
  body: { fontFamily: F.body, fontSize: 14, lineHeight: 22, color: C.brownText, marginTop: 3 },
  why: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(74,58,51,0.2)' },
  modal: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: 'rgba(10,8,20,0.92)' },
  modalHead: { fontFamily: F.body, fontSize: 14, color: C.gold, marginTop: 16 },
  modalText: { fontFamily: F.title, fontSize: 19, lineHeight: 27, color: C.cream, textAlign: 'center', marginTop: 6 },
  modalClose: { fontFamily: F.body, fontSize: 13, color: T.muted, marginTop: 14 },
});
