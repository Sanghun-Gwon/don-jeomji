import { describe, expect, it } from 'vitest';
import { cardWidth, MAT_RATIO, SHUFFLE_STEPS, slots, tarotTracks } from './tarotTracks';

describe.each([320, 350, 440])('타로 섞기 (판 너비 %i)', (w) => {
  const tracks = tarotTracks(w);
  const cw = cardWidth(w);

  it('22장이 한 벌에서 시작해 제자리에 반듯이 깔린다', () => {
    expect(tracks).toHaveLength(22);
    slots(w).forEach((s, i) => {
      const t = tracks[i];
      expect(Math.hypot(t.x[0] - w / 2, t.y[0] - (w * MAT_RATIO) / 2)).toBeLessThan(8);
      expect([t.x.at(-1), t.y.at(-1), t.turn.at(-1)]).toEqual([s.x, s.y, s.turn].map((v) => expect.closeTo(v)));
    });
  });

  it('섞는 동안에도 카드가 판을 벗어나지 않는다', () => {
    for (const t of tracks) {
      SHUFFLE_STEPS.forEach((_, k) => {
        const a = (t.turn[k] * Math.PI) / 180;
        const halfW = (Math.abs(Math.cos(a)) * cw + Math.abs(Math.sin(a)) * cw * 1.5) / 2;
        const halfH = (Math.abs(Math.sin(a)) * cw + Math.abs(Math.cos(a)) * cw * 1.5) / 2;
        expect(t.x[k] - halfW).toBeGreaterThan(0);
        expect(t.x[k] + halfW).toBeLessThan(w);
        expect(t.y[k] - halfH).toBeGreaterThan(0);
        expect(t.y[k] + halfH).toBeLessThan(w * MAT_RATIO);
      });
    }
  });

  it('이웃한 카드 사이가 손가락으로 고를 만큼 벌어진다', () => {
    const s = slots(w);
    expect(s[8].x - s[7].x).toBeGreaterThan(w * 0.1);
  });
});
