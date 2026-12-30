import { describe, expect, it } from 'vitest';
import { coinTracks, STEPS } from './coinTracks';

const cards = [0, 1, 2, 3, 4, 5].map((i) => ({ x: 55 + (i % 3) * 120, y: 250 + Math.floor(i / 3) * 166 }));

describe.each([320, 350, 440])('엽전 뿌리기 (너비 %i)', (w) => {
  const tracks = coinTracks(w, 165, cards, 44);

  it('여섯 닢은 카드 자리에 닿은 뒤 사라진다', () => {
    const onCard = tracks.filter((t) => t.card !== null);
    expect(onCard.map((t) => t.card)).toEqual([0, 1, 2, 3, 4, 5]);
    for (const t of onCard) {
      expect(t.x.at(-1)).toBeCloseTo(cards[t.card!].x);
      expect(t.y.at(-1)).toBeCloseTo(cards[t.card!].y);
      expect(t.opacity.at(-1)).toBe(0);
      expect(t.opacity[STEPS.findIndex((s) => s >= t.land)]).toBe(1);
    }
  });

  it('나머지는 무대 안에 눕는다', () => {
    for (const t of tracks.filter((c) => c.card === null)) {
      expect(t.x.at(-1)! - t.size / 2).toBeGreaterThan(-14);
      expect(t.x.at(-1)! + t.size / 2).toBeLessThan(w + 14);
      expect(t.y.at(-1)!).toBeLessThan(165);
      expect(t.opacity.at(-1)).toBe(1);
    }
  });

  it('값이 모두 숫자이고 길이가 맞다', () => {
    for (const t of tracks) for (const v of [t.x, t.y, t.scale, t.tiltX, t.turn, t.opacity]) {
      expect(v).toHaveLength(STEPS.length);
      expect(v.every(Number.isFinite)).toBe(true);
    }
  });
});
