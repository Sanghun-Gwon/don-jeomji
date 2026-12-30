import { describe, it, expect } from 'vitest';
import { currentRound } from './round';

describe('currentRound', () => {
  it('제1회는 2002-12-07', () => {
    expect(currentRound(new Date(2002, 11, 7, 10)).round).toBe(1);
  });

  it('주중에는 그 주 토요일 회차', () => {
    const r = currentRound(new Date(2026, 11, 17, 9)); // 목
    expect(r.drawDate.getDate()).toBe(19);
    expect(r.weekStart.getDate()).toBe(13);
    expect(r.round).toBe(1255);
    expect(currentRound(new Date(2026, 11, 13, 0)).round).toBe(r.round); // 일
  });

  it('토요일 20시부터는 다음 회차', () => {
    const before = currentRound(new Date(2026, 11, 19, 19, 59));
    const after = currentRound(new Date(2026, 11, 19, 20, 0));
    expect(after.round).toBe(before.round + 1);
    expect(after.drawDate.getDate()).toBe(26);
  });
});
