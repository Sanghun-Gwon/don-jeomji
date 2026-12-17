import type { ElementProfile } from '../types';
import { scoreDateRange, type DayLuck } from '../luckyday/scoreDays';
import type { RoundInfo } from './round';

export interface WeekLuck {
  /** 일요일~토요일 순서 */
  days: (DayLuck & { past: boolean })[];
  /** 아직 지나지 않은 날 중 점수가 가장 높은 날 (같으면 이른 날) */
  best: DayLuck | null;
}

/** 회차 판매 주간(일~토)의 로또 사기 좋은 날. */
export function weekLuck(profile: ElementProfile, info: RoundInfo, now = new Date()): WeekLuck {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const scored = scoreDateRange(info.weekStart, info.drawDate, profile);
  const days = [...scored]
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map((d) => ({ ...d, past: d.date.getTime() < today }));
  const best = scored.find((d) => d.date.getTime() >= today) ?? null;
  return { days, best };
}
