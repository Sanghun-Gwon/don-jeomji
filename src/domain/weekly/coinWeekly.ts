import { fnv1a_32 } from '../lotto/prng';
import { weightedDraw } from '../lotto/drawNumbers';

/** 엽전 던지기: 생일도 점법도 없이 1~45를 고르게 뽑는다. seed는 그 회차에 처음 던질 때 한 번 정한다. */
export function coinNumbers(seed: number, round: number, variation: number): number[] {
  return weightedDraw(fnv1a_32(`coin|${seed}|r:${round}|v:${variation}`), () => 1).numbers;
}

export function newCoinSeed(): number {
  return Math.floor(Math.random() * 0x100000000);
}
