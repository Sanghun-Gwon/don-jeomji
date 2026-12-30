import type { Element, ElementProfile } from '../types';
import { STEM_TO_ELEMENT, BRANCH_TO_ELEMENT } from '../constants';
import { calcDayPillar, type DayPillar } from './calcDayPillar';

export type DateRangeMode = 'this-week' | 'next-week' | 'custom';

export interface DayLuck {
  date: Date;
  weekday: string;
  pillar: DayPillar;
  ganElement: Element;
  zhiElement: Element;
  score: number; // 1~5
}

export const SCORE_LABEL = ['', '흉', '주의', '보통', '길', '대길'] as const;

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

// 오행 상생: 木→火→土→金→水→木
export const GENERATES: Record<Element, Element> = {
  wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood',
};

// 오행 상극: 木→土, 土→水, 水→火, 火→金, 金→木
export const CONTROLS: Record<Element, Element> = {
  wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood',
};

// 일간(dayMaster) 기준 일진 천간과의 관계 점수
function relationScore(dayEl: Element, masterEl: Element): number {
  if (dayEl === masterEl) return 4;                     // 비겁 - 같은 기운
  if (GENERATES[dayEl] === masterEl) return 5;          // 인성 - 나를 생해주는 날 (최길)
  if (GENERATES[masterEl] === dayEl) return 2;          // 식상 - 기운 소모
  if (CONTROLS[dayEl] === masterEl) return 1;           // 관성 - 나를 극하는 날 (흉)
  if (CONTROLS[masterEl] === dayEl) return 3;           // 재성 - 내가 극하는 날 (보통)
  return 3;
}

function scoreDay(date: Date, profile: ElementProfile): DayLuck {
  const pillar = calcDayPillar(date);
  const ganElement = STEM_TO_ELEMENT[pillar.gan];
  const zhiElement = BRANCH_TO_ELEMENT[pillar.zhi];
  const masterEl = profile.dayElement;

  const base = relationScore(ganElement, masterEl);
  const adj =
    zhiElement === masterEl || GENERATES[zhiElement] === masterEl ? 1
    : CONTROLS[zhiElement] === masterEl ? -1
    : 0;

  return {
    date,
    weekday: WEEKDAYS[date.getDay()],
    pillar,
    ganElement,
    zhiElement,
    score: Math.max(1, Math.min(5, base + adj)),
  };
}

export function scoreDateRange(
  start: Date,
  end: Date,
  profile: ElementProfile,
): DayLuck[] {
  const days: DayLuck[] = [];
  const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const last = new Date(end.getFullYear(), end.getMonth(), end.getDate());

  while (cur <= last) {
    days.push(scoreDay(new Date(cur), profile));
    cur.setDate(cur.getDate() + 1);
  }

  return days.sort((a, b) => b.score - a.score || a.date.getTime() - b.date.getTime());
}

export function getWeekRange(offset: 0 | 1): { start: Date; end: Date } {
  const today = new Date();
  const dow = today.getDay();
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  monday.setDate(monday.getDate() - (dow === 0 ? 6 : dow - 1) + offset * 7);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  return { start: monday, end: sunday };
}

export function toDateInputStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(str: string): Date {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}
