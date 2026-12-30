import { describe, expect, it } from 'vitest';
import { KEEP, layoutOpening } from './openingLayout';

const SCREENS: [string, number, number, number][] = [
  ['16:9 작은 폰', 360, 640, 24], ['19.5:9', 390, 844, 47], ['20:9', 412, 915, 32], ['21:9', 360, 840, 32],
  ['폴더블 펼침', 673, 841, 32], ['태블릿', 800, 1280, 24], ['웹 가로', 1280, 800, 0],
];

describe('오프닝 배치', () => {
  it.each(SCREENS)('%s: 얼굴·타로·손이 잘리지 않는다', (_, w, h, top) => {
    const L = layoutOpening(w, h, top);
    expect(L.image.left + KEEP.left * L.k).toBeGreaterThanOrEqual(0);
    expect(L.image.left + KEEP.right * L.k).toBeLessThanOrEqual(L.stage.w);
    expect(L.image.top + KEEP.bottom * L.k).toBeLessThanOrEqual(h);
  });
  it.each(SCREENS)('%s: 그림이 빈틈없이 덮고 로고가 화면 안, 머리 위에 있다', (_, w, h, top) => {
    const L = layoutOpening(w, h, top);
    expect(L.image.left).toBeLessThanOrEqual(0);
    expect(L.image.top).toBeLessThanOrEqual(0);
    expect(L.image.left + L.image.width).toBeGreaterThanOrEqual(L.stage.w - 0.01);
    expect(L.image.top + L.image.height).toBeGreaterThanOrEqual(h - 0.01);
    expect(L.logo.y - L.logo.size / 2).toBeGreaterThanOrEqual(top);
    expect(L.logo.y + L.logo.size * 0.94).toBeLessThanOrEqual(L.image.top + KEEP.top * L.k);
  });
});
