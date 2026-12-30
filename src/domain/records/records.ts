import { SALES_CLOSE_HOUR } from '../weekly/round';

/** 사용자가 기록해 둔 번호 한 줄. 기기 안에만 저장한다. */
export interface NumberRecord {
  round: number;
  method: 'saju' | 'star' | 'tarot' | 'coin';
  numbers: number[];
}

/** 한 회차의 당첨번호 */
export interface Draw {
  round: number;
  /** 'YYYY-MM-DD' */
  date: string;
  numbers: number[];
  bonus: number;
  /** 1~3등 1인당 당첨금(세금 떼기 전) */
  prizes: number[];
}

/** scripts/draws/update.mjs가 만드는 파일 */
export type DrawFile = { draws: [number, string, number[], number, number[]][] };

export type Rank = 1 | 2 | 3 | 4 | 5;

const isNumbers = (v: unknown, size: number) =>
  Array.isArray(v) && v.length === size && v.every((n) => typeof n === 'number' && Number.isFinite(n));

/** 네트워크로 받은 값일 수 있으므로 모양을 확인한다. 이상하면 던진다. */
export function decodeDraws(file: unknown): Map<number, Draw> {
  const rows = (file as DrawFile | null)?.draws;
  if (!Array.isArray(rows)) throw new Error('당첨번호 파일의 모양이 다릅니다.');
  return new Map(
    rows.map((row) => {
      const [round, date, numbers, bonus, prizes] = row;
      if (typeof round !== 'number' || typeof date !== 'string' || !isNumbers(numbers, 6) || typeof bonus !== 'number' || !isNumbers(prizes, 3)) {
        throw new Error('당첨번호 파일의 모양이 다릅니다.');
      }
      return [round, { round, date, numbers, bonus, prizes }];
    }),
  );
}

export interface Result {
  matched: number[];
  bonus: boolean;
  /** null이면 낙첨 */
  rank: Rank | null;
  prize: number;
}

/** 6개=1등, 5개+보너스=2등, 5개=3등, 4개=4등, 3개=5등 */
export function checkNumbers(numbers: number[], draw: Draw): Result {
  const matched = numbers.filter((n) => draw.numbers.includes(n));
  const bonus = numbers.includes(draw.bonus);
  const hit = matched.length;
  const rank: Rank | null = hit === 6 ? 1 : hit === 5 ? (bonus ? 2 : 3) : hit === 4 ? 4 : hit === 3 ? 5 : null;
  const prize = rank === null ? 0 : rank === 4 ? 50_000 : rank === 5 ? 5_000 : draw.prizes[rank - 1];
  return { matched, bonus, rank, prize };
}

const same = (a: NumberRecord, b: NumberRecord) => a.round === b.round && a.numbers.join() === b.numbers.join();

export function hasRecord(records: NumberRecord[], r: NumberRecord): boolean {
  return records.some((x) => same(x, r));
}

/** 없으면 넣고, 있으면 뺀다. 같은 회차의 같은 번호는 한 번만 담는다. */
export function toggleRecord(records: NumberRecord[], r: NumberRecord): NumberRecord[] {
  return hasRecord(records, r) ? records.filter((x) => !same(x, r)) : [...records, r];
}

export interface RoundRecords {
  round: number;
  records: NumberRecord[];
}

/** 최근 회차부터 묶는다. 회차 안에서는 기록한 순서. */
export function byRound(records: NumberRecord[]): RoundRecords[] {
  const rounds = new Map<number, NumberRecord[]>();
  for (const r of records) rounds.set(r.round, [...(rounds.get(r.round) ?? []), r]);
  return [...rounds].sort(([a], [b]) => b - a).map(([round, list]) => ({ round, records: list }));
}

/** 회차의 추첨일 (토요일, 현지 자정) */
export function drawDateOf(round: number): Date {
  return new Date(2002, 11, 7 + (round - 1) * 7);
}

/** 판매가 끝나 추첨을 했거나 하고 있는 회차인지 */
export function isClosed(round: number, now: Date): boolean {
  const d = drawDateOf(round);
  return now.getTime() >= new Date(d.getFullYear(), d.getMonth(), d.getDate(), SALES_CLOSE_HOUR).getTime();
}

export interface Summary {
  /** 결과가 나온 기록 수 */
  checked: number;
  wins: number;
  best: Rank | null;
  total: number;
}

export function summarize(records: NumberRecord[], draws: Map<number, Draw>): Summary {
  const s: Summary = { checked: 0, wins: 0, best: null, total: 0 };
  for (const r of records) {
    const draw = draws.get(r.round);
    if (!draw) continue;
    s.checked++;
    const { rank, prize } = checkNumbers(r.numbers, draw);
    if (rank === null) continue;
    s.wins++;
    s.total += prize;
    s.best = s.best === null || rank < s.best ? rank : s.best;
  }
  return s;
}

export const wonText = (n: number) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',')}원`;
