import { describe, it, expect } from 'vitest';
import { calcSaju } from '../saju/calcSaju';
import { analyzeElements } from '../elements/analyze';
import { roundOfDrawDate } from './round';
import { sajuWeekly, relationOf, MAX_VARIATIONS } from './sajuWeekly';
import type { BirthInput } from '../types';

const me: BirthInput = { calendar: 'solar', year: 1993, month: 2, day: 7, hour: 8 };
const r1255 = roundOfDrawDate(new Date(2026, 11, 19));
const r1256 = roundOfDrawDate(new Date(2026, 11, 26));

async function weekly(input: BirthInput, info = r1255, v = 0) {
  const chart = await calcSaju(input);
  return sajuWeekly(chart, analyzeElements(chart), info, v);
}

describe('sajuWeekly', () => {
  it('같은 사람, 같은 회차면 같은 번호', async () => {
    expect((await weekly(me)).lotto.numbers).toEqual((await weekly(me)).lotto.numbers);
  });

  it('회차가 바뀌면 번호가 바뀐다', async () => {
    expect((await weekly(me, r1255)).lotto.numbers).not.toEqual((await weekly(me, r1256)).lotto.numbers);
  });

  it('조합 번호마다 다른 번호', async () => {
    const sets = new Set<string>();
    for (let v = 0; v < MAX_VARIATIONS; v++) sets.add((await weekly(me, r1255, v)).lotto.numbers.join());
    expect(sets.size).toBe(MAX_VARIATIONS);
  });

  it('생일이 하루만 달라도 번호가 다르다', async () => {
    const other = { ...me, day: 8 };
    expect((await weekly(me)).lotto.numbers).not.toEqual((await weekly(other)).lotto.numbers);
  });

  it('추첨일 일진을 이번 주 기운으로 쓴다', async () => {
    const w = await weekly(me);
    expect(w.drawPillar.gan + w.drawPillar.zhi).toBe('丁卯'); // 2026-12-19
    expect(w.weeklyElement).toBe('fire');
    expect(w.body).toContain('丁卯');
  });

  it('오행 관계', () => {
    expect(relationOf('water', 'wood')).toBe('support');
    expect(relationOf('wood', 'wood')).toBe('same');
    expect(relationOf('fire', 'wood')).toBe('output');
    expect(relationOf('earth', 'wood')).toBe('wealth');
    expect(relationOf('metal', 'wood')).toBe('pressure');
  });
});
