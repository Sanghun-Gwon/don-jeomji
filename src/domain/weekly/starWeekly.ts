import { ELEMENT_HAN, ELEMENT_KO, numberToElement } from '../constants';
import { weightedDraw } from '../lotto/drawNumbers';
import { fnv1a_32, mulberry32 } from '../lotto/prng';
import type { Element, LottoResult } from '../types';
import { drawNightMoon, MOON_PHASE_LABEL, type Moon, type MoonPhase } from '../zodiac/moon';
import {
  SUN_SIGNS, sunSign, ZODIAC_DIRECTION, ZODIAC_ELEMENT_LABEL, ZODIAC_TO_FIVE, type SunSign, type ZodiacElement,
} from '../zodiac/sunSign';
import type { RoundInfo } from './round';

/** 별자리 점법에 필요한 전부: 양력 생일의 월과 일 */
export interface Birthday {
  month: number;
  day: number;
}

/** 내 원소와 추첨일 밤 달의 원소 사이 */
export type StarRelation = 'same' | 'friend' | 'tension';

export interface StarWeekly {
  round: number;
  sign: SunSign;
  moon: Moon;
  /** 내 원소에 이어진 오행 */
  myElement: Element;
  /** 이번 주 기운: 추첨일 밤 달이 머무는 별자리의 오행 */
  weeklyElement: Element;
  relation: StarRelation;
  lotto: LottoResult;
  /** 번호 카드 아래 도장. 오행 한자, 月(달 모양의 구간), 星(그 밖) */
  tags: string[];
  headline: string;
  advice: string;
  body: string;
  direction: string;
}

/** 1~45를 달의 네 걸음으로 나눈 구간 */
export const PHASE_RANGE: Record<MoonPhase, [number, number]> = {
  new: [1, 11], waxing: [12, 22], full: [23, 34], waning: [35, 45],
};

const HEADLINES: Record<ZodiacElement, readonly string[]> = {
  fire: ['작은 불씨가 돈길을 밝힙니다.', '먼저 나선 걸음에 복이 붙습니다.', '식었던 일에 다시 불이 붙습니다.'],
  earth: ['다져 둔 땅에서 재물이 돋습니다.', '묵묵히 쌓은 것이 값을 합니다.', '발밑에 묻힌 복이 드러납니다.'],
  air: ['바람이 흩어진 돈을 모읍니다.', '스쳐 간 말 한마디가 복을 부릅니다.', '막힌 곳에 바람길이 열립니다.'],
  water: ['잔잔한 물 위로 복이 떠오릅니다.', '흘려보낸 인연이 돌아옵니다.', '마른 샘에 다시 물이 찹니다.'],
};

const ADVICE: Record<StarRelation, readonly string[]> = {
  same: ['하던 대로 밀고 가세요.', '첫 느낌을 믿어 보세요.', '오래 미룬 일을 끝내세요.'],
  friend: ['곁에 있는 사람과 나누세요.', '반가운 연락에 답하세요.', '새로운 길로 걸어 보세요.'],
  tension: ['서두르지 말고 한 번 더 살피세요.', '욕심은 반만 내어 보세요.', '지갑은 천천히 여세요.'],
};

/** 불과 공기, 흙과 물은 서로 돕는 원소 */
const FRIEND: Record<ZodiacElement, ZodiacElement> = {
  fire: 'air', air: 'fire', earth: 'water', water: 'earth',
};

export function starRelation(a: ZodiacElement, b: ZodiacElement): StarRelation {
  if (a === b) return 'same';
  return FRIEND[a] === b ? 'friend' : 'tension';
}

/**
 * 별자리 점법의 이번 주 번호. 사주와 섞지 않는다.
 * - 시드: 생일(월·일) + 회차 + 조합 번호
 * - 가중치: 내 별자리 원소의 오행 + 추첨일 밤 달의 별자리 + 달 모양의 구간
 */
export function starWeekly(birth: Birthday, info: RoundInfo, variation = 0): StarWeekly {
  const sign = sunSign(birth.month, birth.day);
  const moon = drawNightMoon(info.drawDate);
  const mine = ZODIAC_TO_FIVE[sign.element];
  const weekly = ZODIAC_TO_FIVE[moon.sign.element];
  const relation = starRelation(sign.element, moon.sign.element);
  const [lo, hi] = PHASE_RANGE[moon.phase];
  const inPhase = (n: number) => n >= lo && n <= hi;

  const key = `star|${birth.month}-${birth.day}|r:${info.round}`;
  const lotto = weightedDraw(fnv1a_32(`${key}|v:${variation}`), (n) => {
    const el = numberToElement(n);
    return (1 + (el === mine ? 3 : 0) + (el === weekly ? 2 : 0)) * (inPhase(n) ? 1.6 : 1);
  });

  // 별점 문장은 한 주 동안 같다. 조합을 바꿔도 번호 설명만 달라진다.
  const rng = mulberry32(fnv1a_32(`${key}|reading`));
  const pick = (arr: readonly string[]) => arr[Math.floor(rng() * arr.length)];

  const myNums = lotto.byElement[mine];
  const moonNums = weekly === mine ? [] : lotto.byElement[weekly];
  const phaseNums = lotto.numbers.filter((n) => inPhase(n) && !myNums.includes(n) && !moonNums.includes(n));
  const five = (el: Element) => `${ELEMENT_KO[el]}(${ELEMENT_HAN[el]})`;

  const parts = [
    `${ZODIAC_ELEMENT_LABEL[sign.element]} 원소는 오행의 ${five(mine)} 기운과 이어져요.` +
      (myNums.length ? ` 그래서 ${ELEMENT_HAN[mine]}의 수 ${myNums.join('·')}에 힘을 실었어요.` : ''),
    `추첨일 밤 달은 ${moon.sign.name}에 머물러` +
      (weekly === mine
        ? ` 같은 ${five(mine)} 기운을 더해 줘요.`
        : ` ${five(weekly)} 기운을 보내요.${moonNums.length ? ` ${ELEMENT_HAN[weekly]}의 수 ${moonNums.join('·')}도 담았어요.` : ''}`),
  ];
  if (phaseNums.length) parts.push(`${MOON_PHASE_LABEL[moon.phase]}의 자리(${lo}~${hi})에서 ${phaseNums.join('·')}도 골랐어요.`);

  return {
    round: info.round,
    sign,
    moon,
    myElement: mine,
    weeklyElement: weekly,
    relation,
    lotto,
    tags: lotto.numbers.map((n) => {
      const el = numberToElement(n);
      if (el === mine || el === weekly) return ELEMENT_HAN[el];
      return inPhase(n) ? '月' : '星';
    }),
    headline: pick(HEADLINES[sign.element]),
    advice: pick(ADVICE[relation]),
    body: parts.join(' '),
    direction: ZODIAC_DIRECTION[sign.element],
  };
}

export interface StarDay {
  date: Date;
  weekday: string;
  score: number; // 2~5
  past: boolean;
}

/** 수호성의 요일은 5점, 나머지는 그날의 행성이 다스리는 원소와 얼마나 가까운지로 2~4점. */
export function starDayScore(sign: SunSign, weekday: number): number {
  if (weekday === sign.rulerDay) return 5;
  const elements = SUN_SIGNS.filter((s) => s.rulerDay === weekday).map((s) => s.element);
  if (elements.includes(sign.element)) return 4;
  return elements.includes(FRIEND[sign.element]) ? 3 : 2;
}

/** 회차 판매 주간(일~토)의 별의 길일. best는 아직 지나지 않은 날 중 가장 좋은 날(같으면 이른 날). */
export function starDays(sign: SunSign, info: RoundInfo, now = new Date()): { days: StarDay[]; best: StarDay } {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const s = info.weekStart;
  const days = Array.from('일월화수목금토', (weekday, i) => {
    const date = new Date(s.getFullYear(), s.getMonth(), s.getDate() + i);
    return { date, weekday, score: starDayScore(sign, i), past: date.getTime() < today };
  });
  const left = days.filter((d) => !d.past);
  const best = (left.length ? left : days).reduce((a, b) => (b.score > a.score ? b : a));
  return { days, best };
}
