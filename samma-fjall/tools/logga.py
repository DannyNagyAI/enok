"""Ritar Wilda-loggan till src/logga.svg: bokstäverna ur Nunito (SIL OFL) med uppmätta avstånd, och en kotte som prick över i:et.
Kör: python3 tools/logga.py"""
from pathlib import Path
import math
import numpy as np
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from PIL import Image, ImageDraw
rot = Path(__file__).parent.parent
f = instantiateVariableFont(TTFont(rot/'public/nunito-var.woff2'), {'wght': 900}); gs, cm, E = f.getGlyphSet(), f.getBestCmap(), f['head'].unitsPerEm
def kontur(namn, n=14):                                      # konturen som punkter, för att mäta
    p = DecomposingRecordingPen(gs); gs[namn].draw(p); ut, nu, c = [], None, []
    for op, a in p.value:
        if op == 'moveTo': c = [a[0]]; nu = a[0]
        elif op == 'lineTo': c.append(a[0]); nu = a[0]
        elif op == 'qCurveTo':
            q = list(a); pts = []
            for i in range(len(q)-1): e = q[i+1] if i == len(q)-2 else ((q[i][0]+q[i+1][0])/2, (q[i][1]+q[i+1][1])/2); pts.append((q[i], e))
            for k, e in pts:
                for t in np.linspace(0, 1, n)[1:]: c.append(((1-t)**2*nu[0]+2*t*(1-t)*k[0]+t*t*e[0], (1-t)**2*nu[1]+2*t*(1-t)*k[1]+t*t*e[1]))
                nu = e
        elif op == 'closePath': ut.append(c)
    return ut
prickfri = cm.get(0x131) or cm[ord('i')]; ord_ = [cm[ord('W')], prickfri, cm[ord('l')], cm[ord('d')], cm[ord('a')]]
def rader(namn):                                             # vänster och höger kant för varje höjd
    im = Image.new('1', (1400, 1200)); d = ImageDraw.Draw(im)
    for c in kontur(namn): d.polygon([(x+200, 1000-y) for x, y in c], fill=1)
    a = np.asarray(im); i = a.any(1); return np.where(i, a.argmax(1)-200, 9999), np.where(i, 1399-a[:, ::-1].argmax(1)-200, -9999)
# luften mellan två bokstäver: medelavståndet i x-höjden, men aldrig närmare än MIN
X = f['OS/2'].sxHeight; band = slice(1000-X, 1000); LUFT, MIN, TAK = 112, 74, 190
K = [rader(n) for n in ord_]; x, pos = 0, [0]
for nr, ((_, h), (v, _)) in enumerate(zip(K, K[1:])):
    g = (v - h)[band]; ok = g < 9000; g = g[ok]; s = 0
    for _ in range(40): s += LUFT - np.minimum(g + s, TAK).mean()
    s = max(s, MIN - g.min()) + (34 if nr == 0 else 0);  # kotten behöver plats bredvid W
    x += s; pos.append(x)
print('lägen', [round(p) for p in pos], 'x-höjd', X)
CAP = f['OS/2'].sCapHeight; L0 = K[0][0].min(); bredd = pos[-1] + K[-1][1].max() - L0
P = SVGPathPen(gs, ntos=lambda v: str(round(v)))
for n, p in zip(ord_, pos): gs[n].draw(TransformPen(P, (1, 0, 0, -1, p - L0, 0)))
# kotten: en rad fjäll över nästa, som en riktig grankotte, i samma guld och mörkbrunt som i den tecknade loggan
v, h = K[1]; mx = pos[1] - L0 + (v[1000-X//2] + h[1000-X//2])/2; y0 = -X - 40
def fj(cx, cy, r, f): return f'<path d="M{cx-r:.0f} {cy-r*.5:.0f}Q{cx-r*1.02:.0f} {cy+r*.45:.0f} {cx:.0f} {cy+r*1.02:.0f}Q{cx+r*1.02:.0f} {cy+r*.45:.0f} {cx+r:.0f} {cy-r*.5:.0f}Q{cx:.0f} {cy-r*1.2:.0f} {cx-r:.0f} {cy-r*.5:.0f}z" fill="{f}"/>'
rad, s, H = [(46, 1, 27), (82, 2, 30), (124, 3, 33), (170, 2, 37), (212, 3, 33), (252, 2, 32), (284, 1, 30)], '', 330   # höjd, antal, storlek: nerifrån och upp
for i, (y, n, r) in enumerate(rad):
    for k in range(n): s += fj((k-(n-1)/2)*r*1.72, -y, r, '#e6b264' if (i+k) % 2 else '#cd9142')
kotte = f'<g transform="translate({mx:.0f} {y0}) rotate(8)" stroke="#4a3319" stroke-linejoin="round" stroke-linecap="round"><path d="M0 -300C-4 -330 6 -352 34 -360" fill="none" stroke-width="26"/><path d="M0 -60L-52 -130V-210L0 -270 52 -210V-130z" fill="#4a3319"/><g stroke-width="13">{s}</g></g>'
topp = X + 40 + H + 60
svg = f'<svg class="logga" viewBox="0 {-topp:.0f} {bredd:.0f} {topp+14:.0f}" aria-hidden="true"><path fill="#fff" d="{P.getCommands()}"/>{kotte}</svg>'
(rot/'src/logga.svg').write_text(svg); print(len(svg), 'tecken,', round(bredd), 'x', round(topp+14), 'versal', CAP)
