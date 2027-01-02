import { describe, expect, it } from 'vitest';
import { wrapText } from './wrapText';

describe('wrapText', () => {
  const measure = (s: string) => s.length;
  it('너비를 넘으면 띄어쓰기에서 나눈다', () => {
    expect(wrapText('새로운 길로 가볍게 걸어요', 8, measure)).toEqual(['새로운 길로', '가볍게 걸어요']);
  });
  it('적어 둔 줄바꿈을 지키고 긴 낱말은 자르지 않는다', () => {
    expect(wrapText('가나\n다라마바사 아', 3, measure)).toEqual(['가나', '다라마바사', '아']);
  });
});
