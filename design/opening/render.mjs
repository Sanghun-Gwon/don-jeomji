// 오프닝의 엽전·빛과 앱 아이콘을 다시 만든다. playwright(크로미움)와 python3 Pillow가 필요하다.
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

/** 이름, viewBox [x, y, w, h], 배율, 그림, 구멍 뚫기 */
const layers = [
  ['glow', [-100, -100, 200, 200], 1, A.glow],
  ['point', [-22, -22, 44, 44], 3, A.point],
  ['sparkle', [-13, -13, 26, 26], 3, A.sparkle],
  // 구멍이 뚫린 로고. 마지막에 크게 확대되므로 크게 뽑는다.
  ['coin', [0, 0, 200, 200], 4, `<g filter="url(#grain)">${A.coin('none')}</g>`, true],
];
const bg = '#5c0f1f';
const icons = [
  ['icon', 1024, at(A.coin('#3e0914'), 0.76), bg],
  ['favicon', 48, at(A.coin('#3e0914', true), 1.04), null],
  ['splash-icon', 456, at(A.coin('none'), 1.04), null, true],
  ['android-icon-foreground', 512, at(A.coin('#3e0914'), 0.58), null],
  ['android-icon-monochrome', 432, at(A.mono, 0.58), null],
];

const b = await chromium.launch();
async function shot(file, vb, w, h, body, back, punch) {
  const p = await b.newPage({ viewport: { width: Math.ceil(w), height: Math.ceil(h) } });
  const mask = punch
    ? '<mask id="m"><rect width="200" height="200" fill="#fff"/><rect x="75.5" y="75.5" width="49" height="49" fill="#000"/></mask>'
    : '';
  await p.setContent(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Song+Myung&display=block&text=돈을점지">
<style>body{margin:0;background:${back ?? 'transparent'}}svg{display:block}</style>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb.join(' ')}"><defs>${A.defs}${mask}</defs><g ${punch ? 'mask="url(#m)"' : ''}>${body}</g></svg>`);
  await p.evaluate(() => document.fonts.load("40px 'Song Myung'", '돈을점지').then((f) => { if (!f.length) throw new Error('글꼴을 불러오지 못했습니다.'); }));
  await p.screenshot({ path: file, omitBackground: !back });
  await p.close();
}
for (const [n, vb, k, body, punch] of layers) {
  const png = join(tmp, `${n}.png`);
  await shot(png, vb, vb[2] * k, vb[3] * k, body, null, punch);
  execFileSync('python3', ['-c', 'import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).save(sys.argv[2],quality=88,method=6)', png, join(assets, 'opening', `${n}.webp`)]);
}
for (const [n, s, body, back, punch] of icons) await shot(join(assets, 'images', `${n}.png`), [0, 0, 200, 200], s, s, body, back, punch);
await b.close();
