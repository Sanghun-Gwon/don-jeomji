import type { ElementProfile, LottoResult, Element } from '../types';
import { ALL_ELEMENTS, numberToElement } from '../constants';
import { fnv1a_32, mulberry32 } from './prng';

export function makeSeed(profile: ElementProfile, variation = 0): number {
  const key =
    ALL_ELEMENTS.map((el) => `${el}:${profile.count[el]}`).join('|') +
    `|day:${profile.dayGan}` +
    `|v:${variation}`;
  return fnv1a_32(key);
}

/** 사주 오행 강도만으로 만든 기본 가중치. 기본 1 + 강도*4 (0 방지) */
export function profileWeights(profile: ElementProfile): Record<Element, number> {
  const w = {} as Record<Element, number>;
  for (const el of ALL_ELEMENTS) w[el] = 1 + profile.strength[el] * 4;
  return w;
}

/**
 * 오행 가중 무복원 샘플링으로 1~45 중 6개 추출.
 * 기본 6개, 중복 없음, 오름차순 보장. 같은 seed + weights → 같은 결과.
 * weights는 오행별 값 또는 번호별 함수. count개를 뽑고, exclude의 번호는 뽑지 않는다.
 */
export function weightedDraw(
  seed: number,
  weights: Record<Element, number> | ((n: number) => number),
  { count = 6, exclude = [] }: { count?: number; exclude?: number[] } = {},
): LottoResult {
  const weightOf = typeof weights === 'function' ? weights : (n: number) => weights[numberToElement(n)];
  const rng = mulberry32(seed);

  const candidates: number[] = [];
  for (let n = 1; n <= 45; n++) if (!exclude.includes(n)) candidates.push(n);
  const candWeight = candidates.map((n) => Math.max(weightOf(n), 0.01));

  const picked: number[] = [];

  for (let k = 0; k < count; k++) {
    const totalW = candWeight.reduce((s, x) => s + x, 0);
    let r = rng() * totalW;
    let idx = 0;
    for (; idx < candidates.length; idx++) {
      r -= candWeight[idx];
      if (r <= 0) break;
    }
    if (idx >= candidates.length) idx = candidates.length - 1;

    picked.push(candidates[idx]);
    candidates.splice(idx, 1);
    candWeight.splice(idx, 1);
  }

  picked.sort((a, b) => a - b);

  const byElement: Record<Element, number[]> = {
    wood: [], fire: [], earth: [], metal: [], water: [],
  };
  for (const n of picked) byElement[numberToElement(n)].push(n);

  return { numbers: picked, byElement, seed };
}

/** 사주 오행만 반영한 추첨 (variation으로 재추첨). */
export function drawNumbers(profile: ElementProfile, variation = 0): LottoResult {
  return weightedDraw(makeSeed(profile, variation), profileWeights(profile));
}
