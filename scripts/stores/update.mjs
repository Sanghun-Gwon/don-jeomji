/**
 * 판매점 자료 갱신: 동행복권 사이트의 판매점 조회와 1등 배출점 조회를 받아 src/data/stores.json을 만든다.
 *
 *   npm run stores:update            (약 5분, 한 번에 10곳씩만 주므로 천천히 나눠 받는다)
 *
 * 전화번호는 앱에 쓰지 않으므로 담지 않는다.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const HOST = 'https://www.dhlottery.co.kr';
const OUT = new URL('../../src/data/stores.json', import.meta.url);
const WORKERS = 3;
const today = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
// 중간에 끊겨도 같은 날 다시 실행하면 받은 데서 이어 간다.
const cache = join(tmpdir(), `don-jeomji-stores-${today}`);

async function get(name, path, params) {
  const file = join(cache, `${name}.json`);
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {}
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(`${HOST}${path}?${new URLSearchParams(params)}`, { signal: AbortSignal.timeout(60_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { data } = await res.json();
      if (!Array.isArray(data?.list)) throw new Error('목록이 없는 응답');
      await writeFile(file, JSON.stringify(data));
      return data;
    } catch (e) {
      if (attempt === 6) throw new Error(`${name} 받기 실패: ${e.message}`);
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
    }
  }
}

const storePage = (page) =>
  get(`page-${page}`, '/prchsplcsrch/selectLtShp.do', {
    l645LtNtslYn: 'Y', l520LtNtslYn: 'N', st5LtNtslYn: 'N', st10LtNtslYn: 'N', st20LtNtslYn: 'N', cpexUsePsbltyYn: 'N',
    srchCtpvNm: '', srchSggNm: '', pageNum: page, recordCountPerPage: 10, pageCount: 5,
  });

await mkdir(cache, { recursive: true });
const wins = await get('wins', '/wnprchsplcsrch/selectLtWnShp.do', { srchWnShpRnk: 1, srchLtEpsd: '', srchShpLctn: '' });
const first = await storePage(1);
const pages = Math.ceil(first.total / 10);
const rows = [...first.list];
let next = 2;
await Promise.all(
  Array.from({ length: WORKERS }, async () => {
    while (next <= pages) {
      const page = next++;
      rows.push(...(await storePage(page)).list);
      if (page % 100 === 0) console.log(`${page}/${pages}쪽`);
    }
  }),
);

const won = new Map();
for (const w of wins.list) {
  const v = won.get(w.ltShpId) ?? { count: 0, last: 0 };
  won.set(w.ltShpId, { count: v.count + 1, last: Math.max(v.last, w.draw) });
}

const clean = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const byId = new Map(rows.map((r) => [r.ltShpId, r]));
const skipped = { 인터넷판매: 0, 영업안함: 0, 좌표이상: 0, 주소없음: 0 };
const stores = [];
for (const [id, r] of byId) {
  const address = clean(r.bplcRdnmDaddr) || clean([r.tm1BplcLctnAddr, r.tm2BplcLctnAddr, r.tm3BplcLctnAddr, r.bplcLctnDaddr].join(' '));
  if (address.startsWith('동행복권(')) skipped.인터넷판매++;
  else if (r.slrOperSttsCd !== '1') skipped.영업안함++;
  else if (!address || !clean(r.conmNm)) skipped.주소없음++;
  else if (!(r.shpLat > 33 && r.shpLat < 39 && r.shpLot > 124 && r.shpLot < 132)) skipped.좌표이상++;
  else {
    const w = won.get(id);
    stores.push([clean(r.conmNm), address, +r.shpLat.toFixed(5), +r.shpLot.toFixed(5), w?.count ?? 0, w?.last ?? 0]);
  }
}
stores.sort((a, b) => a[1].localeCompare(b[1], 'ko') || a[0].localeCompare(b[0], 'ko'));

if (byId.size < first.total * 0.99) throw new Error(`판매점 ${first.total}곳 가운데 ${byId.size}곳만 받았습니다. 다시 실행해 주세요.`);
const draws = wins.list.map((w) => w.draw);
const head = JSON.stringify({ asOf: today, winRounds: [Math.min(...draws), Math.max(...draws)] }).slice(0, -1);
await writeFile(OUT, `${head},"stores":[\n${stores.map((s) => JSON.stringify(s)).join(',\n')}\n]}\n`);
console.log(`사이트 ${first.total}곳, 받은 ${byId.size}곳, 담은 ${stores.length}곳, 뺀 곳`, skipped);
console.log(`1등 이력 있는 판매점 ${stores.filter((s) => s[4]).length}곳, ${draws.length}건 중 ${stores.reduce((n, s) => n + s[4], 0)}건 연결`);
