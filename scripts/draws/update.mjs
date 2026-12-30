/**
 * 당첨번호 갱신: 동행복권의 회차별 당첨번호 조회에서 새 회차를 받아 src/data/draws.json 뒤에 붙인다.
 *
 *   npm run draws:update
 *
 * 매주 토요일 밤 GitHub Actions(.github/workflows/draws.yml)가 실행한다.
 * 한 회차 = [회차, 추첨일, 번호 6개, 보너스, 1~3등 1인당 당첨금]. 4등과 5등은 금액이 정해져 있어 담지 않는다.
 */
import { readFile, writeFile } from 'node:fs/promises';

const OUT = new URL('../../src/data/draws.json', import.meta.url);
const URL_BASE = 'https://www.dhlottery.co.kr/lt645/selectPstLt645Info.do';
/** 기록 기능이 생기기 전 회차는 필요 없으므로 여기서부터 모은다 */
const FIRST = 1250;

async function getList(params) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(`${URL_BASE}?${new URLSearchParams(params)}`, { signal: AbortSignal.timeout(20_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { data } = await res.json();
      if (!Array.isArray(data?.list)) throw new Error('목록이 없는 응답');
      return data.list;
    } catch (e) {
      if (attempt === 5) throw new Error(`당첨번호 받기 실패: ${e.message}`);
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
    }
  }
}

function toRow(d) {
  const numbers = [d.tm1WnNo, d.tm2WnNo, d.tm3WnNo, d.tm4WnNo, d.tm5WnNo, d.tm6WnNo].sort((a, b) => a - b);
  const all = [...numbers, d.bnsWnNo];
  if (new Set(all).size !== 7 || !all.every((n) => Number.isInteger(n) && n >= 1 && n <= 45)) {
    throw new Error(`제${d.ltEpsd}회 번호가 이상합니다: ${all}`);
  }
  const date = new Date((Date.UTC(2002, 11, 7) / 86_400_000 + (d.ltEpsd - 1) * 7) * 86_400_000).toISOString().slice(0, 10);
  if (date.replaceAll('-', '') !== d.ltRflYmd) throw new Error(`제${d.ltEpsd}회 추첨일이 맞지 않습니다: ${d.ltRflYmd}`);
  return [d.ltEpsd, date, numbers, d.bnsWnNo, [d.rnk1WnAmt, d.rnk2WnAmt, d.rnk3WnAmt]];
}

const saved = await readFile(OUT, 'utf8').then((s) => JSON.parse(s).draws, () => []);
const [latest] = await getList({});
const from = saved.length ? saved.at(-1)[0] + 1 : FIRST;
if (!latest) throw new Error('최근 회차가 없는 응답');

const rows = latest.ltEpsd < from ? [] : (await getList({ srchStrLtEpsd: from, srchEndLtEpsd: latest.ltEpsd }))
  // 추첨 직후에는 번호만 있고 당첨금 집계가 비어 있을 수 있다. 집계가 끝난 회차만 담는다.
  .filter((d) => d.rnk3WnAmt > 0)
  .map(toRow)
  .sort((a, b) => a[0] - b[0]);
const draws = [...saved, ...rows];
draws.forEach((d, i) => {
  if (d[0] !== draws[0][0] + i) throw new Error(`제${d[0]}회 앞에 빠진 회차가 있습니다.`);
});

if (rows.length === 0) {
  console.log(`새 회차 없음 (사이트 최근 제${latest.ltEpsd}회, 파일 제${saved.at(-1)?.[0]}회)`);
} else {
  await writeFile(OUT, `{"draws":[\n${draws.map((d) => JSON.stringify(d)).join(',\n')}\n]}\n`);
  console.log(`제${rows[0][0]}회~제${rows.at(-1)[0]}회 추가`);
}
