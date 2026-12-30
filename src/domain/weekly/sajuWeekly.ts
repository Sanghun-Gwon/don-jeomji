import type { Element, ElementProfile, LottoResult, SajuChart } from '../types';
import {
  ELEMENT_DIRECTION,
  ELEMENT_HAN,
  ELEMENT_KO,
  STEM_TO_ELEMENT,
} from '../constants';
import { fnv1a_32, mulberry32 } from '../lotto/prng';
import { profileWeights, weightedDraw } from '../lotto/drawNumbers';
import { calcDayPillar, type DayPillar } from '../luckyday/calcDayPillar';
import { GENERATES, CONTROLS } from '../luckyday/scoreDays';
import type { RoundInfo } from './round';

/** 회차당 볼 수 있는 조합 수 */
export const MAX_VARIATIONS = 5;

/** 이번 주 기운(추첨일 일진의 천간 오행)과 내 일간의 관계 */
export type Relation = 'support' | 'same' | 'output' | 'wealth' | 'pressure';

export function relationOf(weekly: Element, master: Element): Relation {
  if (weekly === master) return 'same';
  if (GENERATES[weekly] === master) return 'support'; // 인성: 나를 살림
  if (GENERATES[master] === weekly) return 'output'; // 식상: 내가 낳음
  if (CONTROLS[master] === weekly) return 'wealth'; // 재성: 내가 다스림 = 재물
  return 'pressure'; // 관성: 나를 다잡음
}

export interface SajuWeekly {
  round: number;
  variation: number;
  drawPillar: DayPillar;
  weeklyElement: Element;
  relation: Relation;
  lotto: LottoResult;
  /** 이번 주 점괘 한 줄 */
  headline: string;
  /** 번호를 고른 이유 */
  body: string;
  /** 인장 글자 (예: 金生水) */
  seal: string;
  /** 명당 방향 (부족한 오행의 방위) */
  direction: string;
  directionElement: Element;
}

const HEADLINES: Record<Relation, readonly string[]> = {
  support: ['귀인이 돈길을 터 줍니다.', '든든한 뒷배가 재물길을 엽니다.'],
  same: ['같은 기운이 어깨를 겯습니다.', '내 힘이 두 배로 실리는 주입니다.'],
  output: ['재주가 돈이 되어 흘러나옵니다.', '말과 솜씨에 복이 붙습니다.'],
  wealth: ['손 닿는 곳에 재물이 놓입니다.', '잡으면 잡히는 재물의 주입니다.'],
  pressure: ['고삐를 쥐면 길이 열립니다.', '단단히 다잡으면 복이 남습니다.'],
};

const VERB: Record<Relation, string> = {
  support: '살립니다',
  same: '거듭니다',
  output: '꽃피웁니다',
  wealth: '재물로 이어집니다',
  pressure: '다잡습니다',
};

function sealOf(weekly: Element, master: Element, rel: Relation): string {
  const w = ELEMENT_HAN[weekly];
  const m = ELEMENT_HAN[master];
  switch (rel) {
    case 'support': return `${w}生${m}`;
    case 'output': return `${m}生${w}`;
    case 'wealth': return `${m}克${w}`;
    case 'pressure': return `${w}克${m}`;
    default: return `${w}${m}比和`;
  }
}

function pillarKey(chart: SajuChart): string {
  const ps = [chart.year, chart.month, chart.day, chart.hour];
  return ps.map((p) => (p ? p.gan + p.zhi : '--')).join('');
}

/**
 * 사주 점법의 이번 주 번호.
 * - 시드: 사주 여덟 글자 + 회차 + 조합 번호 → 같은 사람, 같은 회차면 언제 열어도 같다.
 * - 가중치: 내 사주 오행 + 이번 주 기운(추첨일 일진 천간) + 부족한 오행.
 */
export function sajuWeekly(
  chart: SajuChart,
  profile: ElementProfile,
  info: RoundInfo,
  variation = 0,
): SajuWeekly {
  const drawPillar = calcDayPillar(info.drawDate);
  const weeklyElement = STEM_TO_ELEMENT[drawPillar.gan];
  const master = profile.dayElement;
  const relation = relationOf(weeklyElement, master);
  const weak = profile.weakest;

  const weights = profileWeights(profile);
  weights[weeklyElement] += 2;
  weights[weak] += 1.5;

  const seed = fnv1a_32(`saju|${pillarKey(chart)}|r:${info.round}|v:${variation}`);
  const lotto = weightedDraw(seed, weights);

  const rng = mulberry32(seed ^ 0x9e3779b9);
  const pickLine = (arr: readonly string[]) => arr[Math.floor(rng() * arr.length) % arr.length];

  const weeklyNums = lotto.byElement[weeklyElement];
  const weakNums = weak === weeklyElement ? [] : lotto.byElement[weak];
  const W = ELEMENT_HAN[weeklyElement];
  const parts = [
    `토요일 일진 ${drawPillar.ganKo}${drawPillar.zhiKo}(${drawPillar.gan}${drawPillar.zhi})의 ${ELEMENT_KO[weeklyElement]}(${W}) 기운이 ` +
      `${profile.dayGanKo}${ELEMENT_KO[master]}(${profile.dayGan}${ELEMENT_HAN[master]}) 일간을 ${VERB[relation]}.`,
  ];
  if (weeklyNums.length) parts.push(`${W} 번호 ${weeklyNums.join('·')}에 힘을 실었고,`);
  if (weakNums.length) {
    parts.push(`부족한 ${ELEMENT_KO[weak]}(${ELEMENT_HAN[weak]}) 기운을 채우려 ${weakNums.join('·')}을(를) 더했어요.`);
  } else {
    parts.push(`나머지는 내 사주의 오행 비율대로 골랐어요.`);
  }

  return {
    round: info.round,
    variation,
    drawPillar,
    weeklyElement,
    relation,
    lotto,
    headline: pickLine(HEADLINES[relation]),
    body: parts.join(' '),
    seal: sealOf(weeklyElement, master, relation),
    direction: ELEMENT_DIRECTION[weak],
    directionElement: weak,
  };
}
