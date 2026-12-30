/** 오프닝 배경 그림의 크기와, 그림 안에서 화면에 꼭 남아야 하는 부분(픽셀 좌표) */
export const SCENE = { w: 941, h: 1672 };
export const KEEP = { left: 162, right: 858, top: 645, bottom: 975 }; // 머리 장식, 타로, 펼친 손
/** 좌우를 잘라야 할 때 가운데로 둘 지점 */
const FOCUS = { x: (KEEP.left + KEEP.right) / 2, y: 780 };

interface Pt { x: number; y: number }

export interface OpeningLayout {
  /** 그림 1픽셀이 화면에서 차지하는 크기 */
  k: number;
  stage: { x: number; w: number; h: number };
  image: { position: 'absolute'; left: number; top: number; width: number; height: number };
  moon: Pt & { r: number };
  cards: Pt;
  hand: Pt;
  apex: Pt;
  stars: Pt[];
  sparkles: (Pt & { size: number })[];
  logo: Pt & { size: number };
  /** 엽전 구멍이 화면을 다 덮을 때의 배율 */
  zoom: number;
}

/** 아래쪽 은하수에서 반짝일 자리와 크기 */
const SPARKLES: [number, number, number][] = [
  [858, 900, 26], [905, 985, 34], [838, 1040, 24], [60, 1205, 30], [150, 1235, 38], [262, 1215, 24],
  [300, 1290, 22], [475, 1590, 40], [560, 1545, 26], [640, 1500, 34], [716, 1450, 26], [790, 1425, 40],
  [872, 1352, 30], [345, 1622, 28], [700, 1290, 22], [420, 1560, 22],
];
const STARS: [number, number][] = [[-250, 235], [-150, 95], [-20, 205], [95, 70], [215, 160], [140, 330]];

export function layoutOpening(width: number, height: number, insetTop: number): OpeningLayout {
  // 가로로 넓은 화면(웹, 태블릿 가로)에서는 가운데 기둥만 쓴다.
  const w = Math.min(width, height * 0.75);
  const k = Math.max(w / SCENE.w, height / SCENE.h);
  const iw = SCENE.w * k, ih = SCENE.h * k;
  const left = Math.min(0, Math.max(w - iw, w / 2 - FOCUS.x * k));
  const top = Math.min(0, Math.max(height - ih, height / 2 - FOCUS.y * k));
  const at = (x: number, y: number): Pt => ({ x: left + x * k, y: top + y * k });

  // 로고와 이름이 상태 표시줄 아래, 머리 장식 위의 빈 하늘에 들어가게 한다. (이름 아랫단은 로고 중심에서 0.94배)
  const skyTop = insetTop + 16, skyBottom = at(0, KEEP.top).y;
  const size = Math.min(w * 0.38, height * 0.2, (skyBottom - skyTop) / 1.55);
  const cx = w / 2;
  const y = Math.min(skyBottom - size * 0.94, Math.max(skyTop + size / 2, skyTop + (skyBottom - skyTop) * 0.42));
  const far = Math.max(y, height - y, w / 2);

  return {
    k,
    stage: { x: (width - w) / 2, w, h: height },
    image: { position: 'absolute', left, top, width: iw, height: ih },
    moon: { ...at(455, 870), r: 342 * k },
    cards: at(222, 800),
    hand: at(812, 875),
    apex: { x: cx, y },
    stars: STARS.map(([x, sy]) => ({ x: cx + x * k, y: Math.max(insetTop + 20, y + (sy - 190) * k) })),
    sparkles: SPARKLES.map(([x, sy, s]) => ({ ...at(x, sy), size: s * k })),
    logo: { x: cx, y, size },
    zoom: (far / (size * 0.1225)) * 1.05,
  };
}
