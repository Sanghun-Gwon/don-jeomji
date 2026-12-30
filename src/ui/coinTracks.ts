/**
 * 엽전 뿌리기의 움직임. 한 줌의 엽전이 가운데서 흩어져, 여섯 닢은 번호 카드 자리로 가고 나머지는 위에 흩어져 눕는다.
 * 시각 t(0~1) 하나로 계산하므로 화면은 t만 움직이면 된다. 좌표는 무대 왼쪽 위가 (0, 0).
 */
export interface Pt { x: number; y: number }

export interface CoinTrack {
  size: number;
  /** 번호 카드로 가는 엽전이면 카드 순서, 아니면 null */
  card: number | null;
  /** 바닥에 닿는 시각 */
  land: number;
  /** STEPS와 같은 길이의 값들 */
  x: number[];
  y: number[];
  scale: number[];
  /** 도(°) */
  tiltX: number[];
  turn: number[];
  opacity: number[];
}

const COUNT = 48;
export const STEPS = Array.from({ length: COUNT + 1 }, (_, i) => i / COUNT);
const THROW = 0.14;

/** 카드로 가지 않는 엽전이 눕는 자리(무대 너비·높이의 비율), 크기, 기울기, 방향 */
const REST: [number, number, number, number, number][] = [
  [0.09, 0.72, 50, 48, -24], [0.24, 0.42, 42, 54, 40], [0.36, 0.84, 56, 46, 12], [0.52, 0.5, 64, 42, -10],
  [0.66, 0.86, 48, 50, 65], [0.77, 0.44, 44, 52, -48], [0.92, 0.7, 54, 46, 24],
];

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** 떨어진 뒤 두 번 낮게 튀는 높이 (0~1) */
function bounce(k: number): number {
  if (k < 0.55) return Math.sin((k / 0.55) * Math.PI);
  if (k < 0.85) return Math.sin(((k - 0.55) / 0.3) * Math.PI) * 0.3;
  return 0;
}

export function coinTracks(w: number, h: number, cards: Pt[], cardSize: number): CoinTrack[] {
  const hand = { x: w / 2, y: h * 0.66 };
  const goals = [
    ...REST.map(([x, y, size, tilt, turn], i) => ({ x: x * w, y: y * h, size, tilt, turn, card: null, land: 0.46 + ((i * 3) % 7) * 0.022 })),
    ...cards.map((c, i) => ({ x: c.x, y: c.y, size: cardSize, tilt: 0, turn: 0, card: i, land: 0.56 + i * 0.045 })),
  ];
  return goals.map((g, i) => {
    const start = THROW + (i % 5) * 0.012;
    const from = { x: hand.x + (((i * 37) % 13) - 6) * 3, y: hand.y + (((i * 23) % 9) - 4) * 3 };
    // 멀리 떨어지는 엽전일수록 높이 뜬다.
    const lift = 70 + ((i * 29) % 11) * 7 + Math.max(0, g.y - from.y) * 0.25;
    const flips = 360 * (2 + (i % 2));
    const spin = (i % 2 ? 1 : -1) * 360;
    const track: CoinTrack = { size: g.size, card: g.card, land: g.land, x: [], y: [], scale: [], tiltX: [], turn: [], opacity: [] };
    for (const t of STEPS) {
      const k = clamp((t - start) / (g.land - start));
      const after = clamp((t - g.land) / 0.16);
      // 던지기 전 손안에서 살짝 내려갔다가 튀어 오른다.
      const windup = t < start ? Math.sin((t / start) * Math.PI) * 9 : 0;
      const hop = k === 1 ? bounce(after) * (g.card === null ? 10 : 6) : 0;
      track.x.push(mix(from.x, g.x, k));
      track.y.push(mix(from.y, g.y, k) - Math.sin(k * Math.PI) * lift + windup - hop);
      track.scale.push((mix(48 / g.size, 1, k)) * (1 + Math.sin(k * Math.PI) * 0.55));
      track.tiltX.push(mix(20 - flips, g.tilt, k));
      track.turn.push(mix(g.turn - spin, g.turn, k));
      // 카드에 닿은 엽전은 카드가 뒤집히는 동안 사라진다.
      track.opacity.push(g.card === null ? 1 : 1 - clamp((t - g.land - 0.1) / 0.06));
    }
    return track;
  });
}
