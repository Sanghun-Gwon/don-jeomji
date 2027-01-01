import { describe, it, expect } from 'vitest';
import { numberToElement } from '../constants';
import { cardNumbers, TAROT } from '../tarot/cards';
import { MAX_VARIATIONS } from './sajuWeekly';
import { isTarotPicks, shuffledDeck, tarotWeekly } from './tarotWeekly';

const picks = [0, 17, 10];
const nums = (p = picks, round = 1256, v = 0) => tarotWeekly(p, round, v).numbers;

describe('카드', () => {
  it('22장이 번호 순서대로 있고 1~45를 빠짐없이 나눠 갖는다', () => {
    expect(TAROT.map((c) => c.id)).toEqual(Array.from({ length: 22 }, (_, i) => i));
    expect(TAROT.flatMap((c) => cardNumbers(c.id)).sort((a, b) => a - b)).toEqual(Array.from({ length: 45 }, (_, i) => i + 1));
    expect(cardNumbers(0)).toEqual([22, 44]);
  });

  it('섞은 순서는 22장을 한 번씩 담고, 값이 다르면 달라진다', () => {
    expect([...shuffledDeck(7)].sort((a, b) => a - b)).toEqual(TAROT.map((c) => c.id));
    expect(shuffledDeck(7)).not.toEqual(shuffledDeck(8));
  });

  it('서로 다른 카드 석 장만 받는다', () => {
    expect(isTarotPicks([0, 21, 5])).toBe(true);
    for (const bad of [undefined, null, [], [1, 2], [1, 1, 2], [1, 2, 22], [1, 2, -1], ['a', 'b', 'c']]) expect(isTarotPicks(bad)).toBe(false);
  });
});

describe('tarotWeekly', () => {
  it('같은 카드, 같은 회차면 같은 번호', () => {
    expect(nums()).toEqual(nums());
  });

  it('카드, 뽑은 순서, 회차, 조합이 바뀌면 번호가 바뀐다', () => {
    expect(nums([0, 17, 11])).not.toEqual(nums());
    expect(nums([17, 0, 10])).not.toEqual(nums());
    expect(nums(picks, 1257)).not.toEqual(nums());
    expect(new Set(Array.from({ length: MAX_VARIATIONS }, (_, v) => nums(picks, 1256, v).join())).size).toBe(MAX_VARIATIONS);
  });

  it('언제나 서로 다른 여섯 수이고, 카드마다 제 수가 하나씩 들어 있다', () => {
    for (let s = 0; s < 500; s++) {
      const p = shuffledDeck(s).slice(0, 3);
      const w = tarotWeekly(p, 1256);
      expect(new Set(w.numbers).size).toBe(6);
      expect(w.numbers.every((n) => n >= 1 && n <= 45)).toBe(true);
      expect(w.numbers).toEqual([...w.numbers].sort((a, b) => a - b));
      p.forEach((id, i) => expect(cardNumbers(id)).toContain(w.own[i]));
      expect(w.tags.filter((t) => t === '牌')).toHaveLength(3);
    }
  });

  it('카드 원소의 번호가 고르게 뽑을 때보다 자주 나온다', () => {
    let hit = 0;
    // 태양·힘·탑: 모두 불
    for (let r = 1; r <= 300; r++) {
      const w = tarotWeekly([19, 8, 16], r);
      hit += w.numbers.filter((n) => !w.own.includes(n) && numberToElement(n) === 'fire').length;
    }
    expect(hit / 300).toBeGreaterThan(1.2); // 고르면 3 × 9/45 = 0.6
  });

  it('명당은 이번 주 자리 카드의 원소 방위', () => {
    expect(tarotWeekly([1, 2, 19], 1256).direction).toBe('남쪽');
    expect(tarotWeekly([19, 1, 2], 1256).direction).toBe('북쪽');
  });
});
