import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { BirthInput } from '@/domain/types';
import type { Birthday } from '@/domain/weekly/starWeekly';
import type { Region } from '@/domain/stores/stores';
import { hasRecord, toggleRecord, type NumberRecord } from '@/domain/records/records';
import { currentRound } from '@/domain/weekly/round';

/**
 * 기기 안에만 저장하는 앱 상태.
 * - profile: 생년월일시 (기기 밖으로 나가지 않음)
 * - birthday: 별자리 점법용 생일(월·일). 사주를 이미 넣었으면 없어도 된다
 * - week: 이번 회차에 고른 점법, 보고 있는 조합, 연 카드
 *   회차가 바뀌면 새로 시작한다.
 * - records: 사용자가 기록해 둔 번호. 회차가 바뀌거나 생일을 지워도 남는다
 */

/** coin(엽전 던지기)은 번호만 주므로 week.method로는 고르지 않는다 */
export type Method = 'saju' | 'star' | 'tarot' | 'coin';

export interface WeekState {
  round: number;
  method: Method | null;
  /** 점법별로 보고 있는 조합 번호 (0부터) */
  variation: Partial<Record<Method, number>>;
  /** 점법별로 연 카드 */
  opened: Partial<Record<Method, boolean[]>>;
  /** 이번 회차에 엽전을 처음 던질 때 정한 값. 아직 안 던졌으면 없다 */
  coinSeed?: number;
  /** 이번 회차에 고른 타로 카드 석 장의 번호, 고른 순서대로. 아직 안 골랐으면 없다 */
  tarot?: number[];
}

interface Saved {
  profile: BirthInput | null;
  /** 예전 버전에서 저장한 값에는 없다 */
  birthday?: Birthday | null;
  /** 판매점을 찾을 때 고른 지역. 위치(좌표)는 저장하지 않는다 */
  region?: Region | null;
  week: WeekState | null;
  records?: NumberRecord[];
  /** 추첨일 알림을 켰는지 */
  drawAlarm?: boolean;
}

const KEY = 'don-jeomji/v1';

interface Store {
  ready: boolean;
  profile: BirthInput | null;
  birthday: Birthday | null;
  region: Region | null;
  week: WeekState;
  records: NumberRecord[];
  drawAlarm: boolean;
  setDrawAlarm: (on: boolean) => void;
  /** 없으면 기록하고, 있으면 지운다 */
  toggleRecord: (r: NumberRecord) => void;
  isRecorded: (r: NumberRecord) => boolean;
  setRegion: (r: Region | null) => void;
  setBirthday: (b: Birthday) => void;
  setProfile: (p: BirthInput) => void;
  /** 사주와 별자리의 생년월일을 지운다. 기록, 타로, 엽전, 고른 지역은 그대로 둔다 */
  clearProfile: () => void;
  updateWeek: (fn: (w: WeekState) => WeekState) => void;
}

const NO_RECORDS: NumberRecord[] = [];

const Ctx = createContext<Store | null>(null);

function freshWeek(round: number): WeekState {
  return { round, method: null, variation: {}, opened: {} };
}

function weekOf(s: Saved, round: number): WeekState {
  return s.week && s.week.round === round ? s.week : freshWeek(round);
}

/** 태어난 날이 바뀐 점법만 첫 조합, 닫힌 카드로 되돌린다. */
function resetMethods(w: WeekState, methods: Method[]): WeekState {
  const variation = { ...w.variation };
  const opened = { ...w.opened };
  for (const m of methods) {
    delete variation[m];
    delete opened[m];
  }
  return { ...w, variation, opened };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const round = currentRound().round;
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<Saved>({ profile: null, birthday: null, week: null });

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setSaved(JSON.parse(raw) as Saved))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const persist = useCallback((fn: (s: Saved) => Saved) => {
    setSaved((prev) => {
      const next = fn(prev);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const week = useMemo(() => weekOf(saved, round), [saved, round]);

  const value = useMemo<Store>(
    () => ({
      ready,
      profile: saved.profile,
      birthday: saved.birthday ?? null,
      region: saved.region ?? null,
      week,
      records: saved.records ?? NO_RECORDS,
      drawAlarm: saved.drawAlarm ?? false,
      setDrawAlarm: (drawAlarm) => persist((s) => ({ ...s, drawAlarm })),
      toggleRecord: (r) => persist((s) => ({ ...s, records: toggleRecord(s.records ?? NO_RECORDS, r) })),
      isRecorded: (r) => hasRecord(saved.records ?? NO_RECORDS, r),
      setRegion: (region) => persist((s) => ({ ...s, region })),
      setProfile: (profile) =>
        persist((s) => {
          const w = weekOf(s, round);
          // 생일을 따로 넣지 않았으면 별자리도 이 생년월일을 따르므로 함께 새로 시작한다.
          const reset: Method[] = s.birthday ? ['saju'] : ['saju', 'star'];
          return { ...s, profile, week: { ...resetMethods(w, reset), method: 'saju' } };
        }),
      setBirthday: (birthday) =>
        persist((s) => ({ ...s, birthday, week: { ...resetMethods(weekOf(s, round), ['star']), method: 'star' } })),
      clearProfile: () =>
        persist((s) => {
          const w = resetMethods(weekOf(s, round), ['saju', 'star']);
          const method = w.method === 'saju' || w.method === 'star' ? null : w.method;
          return { ...s, profile: null, birthday: null, week: { ...w, method } };
        }),
      updateWeek: (fn) =>
        persist((s) => ({ ...s, week: fn(weekOf(s, round)) })),
    }),
    [ready, saved, week, persist, round],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider 밖에서 useStore를 썼습니다.');
  return s;
}
