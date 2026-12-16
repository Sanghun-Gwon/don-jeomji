import { describe, it, expect } from 'vitest';
import { calculateSaju } from 'ssaju';
import { calcDayPillar } from './calcDayPillar';

function pillarStr(date: Date): string {
  const p = calcDayPillar(date);
  return p.gan + p.zhi;
}

describe('calcDayPillar', () => {
  it('알려진 날짜의 일진과 일치한다', () => {
    expect(pillarStr(new Date(2000, 0, 1))).toBe('戊午');
    expect(pillarStr(new Date(2026, 11, 16))).toBe('甲子');
  });

  it('한글 표기도 함께 반환한다', () => {
    const p = calcDayPillar(new Date(2026, 11, 16));
    expect(p.ganKo + p.zhiKo).toBe('갑자');
  });

  it('1950~2050년 범위에서 ssaju(KASI) 일주와 일치한다', () => {
    const start = new Date(1950, 0, 1);
    const end = new Date(2050, 11, 31);
    // 73일 간격으로 샘플링 (60갑자 주기와 서로소라 모든 간지를 고루 지난다)
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 73)) {
      const r = calculateSaju({
        year: d.getFullYear(),
        month: d.getMonth() + 1,
        day: d.getDate(),
        hour: 12,
        calendar: 'solar',
      });
      const expected = r.pillarDetails.day.stem + r.pillarDetails.day.branch;
      expect(pillarStr(d), d.toDateString()).toBe(expected);
    }
  });
});
