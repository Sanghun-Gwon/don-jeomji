import type { ImageSourcePropType } from 'react-native';
import { drawDateOf, type NumberRecord } from '@/domain/records/records';
import { SPOTS, type TarotCard } from '@/domain/tarot/cards';
import { NUMBER_ART } from './numberArt';
import { TAROT_ART, TAROT_BACK, TAROT_BLANK } from './tarotArt';
import { C, F, TONE } from './theme';

/**
 * 공유용 결과 카드(1080x1350)의 배치.
 * 그리는 일은 useShareImage가 맡는다: 휴대폰은 화면을 찍고, 웹은 캔버스에 그린다.
 * 생년월일이나 그것을 짐작할 일간, 별자리 이름은 넣지 않는다.
 */
export const SHARE_W = 1080;
export const SHARE_H = 1350;

interface Box { x: number; y: number; w: number; h: number }

export type ShareOp =
  /** 칸을 가득 채우는 그림 */
  | (Box & { kind: 'image'; src: ImageSourcePropType; r?: number })
  | (Box & { kind: 'rect'; fill?: string; line?: string; lineWidth?: number; r?: number })
  /** 칸의 세로 가운데에 놓는 글. 칸보다 길면 띄어쓰기에서 줄을 바꾼다 */
  | (Box & { kind: 'text'; text: string; size: number; lineHeight: number; font: string; color: string; align: 'left' | 'center' | 'right' });

export interface ShareReading {
  /** 번호 카드 아래 도장과 그 색. 번호와 같은 순서 */
  tags: string[];
  colors: string[];
  label: string;
  headline: string;
  /** 타로에서 뽑은 석 장 */
  cards?: TarotCard[];
}

export interface ShareContent extends ShareReading {
  method: NumberRecord['method'];
  round: number;
  numbers: number[];
}

const LOOK = {
  saju: { bg: require('../../assets/bg/saju.webp'), muted: TONE.saju.muted, title: '이번 주, 점지받은 여섯 수' },
  star: { bg: require('../../assets/bg/star.webp'), muted: TONE.star.muted, title: '이번 주, 별이 점지한 여섯 수' },
  tarot: { bg: require('../../assets/bg/tarot.webp'), muted: TONE.tarot.muted, title: '이번 주, 카드가 점지한 여섯 수' },
  coin: { bg: require('../../assets/bg/home.webp'), muted: C.muted, title: '이번 주, 엽전이 고른 여섯 수' },
};
const COIN = require('../../assets/opening/coin.webp');
const PAPER = require('../../assets/bg/paper.webp');

const PAD = 84;
const INNER = SHARE_W - PAD * 2;

function text(box: Box, value: string, size: number, color: string, o: { font?: string; align?: 'left' | 'center' | 'right'; lineHeight?: number } = {}): ShareOp {
  return { kind: 'text', ...box, text: value, size, color, font: o.font ?? F.body, align: o.align ?? 'center', lineHeight: o.lineHeight ?? size * 1.3 };
}

/** 가운데로 모은 한 줄의 칸들 */
function row(count: number, y: number, w: number, h: number, gap: number): Box[] {
  const left = (SHARE_W - count * w - (count - 1) * gap) / 2;
  return Array.from({ length: count }, (_, i) => ({ x: left + i * (w + gap), y, w, h }));
}

/** 화면의 번호 카드(NumberCard)와 같은 비례 */
function numberCard(b: Box, method: ShareContent['method'], n: number, tag: string, color: string): ShareOp[] {
  const u = b.h / 156;
  const stamp = { x: b.x + b.w / 2 - 12 * u, y: b.y + 119 * u, w: 24 * u, h: 22 * u };
  return [
    { kind: 'image', ...b, src: NUMBER_ART[method].front, r: 10 * u },
    text({ ...b, y: b.y + b.h * 0.23, h: b.h * 0.4 }, String(n), 46 * u, '#33201c', { font: F.title }),
    { kind: 'rect', ...stamp, fill: color, line: 'rgba(239,210,154,0.7)', lineWidth: Math.max(1, u), r: 3 * u },
    text(stamp, tag, 13 * u, C.hanjiLight, { font: F.title }),
  ];
}

function tarotCard(b: Box, card: TarotCard, spot: string, muted: string): ShareOp[] {
  const art = TAROT_ART[card.id];
  return [
    { kind: 'image', ...b, src: art ?? TAROT_BLANK ?? TAROT_BACK, r: b.w * 0.05 },
    text({ x: b.x - 15, y: b.y + b.h + 10, w: b.w + 30, h: 34 }, spot, 25, muted),
    text({ x: b.x - 15, y: b.y + b.h + 44, w: b.w + 30, h: 46 }, card.name, 34, C.cream, { font: F.title }),
  ];
}

export function shareOps(c: ShareContent): ShareOp[] {
  const look = LOOK[c.method];
  const date = drawDateOf(c.round);
  const numbers = (boxes: Box[]) => boxes.flatMap((b, i) => numberCard(b, c.method, c.numbers[i], c.tags[i], c.colors[i]));
  const paper = c.cards ? { x: PAD, y: 1006, w: INNER, h: 206 } : { x: PAD, y: 1056, w: INNER, h: 180 };

  return [
    { kind: 'image', x: 0, y: 0, w: SHARE_W, h: SHARE_H, src: look.bg },
    { kind: 'rect', x: 32, y: 32, w: SHARE_W - 64, h: SHARE_H - 64, line: 'rgba(217,178,95,0.75)', lineWidth: 3, r: 30 },
    { kind: 'image', x: PAD, y: 72, w: 84, h: 84, src: COIN },
    text({ x: PAD + 102, y: 72, w: 320, h: 84 }, '돈을점지', 48, C.hanji, { font: F.title, align: 'left' }),
    text({ x: SHARE_W - PAD - 460, y: 72, w: 460, h: 84 }, `제${c.round}회 · ${date.getMonth() + 1}월 ${date.getDate()}일(토) 추첨`, 29, look.muted, { align: 'right' }),
    text({ x: PAD, y: 176, w: INNER, h: 92 }, look.title, 60, C.cream, { font: F.title }),

    ...(c.cards
      ? [
          ...row(3, 290, 252, 378, 42).flatMap((b, i) => tarotCard(b, c.cards![i], SPOTS[i], look.muted)),
          ...numbers(row(6, 786, 140, 193, 14)),
        ]
      : numbers([...row(3, 290, 262, 362, 28), ...row(3, 676, 262, 362, 28)])),

    { kind: 'image', ...paper, src: PAPER, r: 22 },
    text({ x: paper.x + 30, y: paper.y + 16, w: paper.w - 60, h: 34 }, c.label, 25, '#8a2a22'),
    text({ x: paper.x + 30, y: paper.y + 54, w: paper.w - 60, h: paper.h - 68 }, c.headline, 38, C.ink, { font: F.title, lineHeight: 50 }),
    text({ x: PAD, y: 1248, w: INNER, h: 44 }, '재미로 보는 운세예요. 당첨 확률을 높이지 않아요.', 25, look.muted),
  ];
}

export const shareFileName = (c: ShareContent) => `don-jeomji-${c.round}-${c.method}.jpg`;
