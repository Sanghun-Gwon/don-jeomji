// 오프닝의 빛과 안드로이드 단색 아이콘을 다시 만든다. playwright(크로미움)와 python3 Pillow가 필요하다.
// 엽전과 나머지 아이콘은 design/coin/build.py가 만든다.
//   node design/opening/render.mjs
// 배경 그림(scene.webp)은 사용자가 만든 원본을 webp로 바꾼 것이라 여기서 만들지 않는다.
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as A from './art.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const assets = join(dirname(fileURLToPath(import.meta.url)), '../../assets');
const tmp = mkdtempSync(join(tmpdir(), 'opening-'));
const at = (s, k = 1) => `<g transform="translate(100 100) scale(${k}) translate(-100 -100)">${s}</g>`;

/** 이름, viewBox [x, y, w, h], 배율, 그림 */
const layers = [
  ['glow', [-100, -100, 200, 200], 1, A.glow],
  ['point', [-22, -22, 44, 44], 3, A.point],
  ['sparkle', [-13, -13, 26, 26], 3, A.sparkle],
];
const icons = [['android-icon-monochrome', 432, at(A.mono, 0.58)]];

const b = await chromium.launch();
async function shot(file, vb, w, h, body) {
  const p = await b.newPage({ viewport: { width: Math.ceil(w), height: Math.ceil(h) } });
  await p.setContent(`<style>body{margin:0;background:transparent}svg{display:block}</style>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb.join(' ')}"><defs>${A.defs}</defs>${body}</svg>`);
  await p.screenshot({ path: file, omitBackground: true });
  await p.close();
}
for (const [n, vb, k, body] of layers) {
  const png = join(tmp, `${n}.png`);
  await shot(png, vb, vb[2] * k, vb[3] * k, body);
  execFileSync('python3', ['-c', 'import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).save(sys.argv[2],quality=88,method=6)', png, join(assets, 'opening', `${n}.webp`)]);
}
for (const [n, s, body] of icons) await shot(join(assets, 'images', `${n}.png`), [0, 0, 200, 200], s, s, body);
await b.close();
