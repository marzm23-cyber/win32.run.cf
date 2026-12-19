"""Regenerates the PNG art for the player. Original drawings only (no Apple artwork).
Run:  python3 make_assets.py   (needs Pillow and numpy)"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
S = 4  # supersample

def metal(path, w=512, h=256):
    rng = np.random.default_rng(7)
    n = rng.normal(0, 1, (h, w))
    k = 140
    f = np.fft.rfft(n, axis=1)
    kern = np.zeros(w); kern[:k] = 1.0 / k
    streak = np.fft.irfft(f * np.fft.rfft(kern), n=w, axis=1)   # horizontal streaks, tiles in x
    streak = streak / streak.std() * 1.6
    fine = rng.normal(0, 0.9, (h, w))
    g = 186 + streak + fine
    g = np.clip(g, 0, 255).astype(np.uint8)
    Image.fromarray(g, "L").convert("RGB").save(path)

def vgrad(size, top, bot):
    w, h = size
    a = np.linspace(0, 1, h)[:, None, None]
    t = np.array(top, float)[None, None, :]; b = np.array(bot, float)[None, None, :]
    arr = (t + (b - t) * a) * np.ones((h, w, 1))
    return Image.fromarray(arr.astype(np.uint8), "RGB")

def round_button(d, glyph, path, pressed=False):
    px = d * 2  # output at 2x
    W = px * S
    img = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    pad = 2 * S
    # drop shadow + white lip
    sh = Image.new("RGBA", (W, W), (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
    sd.ellipse([pad, pad + 3 * S, W - pad, W - pad + 3 * S], fill=(0, 0, 0, 90))
    sh = sh.filter(ImageFilter.GaussianBlur(2 * S)); img.alpha_composite(sh)
    ld = ImageDraw.Draw(img)
    ld.ellipse([pad, pad + 2 * S, W - pad, W - pad + 2 * S], fill=(255, 255, 255, 200))
    box = [pad, pad, W - pad, W - pad]
    top, bot = ((205, 205, 205), (240, 240, 240)) if pressed else ((255, 255, 255), (214, 214, 214))
    body = vgrad((W, W), top, bot).convert("RGBA")
    mask = Image.new("L", (W, W), 0); ImageDraw.Draw(mask).ellipse(box, fill=255)
    img.paste(body, (0, 0), mask)
    dd = ImageDraw.Draw(img)
    dd.ellipse(box, outline=(104, 104, 104, 255), width=int(1.1 * S))
    inner = [pad + 3 * S, pad + 2 * S, W - pad - 3 * S, W // 2]
    gl = Image.new("RGBA", (W, W), (0, 0, 0, 0)); ImageDraw.Draw(gl).ellipse(inner, fill=(255, 255, 255, 150))
    img.alpha_composite(gl)
    glyph(ImageDraw.Draw(img), W)
    img.resize((px, px), Image.LANCZOS).save(path)

def tri_right(dr, cx, cy, s, fill): dr.polygon([(cx - s * .55, cy - s * .7), (cx - s * .55, cy + s * .7), (cx + s * .85, cy)], fill=fill)
def tri_left(dr, cx, cy, s, fill): dr.polygon([(cx + s * .55, cy - s * .7), (cx + s * .55, cy + s * .7), (cx - s * .85, cy)], fill=fill)
def emboss(fn):
    def g(dr, W):
        fn(dr, W, 1, (255, 255, 255, 230), S * 0.9)
        fn(dr, W, 0, (112, 112, 112, 255), 0)
    return g
def g_play(dr, W, _=0, __=None, ___=0): pass
def glyph_play(dr, W):
    c = W / 2
    for off, col in ((S * .9, (255, 255, 255, 230)), (0, (58, 58, 58, 255))):
        tri_right(dr, c + W * .02, c + off, W * .22, col)
def glyph_pause(dr, W):
    c = W / 2
    for off, col in ((S * .9, (255, 255, 255, 230)), (0, (58, 58, 58, 255))):
        for dx in (-.11, .04):
            dr.rectangle([c + W * dx, c - W * .2 + off, c + W * (dx + .08), c + W * .2 + off], fill=col)
def glyph_prev(dr, W):
    c = W / 2
    for off, col in ((S * .8, (255, 255, 255, 230)), (0, (58, 58, 58, 255))):
        tri_left(dr, c - W * .08, c + off, W * .17, col); tri_left(dr, c + W * .12, c + off, W * .17, col)
def glyph_next(dr, W):
    c = W / 2
    for off, col in ((S * .8, (255, 255, 255, 230)), (0, (58, 58, 58, 255))):
        tri_right(dr, c - W * .12, c + off, W * .17, col); tri_right(dr, c + W * .08, c + off, W * .17, col)
def glyph_eye(dr, W):
    c = W / 2
    for off, col in ((S * .8, (255, 255, 255, 230)), (0, (96, 124, 190, 255))):
        dr.ellipse([c - W * .26, c - W * .14 + off, c + W * .26, c + W * .14 + off], outline=col, width=int(S * 1.6))
        dr.ellipse([c - W * .07, c - W * .07 + off, c + W * .07, c + W * .07 + off], fill=col)

round_button(28, glyph_prev, "btn-prev.png"); round_button(28, glyph_prev, "btn-prev-down.png", True)
round_button(28, glyph_next, "btn-next.png"); round_button(28, glyph_next, "btn-next-down.png", True)
round_button(36, glyph_play, "btn-play.png"); round_button(36, glyph_play, "btn-play-down.png", True)
round_button(36, glyph_pause, "btn-pause.png"); round_button(36, glyph_pause, "btn-pause-down.png", True)
round_button(36, glyph_eye, "btn-browse.png"); round_button(36, glyph_eye, "btn-browse-down.png", True)
metal("metal.png")

def src_icon(name, draw):
    W = 32 * S
    img = Image.new("RGBA", (W, W), (0, 0, 0, 0)); d = ImageDraw.Draw(img); draw(d, W, img)
    img.resize((32, 32), Image.LANCZOS).save(name)
def note(d, cx, cy, s, col):
    d.ellipse([cx - s * .5, cy + s * .2, cx + s * .15, cy + s * .6], fill=col)
    d.rectangle([cx + s * .02, cy - s * .6, cx + s * .15, cy + s * .4], fill=col)
    d.polygon([(cx + s * .15, cy - s * .6), (cx + s * .6, cy - s * .35), (cx + s * .6, cy - s * .15), (cx + s * .15, cy - s * .38)], fill=col)
def i_library(d, W, img):
    g = vgrad((W, W), (246, 214, 98), (204, 160, 36)).convert("RGBA"); m = Image.new("L", (W, W), 0)
    ImageDraw.Draw(m).rounded_rectangle([3 * S, 3 * S, W - 3 * S, W - 3 * S], radius=4 * S, fill=255); img.paste(g, (0, 0), m)
    d.rounded_rectangle([3 * S, 3 * S, W - 3 * S, W - 3 * S], radius=4 * S, outline=(140, 104, 14), width=S)
    note(d, W * .48, W * .52, W * .42, (30, 24, 10))
def i_party(d, W, img):
    g = vgrad((W, W), (214, 220, 214), (140, 150, 142)).convert("RGBA"); m = Image.new("L", (W, W), 0)
    ImageDraw.Draw(m).ellipse([3 * S, 3 * S, W - 3 * S, W - 3 * S], fill=255); img.paste(g, (0, 0), m)
    d.ellipse([3 * S, 3 * S, W - 3 * S, W - 3 * S], outline=(88, 96, 90), width=S)
    for y, a in ((.40, 1), (.62, -1)):
        yy = W * y; x0, x1 = (W * .24, W * .72) if a > 0 else (W * .72, W * .24)
        d.line([(x0, yy), (x1, yy)], fill=(50, 56, 52), width=int(2.2 * S))
        d.polygon([(x1 + a * 5 * S, yy), (x1 - a * 1 * S, yy - 5 * S), (x1 - a * 1 * S, yy + 5 * S)], fill=(50, 56, 52))
def i_smart(d, W, img):
    import math
    cx = cy = W / 2; pts = []
    for k in range(16):
        r = W * (.44 if k % 2 == 0 else .33); a = math.pi * 2 * k / 16
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    d.polygon(pts, fill=(112, 112, 206), outline=(62, 62, 150))
    d.ellipse([cx - W * .13, cy - W * .13, cx + W * .13, cy + W * .13], fill=(235, 235, 250), outline=(62, 62, 150))
def i_plist(d, W, img):
    d.rounded_rectangle([6 * S, 3 * S, W - 6 * S, W - 3 * S], radius=2 * S, fill=(252, 252, 252), outline=(120, 128, 140), width=S)
    note(d, W * .5, W * .55, W * .36, (52, 88, 176))
src_icon("i-library.png", i_library); src_icon("i-party.png", i_party); src_icon("i-smart.png", i_smart); src_icon("i-playlist.png", i_plist)
print("ok")
