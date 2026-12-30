import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { BirthInput } from '@/domain/types';
import { currentRound } from '@/domain/weekly/round';

/**
 * 기기 안에만 저장하는 앱 상태.
 * - profile: 생년월일시 (기기 밖으로 나가지 않음)
 * - week: 이번 회차에 고른 점법, 보고 있는 조합, 연 카드
 *   회차가 바뀌면 새로 시작한다.
 */

export type Method = 'saju' | 'star' | 'tarot';

export interface WeekState {
  round: number;
  method: Method | null;
  /** 점법별로 보고 있는 조합 번호 (0부터) */
  variation: Partial<Record<Method, number>>;
  /** 점법별로 연 카드 */
  opened: Partial<Record<Method, boolean[]>>;
}

interface Saved {
  profile: BirthInput | null;
  week: WeekState | null;
}

const KEY = 'don-jeomji/v1';

interface Store {
  ready: boolean;
  profile: BirthInput | null;
  week: WeekState;
  setProfile: (p: BirthInput) => void;
  clearProfile: () => void;
  updateWeek: (fn: (w: WeekState) => WeekState) => void;
}

const Ctx = createContext<Store | null>(null);

function freshWeek(round: number): WeekState {
  return { round, method: null, variation: {}, opened: {} };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const round = currentRound().round;
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<Saved>({ profile: null, week: null });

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

  const week = saved.week && saved.week.round === round ? saved.week : freshWeek(round);

  const value = useMemo<Store>(
    () => ({
      ready,
      profile: saved.profile,
      week,
      setProfile: (profile) => persist(() => ({ profile, week: { ...freshWeek(round), method: 'saju' } })),
      clearProfile: () => persist(() => ({ profile: null, week: null })),
      updateWeek: (fn) =>
        persist((s) => ({
          ...s,
          week: fn(s.week && s.week.round === round ? s.week : freshWeek(round)),
        })),
    }),
    [ready, saved.profile, week, persist, round],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider 밖에서 useStore를 썼습니다.');
  return s;
}
