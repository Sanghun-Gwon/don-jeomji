import { describe, expect, it } from 'vitest';
import { coinNumbers } from './coinWeekly';

describe('엽전 던지기', () => {
  it('같은 엽전, 같은 회차, 같은 차례면 같은 번호', () => {
    expect(coinNumbers(7, 1257, 0)).toEqual(coinNumbers(7, 1257, 0));
    expect(coinNumbers(7, 1257, 0)).not.toEqual(coinNumbers(7, 1257, 1));
    expect(coinNumbers(7, 1257, 0)).not.toEqual(coinNumbers(8, 1257, 0));
  });
  it('1~45가 고르게 나온다', () => {
    const count = new Array(46).fill(0);
    for (let s = 0; s < 6000; s++) {
      const n = coinNumbers(s, 1257, 0);
      expect(new Set(n).size).toBe(6);
      n.forEach((x) => count[x]++);
    }
    expect(count[0]).toBe(0);
    // 기대값 800, 표준편차 약 26
    expect(Math.min(...count.slice(1))).toBeGreaterThan(660);
    expect(Math.max(...count.slice(1))).toBeLessThan(940);
  });
});
