"""사용자가 만든 타로 그림을 앱에 넣을 크기로 줄이고, 아직 없는 그림은 임시로 채운다.

  python3 design/tarot/build.py <원본 폴더> <엽전 원본.png>     (Pillow, numpy 필요)

원본 폴더의 파일 이름은 두 자리 카드 번호로 시작한다: 00-fool.png … 21-world.png, 뒷면은 back.png, 섞기 전 장면은 scene-shuffle.png, 타로판은 mat.png.
그림이 새로 오면 폴더에 넣고 다시 실행하면 된다. 앱이 읽는 목록(src/ui/tarotArt.ts)도 여기서 만든다.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets/tarot"
SRC = Path(sys.argv[1])
W, H = 640, 960
OUT.mkdir(exist_ok=True)


def load(path):
    im = Image.open(path).convert("RGB")
    # 2:3이 아니면 가운데를 맞춰 자른다.
    w = min(im.width, round(im.height * 2 / 3))
    h = min(im.height, round(w * 3 / 2))
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h)).resize((W, H), Image.LANCZOS)


def save(im, name):
    p = OUT / f"{name}.webp"
    im.save(p, quality=76, method=6)
    print(p.name, p.stat().st_size // 1024, "KB")


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


y, x = np.mgrid[0:H, 0:W].astype(np.float32)
MOON = (W / 2, H * 0.43, W * 0.3)


def sky():
    rng = np.random.default_rng(3)
    n = np.zeros((H, W), np.float32)
    for cell, amp in [(170, 0.5), (60, 0.3), (6, 0.12), (2, 0.1)]:
        a = Image.fromarray(rng.random((H // cell + 3, W // cell + 3)).astype(np.float32))
        n += amp * np.asarray(a.resize((W, H), Image.BICUBIC))
    a = np.array([0.125, 0.15, 0.265]) + (n[..., None] - 0.5) * np.array([0.13, 0.11, 0.13])
    for _ in range(70):
        px, py, s = rng.uniform(30, W - 30), rng.uniform(30, H - 30), rng.uniform(0.8, 1.9)
        a += (np.exp(-((x - px) ** 2 + (y - py) ** 2) / (2 * s * s)) * rng.uniform(0.3, 0.9))[..., None] * np.array([1, 0.84, 0.58])
    return a


def framed(inner, art, back):
    """첫 카드의 금테와 모서리 구름은 그대로 두고 가운데만 갈아 끼운다."""
    a = np.asarray(art, np.float32) / 255
    if back:  # 이름 자리가 없도록 위쪽 절반을 뒤집어 붙인다
        a = np.concatenate([a[: H // 2], a[: H // 2][::-1]])
    ex, ey = np.minimum(x, W - x), np.minimum(y, H - y)
    keep = 1 - smooth(np.minimum(ex, ey), 17, 21)
    top = lambda d: 1 - smooth(np.hypot(ex / 122, d / 88), 0.86, 1.04)
    keep = np.maximum(keep, top(y))
    if back:
        keep = np.maximum(keep, top(H - y))
    else:
        keep = np.maximum(keep, smooth(y, 853, 857))
        keep = np.maximum(keep, 1 - smooth(np.hypot(ex / 108, (H - y) / 158), 0.9, 1.04))
    return inner * (1 - keep[..., None]) + a * keep[..., None]


def moon(a):
    cx, cy, r = MOON
    d = np.hypot(x - cx, y - cy)
    glow = (np.exp(-np.maximum(d - r, 0) / 60) * 0.5)[..., None]
    a = a * (1 - glow) + np.array([0.95, 0.77, 0.52]) * glow
    m = (1 - smooth(d, r - 1.5, r + 1.5))[..., None]
    return a * (1 - m) + (np.array([0.99, 0.92, 0.78]) - smooth(d, r * 0.4, r)[..., None] * np.array([0.05, 0.11, 0.2])) * m


def to_image(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


art = {}
for p in [*sorted(SRC.glob("[0-2][0-9]-*.png")), *SRC.glob("back.png")]:
    key = "back" if p.stem == "back" else p.stem[:2]
    art[key] = load(p)
    save(art[key], key)

base = art["00"]
if len([k for k in art if k != "back"]) < 22:
    save(to_image(framed(moon(sky()), base, False)), "blank")
else:
    (OUT / "blank.webp").unlink(missing_ok=True)

if "back" not in art:
    a = sky()
    d = np.hypot(x - W / 2, y - H / 2)
    a += (np.exp(-((d / 190) ** 2)) * 0.5)[..., None] * np.array([0.9, 0.62, 0.34])
    ang = np.arctan2(y - H / 2, x - W / 2)
    ray = smooth(np.cos(ang * 24), 0.9, 1) * smooth(d, 176, 184) * (1 - smooth(d, 232, 244))
    line = np.clip(ray + np.exp(-(((d - 168) / 1.8) ** 2)) + np.exp(-(((d - 254) / 1.2) ** 2)), 0, 1)[..., None]
    a = a * (1 - line) + np.array([0.83, 0.66, 0.4]) * line
    im = to_image(framed(a, base, True)).convert("RGBA")
    coin = Image.open(sys.argv[2]).convert("RGBA")
    coin = coin.crop(coin.getchannel("A").point(lambda v: 255 * (v > 230)).getbbox()).resize((290, 290), Image.LANCZOS)
    im.alpha_composite(coin, ((W - 290) // 2, (H - 290) // 2))
    save(im.convert("RGB"), "back")


# 타로판: 위아래 장식은 그대로, 벨벳뿐인 가운데는 따로 잘라 화면 길이에 맞춰 늘인다 (src/ui/TarotMat.tsx)
m = Image.open(SRC / "mat.png").convert("RGB")
for name, y0, y1 in [("top", 0, 560), ("mid", 560, 1000), ("bottom", 1000, 1672)]:
    save(m.crop((0, y0, 941, y1)), f"mat-{name}")
save(Image.open(SRC / "scene-shuffle.png").convert("RGB"), "scene")

ids = sorted(int(k) for k in art if k != "back")
blank = "require('../../assets/tarot/blank.webp')" if len(ids) < 22 else "null"
lines = "\n".join(f"  {i}: require('../../assets/tarot/{i:02}.webp')," for i in ids)
(ROOT / "src/ui/tarotArt.ts").write_text(f"""import type {{ ImageSourcePropType }} from 'react-native';

/** design/tarot/build.py가 만드는 파일. 직접 고치지 않는다. */

/** 그림이 있는 카드. 없는 카드는 BLANK 위에 글자를 얹는다 */
export const TAROT_ART: Record<number, ImageSourcePropType | undefined> = {{
{lines}
}};
export const TAROT_BLANK: ImageSourcePropType | null = {blank};
export const TAROT_BACK: ImageSourcePropType = require('../../assets/tarot/back.webp');
""")
