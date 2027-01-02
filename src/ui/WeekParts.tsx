import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { NumberRecord } from '@/domain/records/records';
import { SALES_CLOSE_HOUR } from '@/domain/weekly/round';
import { MAX_VARIATIONS } from '@/domain/weekly/sajuWeekly';
import { useStore } from '@/state/store';
import type { ShareReading } from './shareCard';
import { ShareSheet } from './ShareSheet';
import { C, F, TONE, type MethodTone } from './theme';

/** 점법 홈(사주, 별자리, 타로)이 함께 쓰는 조각. 색만 점법의 톤을 따른다. */

/** 동행복권 모바일 웹. 번호를 넘겨 주는 공개 API가 없어 첫 화면만 연다. */
const DHLOTTERY_URL = 'https://m.dhlottery.co.kr/';

export function Chip({ text, color, tone }: { text: string; color?: string; tone: MethodTone }) {
  const t = TONE[tone];
  return (
    <View style={[styles.chip, { backgroundColor: t.chip, borderColor: t.chipLine }, color ? { backgroundColor: color, borderColor: 'rgba(255,255,255,0.25)' } : null]}>
      <Text style={styles.chipText}>{text}</Text>
    </View>
  );
}

export function CardActions({
  numbers, round, method, variation, share, onOpenAll, onNext, nextText = '다른 조합', busy = false, tone,
}: {
  numbers: number[]; round: number; method: NumberRecord['method']; variation: number; onNext: () => void; tone: MethodTone;
  /** 공유용 카드에 번호와 함께 담을 것 */
  share: ShareReading;
  /** 없으면 '모두 열기' 단추를 두지 않는다 */
  onOpenAll?: () => void;
  nextText?: string;
  /** 번호가 나오는 중에는 누를 수 없다 */
  busy?: boolean;
}) {
  const t = TONE[tone];
  const { isRecorded, toggleRecord } = useStore();
  const record: NumberRecord = { round, method, numbers };
  const recorded = isRecorded(record);
  const text = numbers.join(' ');
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => setCopied(false), [text]);

  async function copyNumbers() {
    await Clipboard.setStringAsync(text);
    setCopied(true);
  }

  const line = [styles.btn, styles.btnLine, { borderColor: t.btnLine }];
  return (
    <>
      <View style={styles.actions}>
        {onOpenAll && (
          <Pressable onPress={onOpenAll} accessibilityRole="button" style={[styles.btn, styles.btnGold]}>
            <Text style={[styles.btnText, { color: t.deep, fontWeight: '700' }]}>모두 열기</Text>
          </Pressable>
        )}
        <Pressable onPress={onNext} disabled={busy} accessibilityRole="button" accessibilityLabel={`${nextText}, 지금 ${variation + 1}번째, 모두 ${MAX_VARIATIONS}개`} style={onOpenAll ? line : [styles.btn, styles.btnGold, busy && styles.btnBusy]}>
          <Text style={[styles.btnText, !onOpenAll && { color: t.deep, fontWeight: '700' }]}>{nextText} ({variation + 1}/{MAX_VARIATIONS})</Text>
        </Pressable>
      </View>
      <View style={styles.actions}>
        <Pressable
          onPress={() => toggleRecord(record)}
          disabled={busy}
          accessibilityRole="button"
          accessibilityState={{ selected: recorded }}
          accessibilityLabel={recorded ? '기록한 번호, 눌러서 기록 취소' : '이 번호 기록하기'}
          style={[...line, recorded && styles.btnOn]}
        >
          <Text style={[styles.btnText, recorded && { color: C.gold }]}>{recorded ? '✓ 기록했어요' : '기록하기'}</Text>
        </Pressable>
        <Pressable onPress={copyNumbers} disabled={busy} accessibilityRole="button" style={line}>
          <Text style={styles.btnText}>{copied ? '복사했어요' : '번호 복사'}</Text>
        </Pressable>
      </View>
      {recorded && (
        <Pressable onPress={() => router.push('/history')} accessibilityRole="link" style={styles.toHistory}>
          <Text style={styles.toHistoryText}>추첨이 끝나면 기록에서 당첨을 확인해요 ›</Text>
        </Pressable>
      )}
      <View style={styles.actions}>
        <Pressable
          onPress={() => {
            // 그림에 번호가 다 보이므로 닫힌 카드도 함께 연다.
            onOpenAll?.();
            setSharing(true);
          }}
          disabled={busy}
          accessibilityRole="button"
          style={line}
        >
          <Text style={styles.btnText}>결과 카드 보내기 · 저장</Text>
        </Pressable>
      </View>
      {sharing && <ShareSheet content={{ ...share, method, round, numbers }} onClose={() => setSharing(false)} />}
      <View style={styles.actions}>
        <Pressable
          onPress={() => Linking.openURL(DHLOTTERY_URL)}
          accessibilityRole="link"
          accessibilityHint="외부 브라우저에서 동행복권 사이트를 엽니다"
          style={line}
        >
          <Text style={styles.btnText}>동행복권에서 구매 ↗</Text>
        </Pressable>
      </View>
      <Text style={[styles.fixedNote, { color: t.faint }]}>
        동행복권에서는 번호를 직접 골라 넣어야 하고, 구매 시간과 한도는 동행복권 안내를 따라요.
      </Text>
    </>
  );
}

export interface StripDay {
  date: Date;
  weekday: string;
  score: number;
  past: boolean;
}

export function DayStrip({
  title, days, best, line, tone,
}: { title: string; days: StripDay[]; best: Date | null; line: string | null; tone: MethodTone }) {
  const t = TONE[tone];
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text style={styles.h2}>{title}</Text>
        <Text style={[styles.sectionNote, { color: t.muted }]}>판매 마감 토 {SALES_CLOSE_HOUR}시</Text>
      </View>
      <View style={styles.days}>
        {days.map((day) => {
          const on = best?.getTime() === day.date.getTime();
          const ink = on && { color: t.deep };
          return (
            <View
              key={day.date.getTime()}
              accessibilityLabel={`${day.weekday}요일 ${day.date.getDate()}일, 5점 중 ${day.score}점${day.past ? ', 지난 날' : ''}`}
              style={[styles.day, { backgroundColor: t.cell, borderColor: t.cellLine }, on && styles.dayBest, day.past && styles.dayPast]}
            >
              <Text style={[styles.dayW, ink]}>{day.weekday}</Text>
              <Text style={[styles.dayD, ink]}>{day.date.getDate()}</Text>
              <Text style={[styles.dots, ink]}>{'●'.repeat(day.score).padEnd(5, '·')}</Text>
            </View>
          );
        })}
      </View>
      {line && <Text style={styles.bestLine}>{line}</Text>}
    </View>
  );
}

export function AutoNote({ tone }: { tone: MethodTone }) {
  return (
    <View style={styles.autoBox}>
      <Text style={[styles.autoText, { color: TONE[tone].muted }]}>
        점지 번호는 언제 어디서 사도 같아요. {tone === 'tarot' ? '명당은' : '길일과 명당은'} 자동(랜덤)으로 한 장 더 살 때 기운을 보태는 곳이에요.
      </Text>
    </View>
  );
}

export function StoreLink({ title, icon, tone }: { title: string; icon: ReactNode; tone: MethodTone }) {
  const t = TONE[tone];
  return (
    <Pressable onPress={() => router.replace('/stores')} accessibilityRole="link" style={[styles.store, { backgroundColor: t.panel }]}>
      {icon}
      <View style={{ flex: 1 }}>
        <Text style={[styles.storeSub, { color: t.muted }]}>자동으로 한 장 더 산다면</Text>
        <Text style={styles.storeMain}>{title}</Text>
      </View>
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={C.gold} strokeWidth={2}>
        <Path d="M9 5l7 7-7 7" />
      </Svg>
    </Pressable>
  );
}

const FUN: Record<MethodTone, string> = { saju: '운세', star: '별점', tarot: '타로' };

export function Disclaimer({ tone }: { tone: MethodTone }) {
  return (
    <Text style={[styles.disclaimer, { color: TONE[tone].faint }]}>
      재미로 보는 {FUN[tone]}입니다. 당첨 확률을 높이지 않으며, 복권 구매는 만 19세 이상만 할 수 있어요.
    </Text>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  chipText: { fontFamily: F.body, fontSize: 13, color: C.hanji },
  actions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  btn: { flex: 1, height: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  btnBusy: { opacity: 0.5 },
  btnGold: { backgroundColor: C.gold },
  btnLine: { borderWidth: 1 },
  btnOn: { borderColor: C.gold, backgroundColor: 'rgba(217,178,95,0.12)' },
  toHistory: { minHeight: 44, justifyContent: 'center', alignItems: 'center', marginBottom: -8 },
  toHistoryText: { fontFamily: F.body, fontSize: 14, color: C.gold },
  btnText: { fontFamily: F.body, fontSize: 16, color: C.hanji },
  fixedNote: { fontFamily: F.body, fontSize: 13, lineHeight: 19, marginTop: 8 },
  section: { marginTop: 18 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  h2: { fontFamily: F.title, fontSize: 20, color: C.cream },
  sectionNote: { fontFamily: F.body, fontSize: 13 },
  days: { flexDirection: 'row', gap: 5, marginTop: 10 },
  day: { flex: 1, borderRadius: 8, paddingTop: 8, paddingBottom: 7, alignItems: 'center', borderWidth: 1 },
  dayBest: { backgroundColor: C.gold, borderColor: C.gold },
  dayPast: { opacity: 0.45 },
  dayW: { fontFamily: F.body, fontSize: 13, color: C.hanji },
  dayD: { fontFamily: F.title, fontSize: 17, color: C.hanji, marginTop: 2 },
  dots: { fontSize: 8, color: C.hanji, marginTop: 3, letterSpacing: 0.5 },
  bestLine: { fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.hanji, marginTop: 8 },
  autoBox: {
    marginTop: 14, padding: 12, borderRadius: 10, borderWidth: 1, borderStyle: 'dashed',
    borderColor: 'rgba(217,178,95,0.45)',
  },
  autoText: { fontFamily: F.body, fontSize: 13, lineHeight: 20 },
  store: {
    marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 16,
    borderRadius: 14, borderWidth: 1, borderColor: 'rgba(217,178,95,0.55)',
  },
  storeSub: { fontFamily: F.body, fontSize: 13 },
  storeMain: { fontFamily: F.title, fontSize: 18, color: C.cream, marginTop: 2 },
  disclaimer: { fontFamily: F.body, fontSize: 12, lineHeight: 18, marginTop: 16 },
});
