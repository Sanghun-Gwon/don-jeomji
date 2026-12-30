import { signOfLongitude, type SunSign } from './sunSign';

export type MoonPhase = 'new' | 'waxing' | 'full' | 'waning';

export interface Moon {
  /** 달이 머무는 별자리 */
  sign: SunSign;
  phase: MoonPhase;
  /** 해와 달 사이의 각 (0=삭, 180=보름) */
  elongation: number;
}

export const MOON_PHASE_LABEL: Record<MoonPhase, string> = {
  new: '새 달', waxing: '차오르는 달', full: '보름달', waning: '기우는 달',
};

const J2000 = Date.UTC(2000, 0, 1, 12);
const sin = (deg: number) => Math.sin((deg * Math.PI) / 180);
const norm = (deg: number) => ((deg % 360) + 360) % 360;

/** 달의 위치. 주요 섭동항만 쓴 근사식이라 오차는 약 0.3도(달 움직임으로 30여 분). */
export function moonAt(utcMs: number): Moon {
  const d = (utcMs - J2000) / 86_400_000;
  const D = 297.85 + 12.190749 * d; // 평균 이각
  const M = 357.529 + 0.98560028 * d; // 해의 평균 근점각
  const m = 134.963 + 13.064993 * d; // 달의 평균 근점각
  const F = 93.272 + 13.22935 * d; // 달의 위도 인수
  const moon =
    218.316 + 13.176396 * d + 6.289 * sin(m) + 1.274 * sin(2 * D - m) + 0.658 * sin(2 * D) +
    0.214 * sin(2 * m) - 0.186 * sin(M) - 0.114 * sin(2 * F);
  const sun = 280.459 + 0.98564736 * d + 1.915 * sin(M) + 0.02 * sin(2 * M);
  const elongation = norm(moon - sun);
  return { sign: signOfLongitude(moon), phase: phaseOf(elongation), elongation };
}

/** 삭과 보름은 앞뒤 22.5도(약 이틀)까지로 본다. */
function phaseOf(e: number): MoonPhase {
  if (e < 22.5 || e >= 337.5) return 'new';
  if (e < 157.5) return 'waxing';
  if (e < 202.5) return 'full';
  return 'waning';
}

/** 추첨일 밤 20시 45분(한국 시각)의 달. 기기 시간대와 무관하게 같다. */
export function drawNightMoon(drawDate: Date): Moon {
  return moonAt(Date.UTC(drawDate.getFullYear(), drawDate.getMonth(), drawDate.getDate(), 11, 45));
}
