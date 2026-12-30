import { describe, it, expect } from 'vitest';
import { drawNightMoon, moonAt } from './moon';

/** 두 각 사이의 거리 */
const gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

describe('moonAt', () => {
  // 일식은 삭, 월식은 보름. 이미 알려진 식의 시각(UTC)으로 근사식을 확인한다.
  it.each([
    ['2024-04-08 개기일식', Date.UTC(2024, 3, 8, 18, 21), 0, 'new', '양자리'],
    ['2026-08-12 개기일식', Date.UTC(2026, 7, 12, 17, 37), 0, 'new', '사자자리'],
    ['2025-03-14 개기월식', Date.UTC(2025, 2, 14, 6, 55), 180, 'full', '처녀자리'],
    ['2026-03-03 개기월식', Date.UTC(2026, 2, 3, 11, 38), 180, 'full', '처녀자리'],
  ])('%s', (_, t, elongation, phase, sign) => {
    const m = moonAt(t);
    expect(gap(m.elongation, elongation)).toBeLessThan(0.7);
    expect(m.phase).toBe(phase);
    expect(m.sign.name).toBe(sign);
  });

  it('삭과 보름 사이는 차오르고, 그 뒤는 기운다', () => {
    expect(moonAt(Date.UTC(2026, 7, 20)).phase).toBe('waxing');
    expect(moonAt(Date.UTC(2026, 2, 11)).phase).toBe('waning');
  });

  it('추첨일 날짜만으로 정해진다', () => {
    expect(drawNightMoon(new Date(2027, 0, 2, 0))).toEqual(drawNightMoon(new Date(2027, 0, 2, 23)));
  });
});
