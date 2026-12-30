import { describe, it, expect } from 'vitest';
import { numberToElement } from '../constants';
import { isMonthDay, sunSign } from '../zodiac/sunSign';
import { roundOfDrawDate } from './round';
import { MAX_VARIATIONS } from './sajuWeekly';
import { PHASE_RANGE, starDays, starDayScore, starWeekly } from './starWeekly';

const me = { month: 2, day: 7 }; // 물병자리
const draw = (d: number) => roundOfDrawDate(new Date(2026, 11, d));
const nums = (b = me, info = draw(19), v = 0) => starWeekly(b, info, v).lotto.numbers;

describe('starWeekly', () => {
  it('같은 생일, 같은 회차면 같은 번호 6개', () => {
    expect(nums()).toEqual(nums());
    expect(new Set(nums()).size).toBe(6);
  });

  it('회차, 생일, 조합이 바뀌면 번호가 바뀐다', () => {
    expect(nums(me, draw(26))).not.toEqual(nums());
    expect(nums({ month: 2, day: 8 })).not.toEqual(nums());
    const sets = new Set(Array.from({ length: MAX_VARIATIONS }, (_, v) => nums(me, draw(19), v).join()));
    expect(sets.size).toBe(MAX_VARIATIONS);
  });

  it('별점 문장은 조합을 바꿔도 한 주 동안 같다', () => {
    const [a, b] = [0, 1].map((v) => starWeekly(me, draw(19), v));
    expect([b.headline, b.advice]).toEqual([a.headline, a.advice]);
  });

  it('도장과 설명이 실제 번호와 맞는다', () => {
    for (let v = 0; v < MAX_VARIATIONS; v++) {
      const w = starWeekly(me, draw(19), v);
      const [lo, hi] = PHASE_RANGE[w.moon.phase];
      w.lotto.numbers.forEach((n, i) => {
        const boosted = [w.myElement, w.weeklyElement].includes(numberToElement(n));
        const phase = n >= lo && n <= hi;
        expect(w.tags[i] === '星').toBe(!boosted && !phase);
        expect(w.tags[i] === '月').toBe(!boosted && phase);
      });
      const mine = w.lotto.byElement[w.myElement];
      if (mine.length) expect(w.body).toContain(`의 수 ${mine.join('·')}에`);
    }
  });

  it('내 원소의 번호가 고르게 뽑을 때보다 자주 나온다', () => {
    let hit = 0;
    for (let i = 0; i < 300; i++) hit += starWeekly(me, roundOfDrawDate(new Date(2026, 0, 3 + i * 7))).lotto.byElement.wood.length;
    expect(hit / 300).toBeGreaterThan(1.8); // 고르면 6 × 9/45 = 1.2
  });

  it('명당은 원소의 방위', () => {
    const dir = (month: number, day: number) => starWeekly({ month, day }, draw(19)).direction;
    expect([dir(4, 1), dir(5, 1), dir(2, 7), dir(7, 1)]).toEqual(['남쪽', '서쪽', '동쪽', '북쪽']);
  });
});

describe('starDays', () => {
  it('수호성의 요일이 대길', () => {
    const w = starDays(sunSign(2, 7), draw(19), new Date(2026, 11, 14));
    expect(w.days.map((d) => d.date.getDate())).toEqual([13, 14, 15, 16, 17, 18, 19]);
    expect(w.days.map((d) => d.score)).toEqual([3, 2, 3, 4, 3, 4, 5]);
    expect(w.best.weekday).toBe('토');
  });

  it('수호성의 요일이 지났으면 남은 날에서 고른다', () => {
    const w = starDays(sunSign(8, 1), draw(19), new Date(2026, 11, 16)); // 사자자리: 일요일
    expect(w.days[0]).toMatchObject({ score: 5, past: true });
    expect(w.best.weekday).toBe('목');
  });

  it('모든 별자리에 5점은 하루뿐', () => {
    for (let m = 1; m <= 12; m++) {
      const scores = [0, 1, 2, 3, 4, 5, 6].map((d) => starDayScore(sunSign(m, 15), d));
      expect(scores.filter((s) => s === 5)).toHaveLength(1);
    }
  });
});

describe('isMonthDay', () => {
  it('달력에 있는 날만 받는다', () => {
    expect([isMonthDay(2, 29), isMonthDay(12, 31), isMonthDay(1, 1)]).toEqual([true, true, true]);
    expect([isMonthDay(2, 30), isMonthDay(4, 31), isMonthDay(13, 1), isMonthDay(0, 5), isMonthDay(5, 0)]).toEqual(Array(5).fill(false));
  });
});
