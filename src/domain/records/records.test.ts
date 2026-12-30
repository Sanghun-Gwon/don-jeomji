import { describe, expect, it } from 'vitest';
import file from '../../data/draws.json';
import { currentRound, roundOfDrawDate } from '../weekly/round';
import {
  byRound, checkNumbers, decodeDraws, drawDateOf, isClosed, summarize, toggleRecord, wonText, type Draw, type NumberRecord,
} from './records';

const draw: Draw = { round: 1200, date: '2025-11-29', numbers: [1, 2, 4, 16, 20, 32], bonus: 45, prizes: [2_357_299_875, 58_932_497, 1_315_458] };
const rec = (round: number, numbers: number[]): NumberRecord => ({ round, method: 'saju', numbers });

describe('등수', () => {
  it.each([
    [[1, 2, 4, 16, 20, 32], 1, 2_357_299_875],
    [[1, 2, 4, 16, 20, 45], 2, 58_932_497],
    [[1, 2, 4, 16, 20, 33], 3, 1_315_458],
    [[1, 2, 4, 16, 33, 45], 4, 50_000],
    [[1, 2, 4, 33, 34, 45], 5, 5_000],
    [[1, 2, 33, 34, 35, 45], null, 0],
  ])('%j → %s등', (numbers, rank, prize) => {
    expect(checkNumbers(numbers, draw)).toMatchObject({ rank, prize });
  });
});

describe('기록', () => {
  it('같은 회차의 같은 번호는 한 번만 담고, 다시 누르면 뺀다', () => {
    const a = rec(1200, [1, 2, 3, 4, 5, 6]);
    const once = toggleRecord([], a);
    expect(once).toEqual([a]);
    expect(toggleRecord(once, { ...a, method: 'coin' })).toEqual([]);
    expect(toggleRecord(once, { ...a, round: 1201 })).toHaveLength(2);
  });

  it('최근 회차부터 묶는다', () => {
    const list = [rec(1200, [1, 2, 3, 4, 5, 6]), rec(1202, [1, 2, 3, 4, 5, 6]), rec(1200, [7, 8, 9, 10, 11, 12])];
    expect(byRound(list).map((g) => [g.round, g.records.length])).toEqual([[1202, 1], [1200, 2]]);
  });

  it('결과가 나온 기록만 합친다', () => {
    const list = [rec(1200, [1, 2, 4, 33, 34, 35]), rec(1200, [1, 2, 4, 16, 34, 35]), rec(1200, [5, 6, 7, 8, 9, 10]), rec(1300, [1, 2, 4, 16, 20, 32])];
    expect(summarize(list, new Map([[1200, draw]]))).toEqual({ checked: 3, wins: 2, best: 4, total: 55_000 });
  });

  it('금액에 쉼표를 넣는다', () => {
    expect([0, 5000, 2_357_299_875].map(wonText)).toEqual(['0원', '5,000원', '2,357,299,875원']);
  });
});

describe('회차와 추첨일', () => {
  it('추첨일은 회차 계산과 서로 맞고, 토요일 20시부터 마감이다', () => {
    const sat = drawDateOf(1257);
    expect(sat).toEqual(new Date(2027, 0, 2));
    expect(roundOfDrawDate(sat).round).toBe(1257);
    for (const h of [19, 20]) {
      const now = new Date(2027, 0, 2, h);
      expect(isClosed(1257, now)).toBe(currentRound(now).round > 1257);
    }
  });
});

describe('당첨번호 파일', () => {
  it('빠진 회차가 없고 번호와 추첨일이 맞다', () => {
    const draws = [...decodeDraws(file).values()];
    draws.forEach((d, i) => {
      expect(d.round).toBe(draws[0].round + i);
      const [y, m, day] = d.date.split('-').map(Number);
      expect(drawDateOf(d.round)).toEqual(new Date(y, m - 1, day));
      expect(new Set([...d.numbers, d.bonus]).size).toBe(7);
    });
  });

  it('모양이 다르면 받지 않는다', () => {
    for (const bad of [null, {}, { draws: [[1, '2020-01-01', [1, 2], 3, [1, 2, 3]]] }]) expect(() => decodeDraws(bad)).toThrow();
  });
});
