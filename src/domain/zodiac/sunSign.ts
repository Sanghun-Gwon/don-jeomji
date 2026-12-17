import type { Element } from '../types';

export type ZodiacElement = 'fire' | 'earth' | 'air' | 'water';

export interface SunSign {
  name: string;
  element: ZodiacElement;
}

/** 각 별자리의 시작일 (양력 월, 일). 경계일은 날짜 기준으로 단순화. */
const SIGNS: [number, number, string, ZodiacElement][] = [
  [1, 20, '물병자리', 'air'],
  [2, 19, '물고기자리', 'water'],
  [3, 21, '양자리', 'fire'],
  [4, 20, '황소자리', 'earth'],
  [5, 21, '쌍둥이자리', 'air'],
  [6, 22, '게자리', 'water'],
  [7, 23, '사자자리', 'fire'],
  [8, 23, '처녀자리', 'earth'],
  [9, 23, '천칭자리', 'air'],
  [10, 23, '전갈자리', 'water'],
  [11, 23, '궁수자리', 'fire'],
  [12, 22, '염소자리', 'earth'],
];

export const ZODIAC_ELEMENT_LABEL: Record<ZodiacElement, string> = {
  fire: '불', earth: '흙', air: '공기', water: '물',
};

/** 별자리 원소 → 오행 (PRD 결정: 불→화, 흙→토, 물→수, 공기→목) */
export const ZODIAC_TO_FIVE: Record<ZodiacElement, Element> = {
  fire: 'fire', earth: 'earth', water: 'water', air: 'wood',
};

/** 양력 생일 → 태양 별자리 */
export function sunSign(month: number, day: number): SunSign {
  let idx = SIGNS.length - 1; // 1/1~1/19는 염소자리
  for (let i = 0; i < SIGNS.length; i++) {
    const [m, d] = SIGNS[i];
    if (month > m || (month === m && day >= d)) idx = i;
  }
  if (month === 1 && day < 20) idx = SIGNS.length - 1;
  const [, , name, element] = SIGNS[idx];
  return { name, element };
}
