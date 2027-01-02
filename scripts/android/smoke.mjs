// 가상(또는 USB로 연결한) 안드로이드 폰에 깔린 앱을 켜서 눌러 보고, 화면을 smoke/에 남긴다.
// 실행: node scripts/android/smoke.mjs  (adb 필요)
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const PKG = 'com.sanghungwon.donjeomji';
const adb = (...args) => execFileSync('adb', args, { maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] });
const sh = (cmd) => adb('shell', cmd).toString();
const failures = [];

/** 화면에 보이는 것들: 글자와 이름표, 가운데 좌표 */
function nodes() {
  let xml = '';
  try {
    xml = adb('exec-out', 'uiautomator', 'dump', '/dev/tty').toString();
  } catch {
    return [];
  }
  return [...xml.matchAll(/<node [^>]*>/g)].map(([tag]) => {
    const attr = (k) => (tag.match(new RegExp(` ${k}="([^"]*)"`))?.[1] ?? '').replace(/&#10;/g, ' ').replace(/&amp;/g, '&');
    const [x1, y1, x2, y2] = attr('bounds').match(/-?\d+/g)?.map(Number) ?? [0, 0, 0, 0];
    return { text: attr('text'), desc: attr('content-desc'), cls: attr('class'), x: (x1 + x2) >> 1, y: (y1 + y2) >> 1 };
  });
}
const has = (n, re) => re.test(n.text) || re.test(n.desc);

async function waitFor(re, seconds = 25, scroll = false) {
  const end = Date.now() + seconds * 1000;
  do {
    const hit = nodes().find((n) => has(n, re));
    if (hit) return hit;
    if (scroll) sh('input swipe 540 1700 540 900 400');
    await sleep(700);
  } while (Date.now() < end);
  throw new Error(`화면에 없음: ${re}`);
}
async function tap(re, { scroll = false, seconds } = {}) {
  let n = await waitFor(re, seconds, scroll);
  if (scroll) {
    await sleep(600);
    n = nodes().find((m) => has(m, re)) ?? n;
  }
  sh(`input tap ${n.x} ${n.y}`);
  await sleep(900);
}
const shot = (name) => writeFileSync(`smoke/${name}.png`, adb('exec-out', 'screencap', '-p'));
/** 가상 폰을 서울시청에 둔다. 위치를 묻는 동안 새 신호가 와야 잡힌다. */
const atSeoul = () => adb('emu', 'geo', 'fix', '126.9780', '37.5665');
const open = (path) => sh(`am start -W -a android.intent.action.VIEW -d donjeomji://${path} ${PKG}`);

async function step(name, run) {
  try {
    const note = await run();
    console.log(`ok    ${name}${note ? `: ${note}` : ''}`);
  } catch (e) {
    failures.push(name);
    console.log(`FAIL  ${name}: ${e.message}`);
    console.log('      화면:', nodes().map((n) => n.text || n.desc).filter(Boolean).join(' | ').slice(0, 800));
  }
  shot(name.replace(/\s/g, '-'));
}

mkdirSync('smoke', { recursive: true });
sh('logcat -c');

await step('1 첫 화면', async () => {
  sh(`monkey -p ${PKG} -c android.intent.category.LAUNCHER 1`);
  await sleep(2500);
  shot('0-오프닝');
  await waitFor(/사주/, 40);
});
await step('2 사주 번호', async () => {
  open('input');
  await waitFor(/점지받기/);
  const fields = nodes().filter((n) => n.cls.endsWith('EditText'));
  if (fields.length !== 3) throw new Error(`입력 칸 ${fields.length}개`);
  for (const [i, v] of ['1993', '2', '7'].entries()) {
    sh(`input tap ${fields[i].x} ${fields[i].y}`);
    sh(`input text ${v}`);
  }
  sh('input keyevent 111');
  await tap(/^점지받기$/, { scroll: true });
  await waitFor(/점지받은 여섯 수/);
  return nodes().map((n) => n.text || n.desc).filter(Boolean).join(' | ').slice(0, 900);
});
await step('3 번호 카드', async () => {
  await tap(/결과 카드 보내기/, { scroll: true });
  await waitFor(/사진첩에 저장/);
});
await step('4 사진첩 저장', async () => {
  await tap(/사진첩에 저장/);
  await sleep(2500);
  const ask = nodes().find((n) => /^(Allow|허용)$/i.test(n.text));
  if (ask) sh(`input tap ${ask.x} ${ask.y}`);
  await waitFor(/저장했어요/);
  return sh('content query --uri content://media/external/images/media --projection _display_name:relative_path').trim().slice(0, 300);
});
await step('5 보내기 창', async () => {
  await tap(/^보내기$/);
  await sleep(3000);
  const top = sh('dumpsys activity activities | grep -m1 topResumedActivity');
  if (!/Chooser|Resolver|intentresolver/i.test(top)) throw new Error(top);
  sh('input keyevent 4');
});
await step('6 내 위치 판매점', async () => {
  open('stores');
  await tap(/내 위치로 찾기/, { scroll: true });
  await tap(/While using the app|앱 사용 중에만/i);
  for (let i = 0; i < 20; i++) {
    atSeoul();
    await sleep(1000);
    const now = nodes();
    if (now.some((n) => has(n, /내 위치에서 .*km 안/))) return;
    const retry = now.find((n) => has(n, /찾지 못했어요/)) && now.find((n) => has(n, /내 위치로 찾기/));
    if (retry) sh(`input tap ${retry.x} ${retry.y}`);
  }
  console.log(sh('dumpsys location | head -60'), sh('logcat -d -v brief | grep -i -E "location" | tail -30'));
  await waitFor(/내 위치에서 .*km 안/, 5);
});
await step('7 네이버지도', async () => {
  await tap(/네이버지도로 보기/, { scroll: true });
  await sleep(4000);
  const top = sh('dumpsys activity activities | grep -m1 topResumedActivity');
  if (top.includes(PKG)) throw new Error(`앱 밖으로 나가지 않음: ${top}`);
  return top.trim();
});
await step('8 추첨일 알림', async () => {
  open('history');
  await tap(/^켜기$/);
  await sleep(1500);
  const ask = nodes().find((n) => /^(Allow|허용)$/i.test(n.text));
  if (ask) sh(`input tap ${ask.x} ${ask.y}`);
  await waitFor(/켜짐/);
  const alarms = sh(`dumpsys alarm | grep -A4 ${PKG} | grep -m3 -E 'origWhen|when='`);
  return alarms.trim().replace(/\s+/g, ' ');
});
for (const [i, path] of ['star', 'tarot', 'coin'].entries()) {
  await step(`${9 + i} ${path}`, async () => {
    open(path);
    await sleep(4000);
    if (!sh('dumpsys activity activities | grep -m1 topResumedActivity').includes(PKG)) throw new Error('앱이 꺼짐');
  });
}

const log = sh('logcat -d -v brief');
writeFileSync('smoke/logcat.txt', log);
const crashes = log.split('\n').filter((l) => /FATAL EXCEPTION|E\/ReactNativeJS|E\/AndroidRuntime/.test(l));
if (crashes.length) {
  failures.push('오류 기록');
  console.log(crashes.slice(0, 40).join('\n'));
}
if (failures.length) {
  console.log(`\n실패 ${failures.length}개: ${failures.join(', ')}`);
  process.exit(1);
}
