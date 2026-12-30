/**
 * 타로 섞기의 움직임. 한 벌로 모인 카드가 판 위에 흩어져 휘저어지다가, 다시 모여 세 줄로 한 장씩 깔린다.
 * 시각 t(0~1) 하나로 계산한다. 좌표는 판 왼쪽 위가 (0, 0)이고 카드의 가운데를 가리킨다.
 */
export interface CardTrack {
  /** SHUFFLE_STEPS와 같은 길이의 값들 */
  x: number[];
  y: number[];
  /** 도(°) */
  turn: number[];
}

export interface Slot { x: number; y: number; turn: number }

const COUNT = 60;
export const SHUFFLE_STEPS = Array.from({ length: COUNT + 1 }, (_, i) => i / COUNT);

/** 판의 세로 ÷ 가로 (assets/tarot/mat.webp의 비율) */
export const MAT_RATIO = 1.1;

/** 한 줄이 여덟 장을 넘지 않아야 겹쳐도 손가락으로 고를 수 있다 */
const ROWS = [7, 8, 7];

/** 시각: 흩어지기 시작 → 다 흩어짐 → 모으기 시작 → 다 모임 → 깔기 시작 */
const SPREAD = 0.14;
const GATHER = 0.6;
/** 이때와 처음(0)의 모습이 같다 */
export const STACKED = 0.72;
const DEAL_GAP = 0.007;
const DEAL = 1 - STACKED - DEAL_GAP * 21;

export const cardWidth = (matW: number) => matW * 0.2;

/** 카드가 깔리는 자리. 부채처럼 줄 가운데가 살짝 솟는다. */
export function slots(matW: number): Slot[] {
  const cw = cardWidth(matW);
  const step = (matW * 0.92 - cw) / 7;
  return ROWS.flatMap((n, r) =>
    Array.from({ length: n }, (_, k) => {
      const off = k - (n - 1) / 2;
      return { x: matW / 2 + off * step, y: matW * MAT_RATIO * (0.2 + r * 0.302) + off * off * 0.45, turn: off * 1.2 };
    }),
  );
}

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (v: number) => {
  const k = Math.min(1, Math.max(0, v));
  return k * k * (3 - 2 * k);
};

export function tarotTracks(matW: number): CardTrack[] {
  const cx = matW / 2;
  const cy = (matW * MAT_RATIO) / 2;
  return slots(matW).map((slot, i) => {
    // 카드마다 다른 자리와 속도로 돈다. 바깥쪽과 안쪽이 반대로 돌아 손으로 휘젓는 듯 보인다.
    const far = 0.35 + ((i * 7) % 11) * 0.062;
    const dir = i % 3 === 0 ? -1 : 1;
    const from = i * 2.4;
    const swirl = dir * (3.4 + ((i * 5) % 7) * 0.3);
    const spin = dir * (150 + ((i * 11) % 9) * 25);
    // 모였을 때 완전히 겹치지 않고 두께가 보인다.
    const stack = { x: cx + (i - 10.5) * 0.35, y: cy - (i - 10.5) * 0.5 };
    const dealAt = STACKED + i * DEAL_GAP;
    const track: CardTrack = { x: [], y: [], turn: [] };
    for (const t of SHUFFLE_STEPS) {
      const out = ease(t / SPREAD) * (1 - ease((t - GATHER) / (STACKED - GATHER)));
      const round = ease(t / STACKED);
      const angle = from + swirl * round;
      const wobble = 1 + Math.sin(t * 19 + i) * 0.12;
      const deal = ease((t - dealAt) / DEAL);
      track.x.push(mix(stack.x + Math.cos(angle) * matW * 0.3 * far * wobble * out, slot.x, deal));
      track.y.push(mix(stack.y + Math.sin(angle) * matW * 0.35 * far * wobble * out, slot.y, deal));
      track.turn.push(mix((((i * 47) % 120) - 60 + spin * round) * out, slot.turn, deal));
    }
    return track;
  });
}
