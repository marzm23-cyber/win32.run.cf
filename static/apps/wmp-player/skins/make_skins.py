#!/usr/bin/env python3
"""Draws the two ORIGINAL skin options for the Music (WMP7) program.

Everything here is drawn from scratch with simple shapes and gradients (Pillow). No Microsoft or Apple
artwork is used, copied, traced or sampled. Run:  python3 make_skins.py
Output: skins/moonlight/*.png and skins/brass/*.png (same file names as the placeholder skin/ folder).
"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

S = 4            # supersampling factor (drawn big, shrunk for smooth edges)
K = 2            # art scale: files are drawn at 2x the CSS size so they stay sharp
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

TABS = [("now-playing", "Now Playing"), ("media-guide", "Media Guide"), ("cd-audio", "CD Audio"),
        ("media-library", "Media Library"), ("radio-tuner", "Radio Tuner"),
        ("portable-device", "Portable Device"), ("skin-chooser", "Skin Chooser")]

SKINS = {
    "moonlight": dict(
        top=(36, 52, 92), bot=(12, 18, 44), edge=(120, 160, 230), glow=(120, 230, 255),
        face=(24, 36, 74), face_hi=(70, 100, 170), text=(205, 235, 255), dim=(120, 150, 200),
        round_tabs=True),
    "brass": dict(
        top=(120, 84, 44), bot=(44, 28, 16), edge=(232, 190, 110), glow=(255, 190, 80),
        face=(74, 48, 26), face_hi=(176, 128, 66), text=(255, 232, 190), dim=(196, 150, 96),
        round_tabs=False),
}


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def vgrad(w, h, top, bot):
    im = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(im)
    for y in range(h):
        d.line([(0, y), (w, y)], fill=lerp(top, bot, y / max(1, h - 1)))
    return im


class Art:
    """A canvas in 'design units'. u(x) converts design units to supersampled pixels."""
    def __init__(self, w, h, scale=K, bg=None):
        self.w, self.h, self.k = w, h, scale * S
        self.im = Image.new("RGBA", (w * self.k // 1, h * self.k // 1), bg or (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im, "RGBA")

    def u(self, v):
        return v * self.k

    def paste_grad(self, top, bot, box=None):
        x0, y0, x1, y1 = box or (0, 0, self.w, self.h)
        g = vgrad(int(self.u(x1 - x0)), int(self.u(y1 - y0)), top, bot).convert("RGBA")
        self.im.paste(g, (int(self.u(x0)), int(self.u(y0))))

    def rrect(self, x0, y0, x1, y1, r, fill=None, outline=None, width=1):
        self.d.rounded_rectangle([self.u(x0), self.u(y0), self.u(x1), self.u(y1)], radius=self.u(r),
                                 fill=fill, outline=outline, width=int(self.u(width)))

    def ellipse(self, x0, y0, x1, y1, fill=None, outline=None, width=1):
        self.d.ellipse([self.u(x0), self.u(y0), self.u(x1), self.u(y1)], fill=fill, outline=outline,
                       width=int(self.u(width)))

    def poly(self, pts, fill):
        self.d.polygon([(self.u(x), self.u(y)) for x, y in pts], fill=fill)

    def line(self, pts, fill, width=1):
        self.d.line([(self.u(x), self.u(y)) for x, y in pts], fill=fill, width=int(self.u(width)))

    def text(self, x, y, s, size, fill, anchor="mm"):
        f = ImageFont.truetype(FONT, int(self.u(size)))
        self.d.text((self.u(x), self.u(y)), s, font=f, fill=fill, anchor=anchor)

    def save(self, path):
        out = self.im.resize((self.w * K, self.h * K), Image.LANCZOS)
        out.save(path)


def glow_blur(art, radius):
    """Soft halo: blur a copy of the canvas and put it under the sharp drawing."""
    halo = art.im.filter(ImageFilter.GaussianBlur(art.u(radius)))
    base = Image.new("RGBA", art.im.size, (0, 0, 0, 0))
    base.alpha_composite(halo)
    base.alpha_composite(art.im)
    art.im = base
    art.d = ImageDraw.Draw(art.im, "RGBA")


# ---------- tabs (CSS shows them stretched to ~114x55; drawn 88x39 design units at 2x) ----------
def tab(skin, c, label, state):
    a = Art(88, 39)
    lift = {"normal": 0.0, "hover": 0.25, "active": 0.55}[state]
    top = lerp(c["face"], c["face_hi"], lift + 0.2)
    bot = lerp(c["face"], c["bot"], 0.4 - lift * 0.4)
    if c["round_tabs"]:
        # glass pill, glowing rim when active
        a.rrect(3, 3, 85, 36, 14, fill=lerp(top, bot, .5) + (255,))
        a.paste_grad(top, bot, (4, 4, 84, 20))
        a.d.rounded_rectangle([0, 0, a.u(88), a.u(39)], radius=a.u(14), outline=None)
        a.rrect(3, 3, 85, 36, 14, outline=lerp(c["edge"], c["glow"], lift) + (255,), width=1.2)
        a.rrect(7, 5, 81, 17, 8, fill=(255, 255, 255, int(40 + 60 * lift)))
        if state == "active":
            glow_blur(a, 2.5)
    else:
        # engraved brass plate with corner rivets
        a.rrect(2, 2, 86, 37, 3, fill=lerp(top, bot, .5) + (255,))
        a.paste_grad(top, bot, (3, 3, 85, 36))
        a.rrect(2, 2, 86, 37, 3, outline=lerp(c["edge"], c["glow"], lift) + (255,), width=1.3)
        for rx, ry in [(7, 7), (81, 7), (7, 32), (81, 32)]:
            a.ellipse(rx - 1.6, ry - 1.6, rx + 1.6, ry + 1.6, fill=c["edge"] + (255,))
            a.ellipse(rx - 0.6, ry - 0.9, rx + 0.2, ry - 0.1, fill=(255, 255, 255, 160))
        if state == "active":
            glow_blur(a, 2)
    words = label.split()
    col = c["glow"] if state == "active" else c["text"] if state == "hover" else c["dim"]
    if len(words) == 2:
        a.text(44, 15.5, words[0], 8.2, col + (255,))
        a.text(44, 26, words[1], 8.2, col + (255,))
    else:
        a.text(44, 20.5, label, 8.2, col + (255,))
    return a


# ---------- controls plate: 455 x 64 design units (matches the hit areas in player.css) ----------
def controls(skin, c, state):
    hov = state == "hover"
    a = Art(455, 64)
    a.paste_grad(lerp(c["top"], c["face_hi"], .25), lerp(c["bot"], c["top"], .2))
    # seek groove
    a.rrect(103, 23.5, 421, 26.5, 1.5, fill=(0, 0, 0, 170))
    a.rrect(103, 23.5, 421, 24.5, 0.5, fill=(255, 255, 255, 35))
    # buttons
    def disc(cx, cy, r):
        a.ellipse(cx - r - 1.5, cy - r - 1.5, cx + r + 1.5, cy + r + 1.5, fill=(0, 0, 0, 120))
        a.ellipse(cx - r, cy - r, cx + r, cy + r, fill=lerp(c["face_hi"], c["face"], .6) + (255,),
                  outline=lerp(c["edge"], c["glow"], .6 if hov else 0) + (255,), width=1.4)
        a.ellipse(cx - r * .72, cy - r * .92, cx + r * .72, cy - r * .1, fill=(255, 255, 255, 55))
    glyph = c["glow"] if hov else c["text"]
    # play / pause
    disc(36.5, 27, 25)
    if state == "playing":
        a.rrect(28, 16, 34, 38, 1.5, fill=glyph + (255,))
        a.rrect(39, 16, 45, 38, 1.5, fill=glyph + (255,))
    else:
        a.poly([(30, 15), (30, 39), (50, 27)], glyph + (255,))
    # stop
    disc(82, 28, 14)
    a.rrect(76, 22, 88, 34, 1.5, fill=glyph + (255,))
    # small buttons: prev, rew, ffwd, next at y=43
    def tri(cx, cy, s, d):
        a.poly([(cx - d * s, cy - s), (cx - d * s, cy + s), (cx + d * s, cy)], glyph + (255,))
    for cx, kind in [(206, "prev"), (226.5, "rew"), (247.5, "ffwd"), (267.5, "next")]:
        disc(cx, 43, 9)
        if kind == "prev":
            a.rrect(cx - 4.5, 38.5, cx - 3, 47.5, .5, fill=glyph + (255,)); tri(cx + 1.5, 43, 4, -1)
        elif kind == "next":
            a.rrect(cx + 3, 38.5, cx + 4.5, 47.5, .5, fill=glyph + (255,)); tri(cx - 1.5, 43, 4, 1)
        elif kind == "rew":
            tri(cx + 2.5, 43, 3.6, -1); tri(cx - 2.5, 43, 3.6, -1)
        else:
            tri(cx - 2.5, 43, 3.6, 1); tri(cx + 2.5, 43, 3.6, 1)
    # mute: little speaker
    disc(114.5, 43, 9)
    a.poly([(110, 41), (113, 41), (117, 38), (117, 48), (113, 45), (110, 45)], glyph + (255,))
    a.line([(119, 40.5), (121, 43), (119, 45.5)], glyph + (255,), 1)
    # volume wedge (thumb is drawn by CSS)
    a.poly([(130, 47), (184, 47), (184, 38)], lerp(c["face"], c["bot"], .3) + (255,))
    a.poly([(130, 46), (183, 46), (183, 39.5)], lerp(c["dim"], c["edge"], .3) + (200,))
    if hov:
        glow_blur(a, 1.6)
    return a


CSS_COLORS = {
    "moonlight": dict(vis="radial-gradient(circle at 50% 40%,#2a4a9a 0%,#0a1230 45%,#02040c 80%)", ink="#7fe9ff",
                      head="linear-gradient(to right,#0b1a44,#2f6fcf)", sel="#1f3f8f",
                      body="linear-gradient(to bottom,#2c3a66 0%,#0c1230 100%)", rim="#5b79c9"),
    "brass": dict(vis="radial-gradient(circle at 50% 40%,#7a4a14 0%,#2a1606 50%,#0a0502 85%)", ink="#ffb347",
                  head="linear-gradient(to right,#3a2208,#b8782a)", sel="#7a4a14",
                  body="linear-gradient(to bottom,#6b4a2a 0%,#241408 100%)", rim="#b8893f"),
}


def write_css(name):
    k = CSS_COLORS[name]
    r = ["/* ORIGINAL skin '%s': overrides player.css. Made by make_skins.py. */" % name]
    for key, _ in TABS:
        r.append(".tab[data-k=%s]{background-image:url(tab-%s.png)}.tab[data-k=%s]:hover{background-image:url(tab-%s-hover.png)}"
                 ".tab[data-k=%s][aria-selected=true]{background-image:url(tab-%s-active.png)}" % ((key,) * 6))
    r.append("#deck{background-image:url(transport-tile.png)}")
    r.append("#body{background:%s;box-shadow:inset 1px 1px 4px rgba(255,255,255,.25),inset -2px -2px 5px rgba(0,0,0,.7)}" % k["body"])
    r.append("#vis{background:%s}" % k["vis"])
    r.append("#center,#pl{border-color:%s}" % k["rim"])
    r.append(".plhead{background:%s}" % k["head"])
    r.append("#well th,#well td,#plist,#status,#clock,#statusbar{color:%s}" % k["ink"])
    r.append("#well tr.sel td,#plist li.cur{background:%s;color:#fff}" % k["sel"])
    open(os.path.join(HERE, name, "skin.css"), "w").write("\n".join(r) + "\n")


def make_skin(name, c):
    out = os.path.join(HERE, name)
    os.makedirs(out, exist_ok=True)
    for key, label in TABS:
        for state in ("normal", "hover", "active"):
            suffix = "" if state == "normal" else "-" + state
            tab(name, c, label, state).save(f"{out}/tab-{key}{suffix}.png")
    for state in ("paused", "playing", "hover"):
        controls(name, c, state).save(f"{out}/controls-{state}.png")

    # swoosh: a thin glowing arc over the top, transparent (418x27, natural size)
    a = Art(418, 27, scale=1)
    pts = []
    for i in range(0, 419, 6):
        t = i / 418
        pts.append((i, 22 - 8 * (1 - (2 * t - 1) ** 2) + 2 * t))
    a.line(pts, c["glow"] + (120,), 1.2)
    a.line([(x, y + 3) for x, y in pts], c["edge"] + (60,), 0.8)
    glow_blur(a, 2)
    a.save(f"{out}/swoosh.png")

    # corner plate (stretched to fill), vertical strip (stretched), tile (repeats sideways)
    ca = Art(100, 87)
    ca.paste_grad(lerp(c["top"], c["face_hi"], .25), lerp(c["bot"], c["top"], .2))
    ca.rrect(-30, -40, 80, 70, 24, outline=c["edge"] + (140,), width=1.5)
    ca.save(f"{out}/corner.png")
    la = Art(100, 26)
    la.paste_grad(c["top"], c["bot"])
    la.line([(96, 0), (96, 26)], c["edge"] + (120,), 1.2)
    la.save(f"{out}/left-ext.png")
    tl = Art(3, 87)
    tl.paste_grad(lerp(c["top"], c["face_hi"], .25), lerp(c["bot"], c["top"], .2))
    tl.save(f"{out}/transport-tile.png")

    # 16px logo: a small crescent moon (moonlight) or a brass gear dot (brass)
    lg = Art(16, 16)
    if c["round_tabs"]:
        lg.ellipse(2, 2, 14, 14, fill=c["glow"] + (255,))
        cut = Image.new("L", lg.im.size, 255)
        ImageDraw.Draw(cut).ellipse([lg.u(5), lg.u(0.5), lg.u(17), lg.u(12.5)], fill=0)
        lg.im.putalpha(Image.composite(lg.im.getchannel("A"), Image.new("L", lg.im.size, 0), cut))
    else:
        lg.ellipse(2, 2, 14, 14, fill=c["edge"] + (255,))
        lg.ellipse(5, 5, 11, 11, fill=c["bot"] + (255,))
    lg.save(f"{out}/logo16.png")
    write_css(name)


for n, c in SKINS.items():
    make_skin(n, c)
print("done")
