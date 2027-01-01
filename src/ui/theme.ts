/** 돈을점지 · 점지당 디자인 토큰 (시안 '브랜드 요소' 기준) */
export const C = {
  yeonji: '#5c0f1f', // 연지 · 바탕
  night: '#3e0914', // 검붉은 밤 · 깊은 면
  deep: '#2a0a12',
  sky: '#232a52', // 오프닝 밤하늘 · 시작 화면 바탕
  glow: '#8a1a2c',
  hanji: '#f2e6cc', // 한지 · 카드, 글자
  hanjiLight: '#f7eedb',
  hanjiDark: '#eadbb9',
  gold: '#d9b25f', // 금박 · 버튼, 테두리
  goldDark: '#7a5a1c',
  seal: '#c8402e', // 주사 인장
  ink: '#1d1512',
  cream: '#fff6e3',
  muted: '#e9c9a8',
  faint: '#d7b3a0',
  cardBack: '#7d1527',
  brownText: '#4a3a33',
  label: '#6b4a3f',
} as const;

export const F = {
  title: 'SongMyung_400Regular',
  body: 'GowunDodum_400Regular',
} as const;

/** 점법별 톤. 사주=연지, 별자리=남청 밤하늘, 타로=먹빛과 금박 (시안 '이번 주 번호', '이번 주 별자리 번호') */
export const TONE = {
  saju: {
    deep: C.night, muted: C.muted, faint: C.faint,
    chip: 'rgba(242,230,204,0.12)', chipLine: 'rgba(242,230,204,0.25)',
    btnLine: 'rgba(242,230,204,0.4)',
    cell: 'rgba(242,230,204,0.08)', cellLine: 'rgba(242,230,204,0.18)',
    panel: 'rgba(62,9,20,0.55)', bar: 'rgba(46,8,18,0.72)',
  },
  star: {
    deep: '#070c26', muted: '#c3cff0', faint: '#b8c2de',
    chip: 'rgba(195,207,240,0.12)', chipLine: 'rgba(195,207,240,0.3)',
    btnLine: 'rgba(195,207,240,0.45)',
    cell: 'rgba(195,207,240,0.08)', cellLine: 'rgba(195,207,240,0.2)',
    panel: 'rgba(7,12,38,0.6)', bar: 'rgba(9,14,42,0.72)',
  },
  tarot: {
    deep: '#17132a', muted: '#ddd0c4', faint: '#c4b8b8',
    chip: 'rgba(239,210,154,0.12)', chipLine: 'rgba(239,210,154,0.32)',
    btnLine: 'rgba(239,210,154,0.45)',
    cell: 'rgba(239,210,154,0.08)', cellLine: 'rgba(239,210,154,0.2)',
    panel: 'rgba(18,14,34,0.62)', bar: 'rgba(16,13,30,0.76)',
  },
} as const;

export type MethodTone = keyof typeof TONE;

/** 타로 화면의 도장과 나침반 */
export const TAROT_INK = '#6b3d6e';

/** 별자리 화면의 남청 */
export const STAR = { sky: '#142060', cardBack: '#17225a', ink: '#121a3f', blue: '#24466b', bright: '#2c4f9e' } as const;
