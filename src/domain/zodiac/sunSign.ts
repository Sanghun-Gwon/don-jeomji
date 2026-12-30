import type { Element } from '../types';

export type ZodiacElement = 'fire' | 'earth' | 'air' | 'water';

export interface SunSign {
  name: string;
  element: ZodiacElement;
  /** 전통 수호성의 요일 (0=일 … 6=토) */
  rulerDay: number;
}

/** 요일을 다스리는 일곱 행성 (일~토) */
export const DAY_PLANETS = ['태양', '달', '화성', '수성', '목성', '금성', '토성'] as const;

/** 각 별자리의 시작일 (양력 월, 일)과 원소, 전통 수호성의 요일. 경계일은 날짜 기준으로 단순화. */
const SIGNS: [number, number, string, ZodiacElement, number][] = [
  [1, 20, '물병자리', 'air', 6],
  [2, 19, '물고기자리', 'water', 4],
  [3, 21, '양자리', 'fire', 2],
  [4, 20, '황소자리', 'earth', 5],
  [5, 21, '쌍둥이자리', 'air', 3],
  [6, 22, '게자리', 'water', 1],
  [7, 23, '사자자리', 'fire', 0],
  [8, 23, '처녀자리', 'earth', 3],
  [9, 23, '천칭자리', 'air', 5],
  [10, 23, '전갈자리', 'water', 2],
  [11, 23, '궁수자리', 'fire', 4],
  [12, 22, '염소자리', 'earth', 6],
];

export const ZODIAC_ELEMENT_LABEL: Record<ZodiacElement, string> = {
  fire: '불', earth: '흙', air: '공기', water: '물',
};

/** 별자리 원소 → 오행 (PRD 결정: 불→화, 흙→토, 물→수, 공기→목) */
export const ZODIAC_TO_FIVE: Record<ZodiacElement, Element> = {
  fire: 'fire', earth: 'earth', water: 'water', air: 'wood',
};

/** 별자리 원소 → 별의 명당 방향 */
export const ZODIAC_DIRECTION: Record<ZodiacElement, string> = {
  fire: '남쪽', earth: '서쪽', air: '동쪽', water: '북쪽',
};

export const SUN_SIGNS: SunSign[] = SIGNS.map(([, , name, element, rulerDay]) => ({ name, element, rulerDay }));

/** 황경(도) → 별자리. 0도는 양자리의 시작. */
export function signOfLongitude(deg: number): SunSign {
  const fromAries = Math.floor((((deg % 360) + 360) % 360) / 30);
  return SUN_SIGNS[(fromAries + 2) % 12];
}

/** 연도 없이 월·일만 있는 생일이 달력에 있는 날인지 (2월 29일 허용) */
export function isMonthDay(month: number, day: number): boolean {
  if (!Number.isInteger(month) || !Number.isInteger(day) || month < 1 || month > 12 || day < 1) return false;
  return day <= new Date(2000, month, 0).getDate();
}

/** 양력 생일 → 태양 별자리 */
export function sunSign(month: number, day: number): SunSign {
  let idx = SIGNS.length - 1; // 1/1~1/19는 염소자리
  for (let i = 0; i < SIGNS.length; i++) {
    const [m, d] = SIGNS[i];
    if (month > m || (month === m && day >= d)) idx = i;
  }
  if (month === 1 && day < 20) idx = SIGNS.length - 1;
  return SUN_SIGNS[idx];
}
