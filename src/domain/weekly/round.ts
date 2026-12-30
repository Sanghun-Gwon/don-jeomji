/**
 * 로또 6/45 회차 계산.
 * 제1회 추첨 2002-12-07(토). 매주 토요일 추첨, 판매 마감은 토요일 20시.
 * 날짜는 기기 현지 시각(한국 시간)을 기준으로 한다.
 */

const FIRST_DRAW = Date.UTC(2002, 11, 7);
const DAY_MS = 86_400_000;
export const SALES_CLOSE_HOUR = 20;

export interface RoundInfo {
  /** 회차 번호 */
  round: number;
  /** 추첨일 (토요일, 현지 자정) */
  drawDate: Date;
  /** 판매 주간 시작 (추첨일 전 일요일) */
  weekStart: Date;
}

function utcDays(d: Date): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
}

/** now 시점에 살 수 있는 회차. 토요일 20시가 지나면 다음 회차. */
export function currentRound(now: Date = new Date()): RoundInfo {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let toSat = (6 - today.getDay() + 7) % 7;
  if (toSat === 0 && now.getHours() >= SALES_CLOSE_HOUR) toSat = 7;
  return roundOfDrawDate(
    new Date(today.getFullYear(), today.getMonth(), today.getDate() + toSat),
  );
}

export function roundOfDrawDate(drawDate: Date): RoundInfo {
  const round = Math.floor((utcDays(drawDate) - FIRST_DRAW / DAY_MS) / 7) + 1;
  const weekStart = new Date(drawDate.getFullYear(), drawDate.getMonth(), drawDate.getDate() - 6);
  return { round, drawDate, weekStart };
}
