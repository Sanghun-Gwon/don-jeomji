import { useEffect, useState } from 'react';
import { AppState, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { numberToElement, ELEMENT_COLOR } from '@/domain/constants';
import {
  byRound, checkNumbers, drawDateOf, isClosed, summarize, wonText, type Draw, type NumberRecord, type Result,
} from '@/domain/records/records';
import { currentRound } from '@/domain/weekly/round';
import { ALARM_SUPPORTED, turnOffDrawAlarm, turnOnDrawAlarm } from '@/state/drawAlarm';
import { useStore } from '@/state/store';
import { useDraws } from '@/state/useDraws';
import { useMethod } from '@/state/useStar';
import { Paper } from '@/ui/Paper';
import { Screen } from '@/ui/Screen';
import { TabBar } from '@/ui/TabBar';
import { C, F, TONE, type MethodTone } from '@/ui/theme';
import { Disclaimer } from '@/ui/WeekParts';

const METHOD_NAME: Record<NumberRecord['method'], string> = { saju: '사주', star: '별자리', tarot: '타로', coin: '엽전' };
const RESULT_URL = 'https://www.dhlottery.co.kr/';

/** 기록: 담아 둔 번호를 회차별로 당첨번호와 맞춰 본다. */
export default function HistoryScreen() {
  const method = useMethod();
  const t = TONE[method];
  const { records, toggleRecord } = useStore();
  const now = useNow();
  // 살 수 있는 회차의 바로 앞이 마지막으로 추첨한 회차다.
  const last = currentRound(now).round - 1;
  const { draws, state, refresh } = useDraws(last);
  const latest = draws.get(Math.max(...draws.keys()));
  const groups = byRound(records);
  const sum = summarize(records, draws);

  return (
    <Screen tone={method === 'star' ? 'star' : 'yeonji'} footer={<TabBar method={method} />}>
      <Text style={styles.h1} accessibilityRole="header">기록</Text>
      <Text style={[styles.lead, { color: t.muted }]}>
        {sum.checked === 0
          ? '기록한 번호를 추첨 뒤에 당첨번호와 맞춰 드려요.'
          : `결과가 나온 번호 ${sum.checked}개 가운데 ${sum.wins === 0 ? '아직 맞은 번호는 없어요.' : `${sum.wins}개가 맞았어요. 가장 높은 등수는 ${sum.best}등이에요.`}`}
      </Text>

      {latest && <LatestDraw draw={latest} />}
      {!draws.has(last) && (
        <Waiting round={last} state={state} onRetry={refresh} tone={method} />
      )}

      <AlarmRow tone={method} />

      {groups.length === 0 ? (
        <View style={[styles.empty, { borderColor: t.chipLine }]}>
          <Text style={styles.emptyTitle}>아직 기록한 번호가 없어요</Text>
          <Text style={[styles.emptyText, { color: t.muted }]}>번호를 받은 화면에서 “기록하기”를 누르면 이곳에 모여요.</Text>
        </View>
      ) : (
        groups.map((g) => {
          const draw = draws.get(g.round);
          const date = drawDateOf(g.round);
          return (
            <View key={g.round} style={styles.group}>
              <View style={styles.groupHead}>
                <Text style={styles.h2} accessibilityRole="header">제{g.round}회</Text>
                <Text style={[styles.groupNote, { color: t.muted }]}>
                  {draw ? `당첨 ${draw.numbers.join(' ')} + ${draw.bonus}` : `${date.getMonth() + 1}월 ${date.getDate()}일(토) ${isClosed(g.round, now) ? '· 결과 기다리는 중' : '추첨'}`}
                </Text>
              </View>
              {g.records.map((r) => (
                <RecordCard key={r.numbers.join()} record={r} draw={draw} closed={isClosed(g.round, now)} onRemove={() => toggleRecord(r)} />
              ))}
            </View>
          );
        })
      )}

      {sum.wins > 0 && (
        <Text style={[styles.note, { color: t.muted }]}>
          맞은 번호의 당첨금을 모두 더하면 {wonText(sum.total)}이에요. 실제로 산 번호일 때 받는 금액이고, 세금을 떼기 전이에요.
        </Text>
      )}
      <Text style={[styles.note, { color: t.muted }]}>
        기록은 이 기기에만 저장돼요. 당첨 여부는 꼭 동행복권에서 다시 확인해 주세요.
      </Text>
      <Pressable onPress={() => Linking.openURL(RESULT_URL)} accessibilityRole="link" style={styles.link}>
        <Text style={styles.linkText}>동행복권에서 확인 ↗</Text>
      </Pressable>
      <Disclaimer tone={method} />
    </Screen>
  );
}

/** 지금 시각. 앱으로 돌아올 때마다 다시 읽어, 켜 둔 사이에 추첨이 끝났어도 결과를 받는다. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setNow(new Date()));
    return () => sub.remove();
  }, []);
  return now;
}

function Ball({ n, on = true, size = 38 }: { n: number; on?: boolean; size?: number }) {
  const color = ELEMENT_COLOR[numberToElement(n)];
  return (
    <View style={[styles.ball, { width: size, height: size, borderRadius: size / 2 }, on ? { backgroundColor: color, borderColor: color } : null]}>
      <Text style={[styles.ballText, { fontSize: size * 0.47, color: on ? C.hanjiLight : C.brownText }]}>{n}</Text>
    </View>
  );
}

function LatestDraw({ draw }: { draw: Draw }) {
  const [, m, d] = draw.date.split('-').map(Number);
  return (
    <Paper style={styles.latest}>
      <View accessible accessibilityLabel={`제${draw.round}회 당첨번호 ${draw.numbers.join(', ')}, 보너스 ${draw.bonus}, 1등 ${wonText(draw.prizes[0])}`}>
        <Text style={styles.latestTitle}>제{draw.round}회 당첨번호</Text>
        <Text style={styles.latestSub}>{m}월 {d}일 추첨 · 1등 {draw.prizes[0] > 0 ? wonText(draw.prizes[0]) : '당첨자 없음'}</Text>
        <View style={styles.balls}>
          {draw.numbers.map((n) => <Ball key={n} n={n} size={36} />)}
          <Text style={styles.plus}>+</Text>
          <Ball n={draw.bonus} size={36} />
        </View>
      </View>
    </Paper>
  );
}

function Waiting({ round, state, onRetry, tone }: { round: number; state: 'idle' | 'loading' | 'failed'; onRetry: () => void; tone: MethodTone }) {
  return (
    <View style={[styles.row, { backgroundColor: TONE[tone].panel }]}>
      <Text style={[styles.rowText, { flex: 1 }]} accessibilityLiveRegion="polite">
        {state === 'loading'
          ? `제${round}회 당첨번호를 받고 있어요…`
          : state === 'failed'
            ? `제${round}회 당첨번호를 받지 못했어요. 인터넷 연결을 확인해 주세요.`
            : `제${round}회 당첨번호가 아직 올라오지 않았어요. 토요일 밤 9시 반쯤 올라와요.`}
      </Text>
      <Pressable onPress={onRetry} disabled={state === 'loading'} accessibilityRole="button" style={[styles.small, state === 'loading' && { opacity: 0.5 }]}>
        <Text style={styles.smallText}>다시 확인</Text>
      </Pressable>
    </View>
  );
}

function AlarmRow({ tone }: { tone: MethodTone }) {
  const { drawAlarm, setDrawAlarm } = useStore();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<'denied' | 'failed' | null>(null);

  async function toggle() {
    setBusy(true);
    setProblem(null);
    try {
      if (drawAlarm) {
        await turnOffDrawAlarm();
        setDrawAlarm(false);
      } else if (await turnOnDrawAlarm()) setDrawAlarm(true);
      else setProblem('denied');
    } catch {
      setProblem('failed');
    }
    setBusy(false);
  }

  const sub = !ALARM_SUPPORTED
    ? '휴대폰에 설치한 앱에서 켤 수 있어요'
    : problem === 'denied' ? '휴대폰 설정에서 알림을 허용해 주세요'
    : problem === 'failed' ? '알림을 바꾸지 못했어요. 다시 눌러 주세요'
    : '토요일 밤 9시 40분에 결과를 확인하라고 알려 드려요';
  return (
    <View style={[styles.row, { backgroundColor: TONE[tone].panel }]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>추첨일 알림</Text>
        <Text style={[styles.rowSub, { color: TONE[tone].muted }]} accessibilityLiveRegion="polite">{sub}</Text>
      </View>
      {ALARM_SUPPORTED && problem === 'denied' && (
        <Pressable onPress={() => Linking.openSettings()} accessibilityRole="button" style={styles.small}>
          <Text style={styles.smallText}>설정 열기</Text>
        </Pressable>
      )}
      {ALARM_SUPPORTED && problem !== 'denied' && (
        <Pressable
          onPress={toggle}
          disabled={busy}
          accessibilityRole="switch"
          accessibilityLabel="추첨일 알림"
          accessibilityState={{ checked: drawAlarm, busy }}
          style={[styles.small, drawAlarm && styles.smallOn]}
        >
          <Text style={[styles.smallText, drawAlarm && { color: TONE[tone].deep }]}>{drawAlarm ? '켜짐' : '켜기'}</Text>
        </Pressable>
      )}
    </View>
  );
}

function resultText(r: Result): string {
  if (r.rank) return `${r.rank}등 · ${wonText(r.prize)}`;
  return r.matched.length ? `${r.matched.length}개 맞음` : '맞은 번호 없음';
}

function RecordCard({ record, draw, closed, onRemove }: { record: NumberRecord; draw?: Draw; closed: boolean; onRemove: () => void }) {
  // 지난 번호는 다시 받을 수 없으므로 한 번 더 묻는다.
  const [asking, setAsking] = useState(false);
  const result = draw && checkNumbers(record.numbers, draw);
  const isBonus = (n: number) => result?.rank === 2 && n === draw?.bonus;
  return (
    <Paper dim={result && !result.rank ? 0.78 : 1} style={[styles.card, result?.rank ? styles.cardWin : null]}>
      <View style={styles.cardHead}>
        <Text style={styles.cardMethod}>{METHOD_NAME[record.method]}</Text>
        <Text style={[styles.cardResult, result?.rank ? styles.cardRank : null]}>{result ? resultText(result) : closed ? '결과 대기' : '추첨 전'}</Text>
      </View>
      <View
        style={styles.balls}
        accessible
        accessibilityLabel={`${record.numbers.join(', ')}${result ? `, 맞은 번호 ${result.matched.join(', ') || '없음'}` : ''}`}
      >
        {record.numbers.map((n) => <Ball key={n} n={n} on={!result || result.matched.includes(n) || isBonus(n)} />)}
      </View>
      <View style={styles.cardFoot}>
        {asking && (
          <Pressable onPress={() => setAsking(false)} accessibilityRole="button" style={styles.textBtn}>
            <Text style={styles.textBtnText}>그대로 두기</Text>
          </Pressable>
        )}
        <Pressable onPress={() => (asking ? onRemove() : setAsking(true))} accessibilityRole="button" style={styles.textBtn}>
          <Text style={[styles.textBtnText, asking && { color: '#a12a1c' }]}>{asking ? '정말 지우기' : '지우기'}</Text>
        </Pressable>
      </View>
    </Paper>
  );
}

const styles = StyleSheet.create({
  h1: { fontFamily: F.title, fontSize: 30, color: C.cream, marginTop: 30 },
  lead: { fontFamily: F.body, fontSize: 15, lineHeight: 22, marginTop: 8 },
  latest: { marginTop: 18, borderRadius: 14, padding: 18 },
  latestTitle: { fontFamily: F.title, fontSize: 20, color: C.ink },
  latestSub: { fontFamily: F.body, fontSize: 13, color: C.label, marginTop: 3 },
  balls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  ball: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(74,58,51,0.35)' },
  ballText: { fontFamily: F.title },
  plus: { fontFamily: F.body, fontSize: 18, color: C.label },
  row: {
    marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 16,
    borderRadius: 14, borderWidth: 1, borderColor: 'rgba(217,178,95,0.4)',
  },
  rowTitle: { fontFamily: F.title, fontSize: 17, color: C.cream },
  rowSub: { fontFamily: F.body, fontSize: 13, lineHeight: 19, marginTop: 2 },
  rowText: { fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.hanji },
  small: { minHeight: 44, minWidth: 64, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  smallOn: { backgroundColor: C.gold },
  smallText: { fontFamily: F.body, fontSize: 14, color: C.hanji },
  empty: { marginTop: 20, padding: 20, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed' },
  emptyTitle: { fontFamily: F.title, fontSize: 18, color: C.cream },
  emptyText: { fontFamily: F.body, fontSize: 14, lineHeight: 21, marginTop: 6 },
  group: { marginTop: 24 },
  groupHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 },
  h2: { fontFamily: F.title, fontSize: 20, color: C.cream },
  groupNote: { fontFamily: F.body, fontSize: 13, flexShrink: 1, textAlign: 'right' },
  card: { marginTop: 10, borderRadius: 12, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 },
  cardWin: { borderWidth: 2, borderColor: C.gold },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardMethod: { fontFamily: F.body, fontSize: 14, color: C.label },
  cardResult: { fontFamily: F.body, fontSize: 14, color: C.brownText },
  cardRank: {
    fontFamily: F.title, fontSize: 15, color: C.hanjiLight, backgroundColor: C.seal,
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 3, overflow: 'hidden',
  },
  cardFoot: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
  textBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  textBtnText: { fontFamily: F.body, fontSize: 13, color: C.label },
  note: { fontFamily: F.body, fontSize: 13, lineHeight: 20, marginTop: 16 },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { fontFamily: F.body, fontSize: 14, color: C.gold },
});
