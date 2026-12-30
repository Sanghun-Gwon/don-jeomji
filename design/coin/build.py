"""오프닝 그림의 붓질과 금박을 닮은 엽전, 앱 아이콘, 번호 카드를 만든다.

  python3 design/coin/build.py <무녀 신 원본.png> [엽전 그림.png]     (Pillow, numpy 필요. npm install을 먼저 한다)

엽전 그림을 주면 직접 그리는 대신 그 그림을 로고, 앱 아이콘, 뿌리는 엽전, 카드 뒷면에 모두 쓴다.
정면에서 본 엽전 하나가 단색(또는 투명) 배경 가운데에 있고, 구멍에 배경이 비치는 그림이어야 한다.
네 글자는 여기서 새긴다. 그림에 이미 글자가 있으면 끝에 --lettered를 붙인다.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "assets"
FONT = next((ROOT / "node_modules/@expo-google-fonts/song-myung").rglob("*.ttf"))
A = np.asarray(Image.open(sys.argv[1]).convert("RGB"), dtype=np.float32) / 255


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, r):
    """한 장(흑백)을 흐린다."""
    k = np.exp(-0.5 * (np.arange(-int(3 * r) - 1, int(3 * r) + 2) / max(r, 1e-3)) ** 2)
    k /= k.sum()
    p = len(k) // 2
    b = np.pad(np.asarray(a, np.float32), p, mode="edge")
    b = np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 0, b)
    return np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 1, b)


def noise(h, w, layers, seed):
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32)
    for cell, amp in layers:
        n = rng.random((int(h / cell) + 3, int(w / cell) + 3)).astype(np.float32)
        out += amp * np.asarray(Image.fromarray(n).resize((w, h), Image.BICUBIC))
    return out / sum(a for _, a in layers)


def color(*hexes):
    return [np.array([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)], np.float32) for h in hexes]


def ramp(v, stops):
    xs, cs = zip(*stops)
    cs = np.array(color(*cs))
    return np.stack([np.interp(v, xs, cs[:, i]) for i in range(3)], -1).astype(np.float32)


# 아무것도 그려지지 않은 하늘에서 한지 결만 뽑는다.
_p = A[110:330, 175:745].mean(-1)
_g = _p - blur(_p, 10)


def grain(h, w):
    g = np.concatenate([_g, _g[:, ::-1]], 1)
    g = np.concatenate([g, g[::-1]], 0)
    return np.tile(g, (h // g.shape[0] + 1, w // g.shape[1] + 1))[:h, :w]


# 그림 속 금빛 구름과 허리 노리개에서 고른 금색
GOLD = [(0, "#3b2119"), (0.22, "#6f4a2c"), (0.45, "#a87c48"), (0.66, "#cfa668"), (0.84, "#efd29a"), (1, "#fff1cd")]


def foil(h, w, seed=1, scale=1.0):
    """긁히고 얼룩진 금박의 명암 (0 근처)"""
    n = noise(h, w, [(90 * scale, 0.5), (34 * scale, 0.5), (12 * scale, 0.45), (5 * scale, 0.3)], seed)
    vein = 1 - np.abs(noise(h, w, [(40 * scale, 1), (17 * scale, 0.6)], seed + 9) - 0.5) * 2
    return (n - 0.5) * 0.75 + smooth(vein, 0.9, 1) * 0.12


def coin(size, letters):
    """왼쪽 위에서 달빛을 받는 엽전. 테두리는 도드라지고 글자는 먹으로 쓴 듯 짙다."""
    S = size
    y, x = np.mgrid[0:S, 0:S].astype(np.float32)
    u, v = (x + 0.5) / S * 200 - 100, (y + 0.5) / S * 200 - 100
    wob = (noise(S, S, [(S / 7, 1), (S / 22, 0.4)], 5) - 0.5) * (1.5 if letters else 1.2)
    r = np.hypot(u, v) + wob
    q = np.maximum(np.abs(u + wob * 0.4), np.abs(v - wob * 0.4))
    px = 200 / S
    rim, half, wall = (83, 24, 32) if letters else (72, 26, 37)
    alpha = (1 - smooth(r, 95 - px, 95 + px)) * smooth(q, half - px, half + px)
    raised = np.maximum(smooth(r, rim, rim + 3), 1 - smooth(q, wall - 1.5, wall + 1.5))
    ink = np.zeros((S, S), np.float32)
    if letters:
        im = Image.new("L", (S, S))
        d = ImageDraw.Draw(im)
        f = ImageFont.truetype(str(FONT), round(S * 0.225))
        for ch, cx, cy in [("돈", 100, 43), ("을", 157, 100), ("점", 100, 157), ("지", 43, 100)]:
            d.text((cx * S / 200, cy * S / 200), ch, font=f, fill=255, anchor="mm", stroke_width=max(1, S // 400))
        ink = np.asarray(im, np.float32) / 255
    height = blur(raised, S / 200) - smooth(r, 88, 98) * 0.7
    gy, gx = np.gradient(height)
    light = (gx + gy) * S / 48
    tone = 0.55 + foil(S, S, 3, S / 800) + np.clip(light, -0.24, 0.3)
    tone += (-(u + v) / 200) * 0.2  # 왼쪽 위의 달빛
    tone += raised * 0.1 - 0.02
    # 붓으로 두른 짙은 선
    edge = np.exp(-(((r - rim) / 1.8) ** 2)) + np.exp(-(((q - wall) / 1.8) ** 2)) + smooth(r, 91, 95) + (1 - smooth(q, half, half + 3))
    tone -= np.clip(edge, 0, 1) * 0.26
    # 글자 아래쪽 가장자리에만 옅은 빛을 남기고 안은 짙게 채운다.
    if letters:
        d = S // 200
        tone += np.clip(np.roll(ink, (d, d), (0, 1)) - ink, 0, 1) * 0.16
        tone = tone * (1 - ink) + (0.08 + foil(S, S, 4, S / 800) * 0.25) * ink
    rgb = ramp(np.clip(tone, 0, 1), GOLD) + grain(S, S)[..., None] * 0.8
    return np.dstack([np.clip(rgb, 0, 1), alpha])


def cut_out(path, size=1200):
    """엽전 그림에서 배경과 네모 구멍을 지우고 엽전에 꼭 맞게 자른다."""
    im = Image.open(path).convert("RGBA")
    a = np.asarray(im, dtype=np.float32) / 255
    if a[0, 0, 3] > 0.5:  # 불투명한 배경: 네 귀퉁이 색과 다른 곳만 남긴다
        k = max(8, min(im.size) // 40)
        bg = np.median(np.concatenate([a[:k, :k], a[:k, -k:], a[-k:, :k], a[-k:, -k:]]).reshape(-1, 4), 0)[:3]
        solid = smooth(blur(np.abs(a[..., :3] - bg).max(-1), 1), 0.07, 0.16)
    else:
        solid = a[..., 3]
    ys, xs = np.where(solid > 0.5)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    if not 0.93 < (x1 - x0) / (y1 - y0) < 1.07:
        raise SystemExit("엽전 둘레를 찾지 못했습니다. 정면에서 본 엽전 하나만 있는 그림인지 확인해 주세요.")
    h, w = solid.shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    cx, cy, R = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0 + y1 - y0) / 4
    # 구멍은 가운데에서 상하좌우로 나아가 처음 만나는 금속까지로 본다. 안쪽 얼룩은 지우지 않는다.
    ix, iy = int(cx), int(cy)
    if solid[iy, ix] > 0.5:
        raise SystemExit("가운데 네모 구멍에 배경이 비치지 않는 그림입니다.")
    reach = [np.argmax(v > 0.5) for v in (solid[iy, ix:], solid[iy, ix::-1], solid[iy:, ix], solid[iy::-1, ix])]
    hole = (x < ix + reach[0]) & (x > ix - reach[1]) & (y < iy + reach[2]) & (y > iy - reach[3])
    r = np.hypot(x - cx, y - cy)
    alpha = np.where(hole | (r > R * 0.9), solid, 1) * (1 - smooth(r, R * 1.02, R * 1.03))
    out = np.dstack([a[..., :3], alpha])[y0:y1, x0:x1]
    return shrink(out, (size, size)), sum(reach) / 4 / R


def engrave(a, hole):
    """구멍과 테두리 사이 네 자리에 돈·을·점·지를 먹빛으로 새긴다. hole은 반지름에 대한 구멍 반쪽의 비율."""
    S = a.shape[0]
    room = 0.86 - hole  # 바깥 테두리를 뺀 빈자리
    at = (hole + room * 0.53) * S / 2
    im = Image.new("L", (S, S))
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(str(FONT), round(min(room * 0.72, 0.46) * S / 2))
    for ch, dx, dy in [("돈", 0, -1), ("을", 1, 0), ("점", 0, 1), ("지", -1, 0)]:
        d.text((S / 2 + dx * at, S / 2 + dy * at), ch, font=f, fill=255, anchor="mm", stroke_width=S // 400)
    ink = np.asarray(im, np.float32) / 255
    o = S // 200
    lit = np.clip(np.roll(ink, (o, o), (0, 1)) - ink, 0, 1)[..., None]
    ink = ink[..., None]
    dark = a[..., :3] * 0.22 + color("#3b2119")[0] * 0.55
    rgb = np.clip(a[..., :3] + lit * 0.14, 0, 1) * (1 - ink) + dark * ink
    return np.dstack([rgb, a[..., 3]])


def shrink(a, size):
    """알파를 곱한 채 줄여 테두리가 어두워지지 않게 한다."""
    pre = np.dstack([a[..., :3] * a[..., 3:], a[..., 3]])
    ch = [np.asarray(Image.fromarray(pre[..., i]).resize(size, Image.LANCZOS)) for i in range(4)]
    al = np.clip(ch[3], 0, 1)
    return np.dstack([np.clip(np.stack(ch[:3], -1) / np.maximum(al, 1e-3)[..., None], 0, 1), al])


def over(base, top, x, y, k=1.0):
    """base(RGB) 위에 top(RGBA)을 얹는다. 밖으로 나간 부분은 버린다."""
    h, w = top.shape[:2]
    H, W = base.shape[:2]
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H)
    t = top[y0 - y : y1 - y, x0 - x : x1 - x]
    al = t[..., 3:] * k
    base[y0:y1, x0:x1] = base[y0:y1, x0:x1] * (1 - al) + t[..., :3] * al


def save(a, path, **kw):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
    if kw.pop("palette", False):
        im = im.quantize(256)
    im.save(path, **kw)
    print(path.relative_to(ROOT), im.size, path.stat().st_size // 1024, "KB")


if len(sys.argv) > 2:
    small, hole = cut_out(sys.argv[2])
    big = small if "--lettered" in sys.argv else engrave(small, hole)
else:
    big, small = coin(1200, True), coin(800, False)
WEBP = dict(quality=86, method=6)
save(shrink(big, (800, 800)), ASSETS / "opening/coin.webp", **WEBP)
save(shrink(small, (160, 160)), ASSETS / "opening/coin-small.webp", **WEBP)


# ── 번호 카드: 무녀가 든 카드처럼 밤하늘에 금테, 앞면은 달 위에 번호 ──
W, H = 452, 624  # 113 x 156의 네 배


def piece(x, y, w, h, scale, flip=False, turn=False):
    """그림에서 금빛 구름만 오려 낸다."""
    c = A[y : y + h, x : x + w]
    al = smooth(c[..., 0] - c[..., 2], -0.02, 0.16)
    c = np.dstack([c, al])
    if flip:
        c = c[:, ::-1]
    if turn:
        c = c[::-1, ::-1]
    return shrink(c, (round(w * scale), round(h * scale)))


def frame(rgb):
    """모서리가 안으로 접힌 두 줄 금테"""
    k = 3
    im = Image.new("L", (W * k, H * k))
    d = ImageDraw.Draw(im)
    for inset, notch, wide, v in [(15, 26, 5, 255), (26, 24, 2, 190)]:
        i, n, X, Y = inset * k, notch * k, (W - inset) * k, (H - inset) * k
        for a, b in [((i + n, i), (X - n, i)), ((i + n, Y), (X - n, Y)), ((i, i + n), (i, Y - n)), ((X, i + n), (X, Y - n))]:
            d.line([a, b], fill=v, width=wide * k)
        for cx, cy, s in [(i, i, 0), (X, i, 90), (X, Y, 180), (i, Y, 270)]:
            d.arc([cx - n, cy - n, cx + n, cy + n], s, s + 90, fill=v, width=wide * k)
    line = np.asarray(im.resize((W, H), Image.LANCZOS), np.float32) / 255
    glow = np.clip(blur(line, 7) * 1.5, 0, 1)[..., None]
    rgb += glow * np.array([0.42, 0.27, 0.1], np.float32)
    gold = ramp(np.clip(0.74 + foil(H, W, 21, 0.5) * 1.1, 0, 1), GOLD)
    return rgb * (1 - line[..., None]) + gold * line[..., None]


def sky(stops, seed):
    yy = np.linspace(0, 1, H)[:, None] * np.ones((1, W))
    n = noise(H, W, [(150, 0.5), (60, 0.35), (24, 0.2)], seed) - 0.5
    return ramp(np.clip(yy + n * 0.5, 0, 1), stops) * (1 + n[..., None] * 0.5)


def disc(cx, cy):
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    return np.hypot(x - cx, y - cy)


def stars(rgb, seed, count, clear):
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    for _ in range(count):
        px, py = rng.uniform(34, W - 34), rng.uniform(34, H - 34)
        if clear(px, py):
            continue
        s = rng.uniform(1, 2.4)
        rgb += (np.exp(-((x - px) ** 2 + (y - py) ** 2) / (2 * s * s)) * rng.uniform(0.35, 0.95))[..., None] * np.array([1, 0.86, 0.62], np.float32)


def moon(rgb, cx, cy, R):
    d = disc(cx, cy)
    halo = np.exp(-np.maximum(d - R, 0) / 46)[..., None] * 0.55
    rgb = rgb * (1 - halo) + np.array([0.98, 0.8, 0.62], np.float32) * halo
    n = noise(H, W, [(95, 0.6), (44, 0.4), (18, 0.2)], 31)
    # 얼룩은 가장자리로 갈수록 짙게 두어 번호가 놓이는 가운데를 비운다.
    maria = smooth(n, 0.5, 0.66) * (0.2 + 0.8 * smooth(d, R * 0.45, R))
    body = ramp(np.clip(d / R, 0, 1), [(0, "#fff3dc"), (0.7, "#fbe6c8"), (1, "#f1cfa6")])
    body = body * (1 - maria[..., None] * 0.36) + color("#b79a97")[0] * maria[..., None] * 0.36
    m = (1 - smooth(d, R - 1.5, R + 1.5))[..., None]
    return rgb * (1 - m) + body * m


CLOUD = (765, 335, 176, 180)
RIBBON = (0, 0, 158, 95)


def front(stops, seed):
    rgb = sky(stops, seed)
    cx, cy, R = W / 2, 268, 158
    stars(rgb, seed, 46, lambda px, py: np.hypot(px - cx, py - cy) < R + 12)
    rgb = moon(rgb, cx, cy, R)
    over(rgb, piece(*CLOUD, 1.15), W - 178, 352)
    over(rgb, piece(*RIBBON, 1.25), 0, 24, 0.95)
    over(rgb, piece(*CLOUD, 0.8, flip=True), 6, 430, 0.9)
    return frame(rgb) + grain(H, W)[..., None] * 1.1


def back(stops, seed, motif):
    rgb = sky(stops, seed)
    cx, cy = W / 2, 262
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    d = disc(cx, cy)
    stars(rgb, seed + 3, 60, lambda px, py: np.hypot(px - cx, py - cy) < 120)
    # 무녀의 카드에 그려진 해처럼 퍼지는 빛살
    ang = np.arctan2(y - cy, x - cx)
    ray = smooth(np.cos(ang * 24), 0.9, 1) * smooth(d, 118, 126) * (1 - smooth(d, 150 + 26 * (np.cos(ang * 12) > 0), 158 + 26 * (np.cos(ang * 12) > 0)))
    ring = np.exp(-(((d - 112) / 1.6) ** 2))
    line = np.clip(ray + ring, 0, 1)[..., None]
    rgb += np.exp(-((d / 120) ** 2))[..., None] * np.array([0.42, 0.27, 0.12], np.float32)
    gold = ramp(np.clip(0.72 + foil(H, W, 8, 0.5), 0, 1), GOLD)
    rgb = rgb * (1 - line) + gold * line
    if motif == "coin":
        c = shrink(big, (176, 176))
        over(rgb, c, round(cx - 88), round(cy - 88))
    else:
        pts = [(-74, 14), (-34, -34), (0, 6), (38, -22), (70, 40)]
        k = 3
        im = Image.new("L", (W * k, H * k))
        dr = ImageDraw.Draw(im)
        P = [((cx + a) * k, (cy + b) * k) for a, b in pts]
        dr.line(P, fill=225, width=2 * k)
        for (a, b), s in zip(P, (5, 7, 5, 8, 5)):
            dr.ellipse([a - s * k, b - s * k, a + s * k, b + s * k], fill=255)
        m = np.asarray(im.resize((W, H), Image.LANCZOS), np.float32) / 255
        rgb += np.clip(blur(m, 6) * 1.6, 0, 1)[..., None] * np.array([0.5, 0.36, 0.16], np.float32)
        rgb = rgb * (1 - m[..., None]) + color("#ffe9bd")[0] * m[..., None]
    over(rgb, piece(*CLOUD, 0.72), W - 122, 470, 0.9)
    over(rgb, piece(*RIBBON, 0.95), 0, 20, 0.9)
    return frame(rgb) + grain(H, W)[..., None] * 1.1


RED = [(0, "#3f1020"), (0.5, "#651a2c"), (1, "#7c2a3a")]
NAVY = [(0, "#1a2350"), (0.55, "#2b3468"), (1, "#4a3f6c")]
for name, a in [
    ("front-saju", front(RED, 4)), ("front-star", front(NAVY, 6)),
    ("back-saju", back(RED, 4, "coin")), ("back-star", back(NAVY, 6, "stars")), ("back-coin", back(NAVY, 6, "coin")),
]:
    save(a, ASSETS / f"cards/{name}.webp", quality=84, method=6)


# ── 앱 아이콘 ──
def icon(size, k, src, bg=None):
    c = shrink(src, (round(size * k),) * 2)
    at = (size - c.shape[0]) // 2
    if bg:
        rgb = np.ones((size, size, 3), np.float32) * color(bg)[0]
        d = np.hypot(*(np.mgrid[0:size, 0:size].astype(np.float32) - size / 2)) / size
        rgb += np.exp(-((d / 0.42) ** 2))[..., None] * np.array([0.3, 0.14, 0.08], np.float32)
        rgb += (noise(size, size, [(size / 5, 1), (size / 14, 0.5)], 2)[..., None] - 0.5) * 0.1 + grain(size, size)[..., None]
        over(rgb, c, at, at)
        return rgb
    out = np.zeros((size, size, 4), np.float32)
    x0 = max(at, 0)
    part = c[max(-at, 0) : max(-at, 0) + size, max(-at, 0) : max(-at, 0) + size]
    out[x0 : x0 + part.shape[0], x0 : x0 + part.shape[1]] = part
    return out


PNG = dict(optimize=True)
save(icon(1024, 0.76, big, "#5c0f1f"), ASSETS / "images/icon.png", palette=True, **PNG)
save(icon(48, 1.0, small), ASSETS / "images/favicon.png", **PNG)
save(icon(456, 1.0, big), ASSETS / "images/splash-icon.png", **PNG)
save(icon(512, 0.58, big), ASSETS / "images/android-icon-foreground.png", **PNG)
