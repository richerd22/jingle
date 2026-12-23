"""OG image + touch icon for The Jingle: our own tape cart on a three-color sweep. No station's logo or call letters are copied."""
import os, sys, math
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("JINGLE_OUT", "/home/claude/jingle")
S = 2
T = lambda n, s: ImageFont.truetype(f"{H}/ttf/{n}.ttf", s * S)
BF = "bagel-fat-one-latin-400-normal"
NV, OR, YE, PK, CR, SK = (28, 35, 96), (255, 106, 26), (255, 210, 63), (239, 93, 168), (255, 246, 216), (220, 236, 245)
R = lambda *v: [q * S for q in v]
im = Image.new("RGB", (1200 * S, 630 * S), SK); d = ImageDraw.Draw(im)
for r, c in ((640, OR), (580, YE), (520, PK), (460, SK)): d.ellipse(R(1235 - r, 720 - r, 1235 + r, 720 + r), fill=c)
def cart(d, x, y, w, h, body, S=S):
    B = lambda a, b, c, e: [(x + a) * S, (y + b) * S, (x + c) * S, (y + e) * S]
    d.rounded_rectangle(B(0, 0, w, h), 20 * S, fill=body); d.rounded_rectangle(B(26, 24, w - 26, h * .46), 8 * S, fill=CR)
    d.rounded_rectangle(B(w * .16, h * .54, w * .84, h * .88), h * .17 * S, fill=(13, 16, 48))
    for cx in (.31, .69):
        q = h * .135
        d.ellipse(B(w * cx - q, h * .71 - q, w * cx + q, h * .71 + q), fill=(107, 74, 47))
        for k in range(6):
            t = k * math.pi / 3; d.line([(x + w * cx) * S, (y + h * .71) * S, (x + w * cx + math.cos(t) * q * .86) * S, (y + h * .71 + math.sin(t) * q * .86) * S], fill=CR, width=5 * S)
        d.ellipse(B(w * cx - q * .3, h * .71 - q * .3, w * cx + q * .3, h * .71 + q * .3), fill=CR)
cart(d, 700, 236, 420, 300, NV)
f = T(BF, 74); tw = d.textlength("W???", font=f) / S
d.text(R(700 + (420 - tw) / 2, 262), "W???", font=f, fill=(196, 47, 0))
n_src = sys.argv[1] if len(sys.argv) > 1 else ""
mono = T("ibm-plex-mono-latin-600-normal", 22)
d.text(R(60, 92), "COLD.FYI DEEP DIVE NO. 32", font=mono, fill=NV)
d.text(R(54, 128), "The", font=T(BF, 150), fill=NV); d.text(R(52, 268), "Jingle", font=T(BF, 186), fill=(196, 63, 0))
d.text(R(60, 548), "JINGLE.COLD.FYI" + (f"  -  {n_src} SOURCES" if n_src else ""), font=mono, fill=NV)
im.resize((1200, 630), Image.LANCZOS).save(f"{OUT}/og.png")
ic = Image.new("RGB", (720, 720), NV); q = ImageDraw.Draw(ic); cart(q, 80, 140, 560, 440, OR, 1)
ic.resize((180, 180), Image.LANCZOS).save(f"{OUT}/apple-touch-icon.png")
print("og ok")
