"""오프닝 그림에서 화면 배경, 점법 카드 그림, 한지 결을 만든다.

  python3 design/backgrounds/build.py <무녀 신 원본.png>     (Pillow, numpy 필요)
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

OUT = Path(__file__).resolve().parents[2] / "assets" / "bg"
src = Image.open(sys.argv[1]).convert("RGB")
W, H = 941, 2037  # 가장 긴 폰(19.5:9)까지 채우는 비율
A = np.asarray(src, dtype=np.float32) / 255


def blur(a, r):
    ch = [Image.fromarray((np.clip(a[..., i], 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)) for i in range(a.shape[2])]
    return np.stack([np.asarray(c, dtype=np.float32) / 255 for c in ch], -1)


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def tile(a, h, w):
    """거울처럼 뒤집어 이어 붙여 이음매를 없앤다."""
    a = np.concatenate([a, a[:, ::-1]], 1)
    a = np.concatenate([a, a[::-1]], 0)
    return np.tile(a, (h // a.shape[0] + 1, w // a.shape[1] + 1, 1))[:h, :w]


# 아무것도 그려지지 않은 하늘 조각에서 한지 결(명암)만 뽑는다.
patch = A[110:330, 175:745]
grain = (patch - blur(patch, 14)).mean(-1, keepdims=True)


def cloudy(h, w, seed=7):
    """크기가 다른 얼룩을 겹친 옅은 명암. 이어 붙인 티가 나지 않게 결과 따로 만든다."""
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32)
    for cell, amp in [(260, 0.5), (110, 0.32), (48, 0.18)]:
        n = rng.random((h // cell + 3, w // cell + 3)) * 255
        out += amp * np.asarray(Image.fromarray(n.astype(np.uint8)).resize((w, h), Image.BICUBIC), dtype=np.float32) / 255
    return ((out - out.mean()) * 0.16)[..., None]

yy = np.linspace(0, 1, H)[:, None, None]


def ramp(stops):
    ys, cs = zip(*stops)
    cs = np.array([[int(c[i : i + 2], 16) / 255 for i in (1, 3, 5)] for c in cs])
    return np.stack([np.interp(yy[:, 0, 0], ys, cs[:, i]) for i in range(3)], -1)[:, None, :]


def background(stops, tint, galaxy, name):
    base = np.repeat(ramp(stops), W, 1)
    base = base + tile(grain, H, W) * 0.9 + cloudy(H, W)

    # 위쪽: 그림의 금빛 구름과 별자리를 자리 그대로 얹는다.
    top = A[:520]
    gold = smooth(top[..., :1] - top[..., 2:], -0.12, 0.10)
    fade = 1 - smooth(np.arange(520)[:, None, None], 440, 520)
    k = gold * fade * 0.72
    base[:520] = base[:520] * (1 - k) + top * k

    # 아래쪽: 은하수와 옷자락이 안개처럼 비친다.
    low = A[1180:1672]
    n = low.shape[0]
    y0 = H - n
    m = smooth(np.arange(n)[:, None, None], 0, 330) * galaxy
    low = low * (1 - tint) + low.mean(-1, keepdims=True) * np.array(tint_color) * tint
    base[y0:] = base[y0:] * (1 - m) + low * m * 0.62
    save(base, name, (780, round(780 * H / W)), 84)


def save(a, name, size, q):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize(size, Image.LANCZOS)
    im.save(OUT / f"{name}.webp", quality=q, method=6)
    print(name, im.size, (OUT / f"{name}.webp").stat().st_size // 1024, "KB")


tint_color = [1, 1, 1]
background([(0, "#262f58"), (0.35, "#232b54"), (0.7, "#2a254c"), (1, "#371f3c")], 0.0, 0.75, "home")
tint_color = [0.62, 0.82, 1.5]
background([(0, "#262f58"), (0.4, "#1d2753"), (0.75, "#151d46"), (1, "#0e1438")], 0.75, 0.7, "star")
tint_color = [1.5, 0.62, 0.72]
background([(0, "#6a1a30"), (0.4, "#5a1428"), (0.75, "#45101f"), (1, "#320b18")], 0.35, 0.7, "saju")

# 점법 카드의 그림 (가로세로비 350:144)
for name, x, y, w in [("card-saju", 235, 890, 395), ("card-star", 500, 6, 441), ("card-tarot", 0, 742, 300)]:
    h = round(w * 144 / 350)
    save(A[y : y + h, x : x + w], name, (840, 346), 78)

# 한지: 밝은 종이에 같은 결을 얹는다. 카드 뒷면은 연지와 남청.
g = tile(grain, 440, 760)
c = cloudy(440, 760, 3)
for name, hexc, s in [("paper", "#f2e6cc", 1.0), ("back-saju", "#7d1b30", 1.3), ("back-star", "#1c2862", 1.3)]:
    rgb = np.array([int(hexc[i : i + 2], 16) / 255 for i in (1, 3, 5)])
    save(rgb + (g * 0.9 + c * 0.7) * s, name, (760, 440), 85)
