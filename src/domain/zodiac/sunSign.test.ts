import { describe, it, expect } from 'vitest';
import { sunSign } from './sunSign';

describe('sunSign', () => {
  it.each([
    [1, 1, '염소자리'], [1, 19, '염소자리'], [1, 20, '물병자리'], [2, 7, '물병자리'],
    [3, 21, '양자리'], [7, 22, '게자리'], [7, 23, '사자자리'], [12, 21, '궁수자리'], [12, 22, '염소자리'],
  ])('%i월 %i일 → %s', (m, d, name) => {
    expect(sunSign(m, d).name).toBe(name);
  });
});
