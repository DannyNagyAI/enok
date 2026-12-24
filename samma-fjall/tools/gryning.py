"""Målar soluppgången på startsidan ur fotona från gryning.cjs. Sista bilden är exakt örnens första, utan örn.
Lagren: 0 natt, 1 gryning (topparna glöder), 2 morgon (ljuset har runnit halvvägs ner), 3 dag. Stjärnorna ligger för sig.
Kör: python3 tools/gryning.py <mapp från gryning.cjs>"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
inn, ut = Path(sys.argv[1]), Path(__file__).parent.parent/'public'
def f(*v): return np.array(v, float)/255
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def sudd(a, r): return np.asarray(Image.fromarray((np.clip(a, 0, 1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), float)/255
def tona(y, stopp):                                       # lodrät färgskala: [(läge, färg), …]
    x = [s for s, _ in stopp]; return np.stack([np.interp(y, x, [c[k] for _, c in stopp]) for k in range(3)], -1)
def spara(a, namn, q=72):
    rng = np.random.default_rng(3); a = np.clip(a + (rng.random(a.shape[:2])[..., None]-.5)/200, 0, 1); Image.fromarray((a*255+.5).astype('uint8')).save(ut/namn, quality=q, method=6); print(namn, (ut/namn).stat().st_size//1024, 'kB')
for k in ('hog', 'bred'):
    j = json.load(open(inn/f'gry-{k}.json')); w, h = j['w'], j['h']; sx, sy = j['sol'][0]*w, j['sol'][1]*h
    bild = Image.open(inn/f'gry-{k}.png').convert('RGB').resize((w, h), Image.LANCZOS); I = np.asarray(bild, float)/255
    H = np.fromfile(inn/f'gry-{k}-h.bin', '<i2').reshape(h, w).astype(float); D = np.fromfile(inn/f'gry-{k}-d.bin', '<u2').reshape(h, w).astype(float)
    mark = sudd((H >= 0)*1., .8); himmel = 1-mark; H = np.where(H < 0, 0, H); yy, xx = np.mgrid[0:h, 0:w].astype(float)
    kam = np.where((H > 0).any(0), (H > 0).argmax(0), h).astype(float); horisont = np.percentile(kam, 85); y = yy/horisont      # 0 överst, 1 vid horisonten
    sol = np.hypot((xx-sx)/h, (yy-sy)/h); mot = np.exp(-(np.abs(xx-sx)/h/.75)**2)                                             # närhet till solen
    L = (I*[.3, .59, .11]).sum(-1); moln = np.clip(L-sudd(L, 60), -.2, .3)*(1-np.exp(-(sol/.12)**2)); lum = L[..., None]
    dis = (1-np.exp(-D/9000))[..., None]*mark[..., None]; solrest = np.exp(-(sol/.05)**4)[..., None]; dag = I
    # natt
    Hn = tona(y, [(0, f(9, 20, 52)), (.55, f(22, 42, 92)), (1, f(52, 76, 132))]) + moln[..., None]*f(60, 74, 120)*.9 + (mot*ss(.5, 1.1, y))[..., None]*f(52, 34, 40)*.8
    Gn = lum**1.25*f(62, 84, 140)*.95*(1-dis) + f(36, 56, 104)*dis; natt = Hn*himmel[..., None]+Gn*mark[..., None]
    # gryning: himlen brinner vid horisonten, topparna får det första ljuset
    glod = np.exp(-(sol/.34)**1.5)[..., None]
    Hg = tona(y, [(0, f(48, 66, 128)), (.45, f(118, 108, 158)), (.8, f(214, 146, 150)), (1, f(250, 188, 146))]) + moln[..., None]*f(255, 150, 140)*1.1 + glod*f(110, 66, 24)*.8
    topp = ss(1230, 1480, H)[..., None]*mark[..., None]; Gg0 = lum**1.1*f(120, 112, 160)*.9*(1-dis) + f(176, 132, 152)*dis; Gg = Gg0*(1-topp) + np.clip(dag*f(300, 196, 172), 0, 1)*topp; gry = Hg*himmel[..., None]+Gg*mark[..., None]
    # morgon: ljuset har runnit ner över fjällsidan, dalen väntar
    halv = ss(1085, 1290, H)[..., None]*mark[..., None]; Hm = np.clip(dag*(1-solrest) + solrest*f(255, 226, 182), 0, 1)*.62 + Hg*.38; Gm = (dag*.52*f(232, 214, 262) + dis*f(70, 44, 44)*.6)*(1-halv) + np.clip(dag*f(282, 238, 208), 0, 1)*halv; morgon = Hm*himmel[..., None]+Gm*mark[..., None]
    for i, (a, q) in enumerate([(natt, 70), (gry, 70), (morgon, 70)]): spara(a, f'gry-{k}-{i}.webp', q)
    bild.save(ut/f'start-{k}.webp', quality=74, method=6)
    # stjärnor, tätast högt upp
    rng = np.random.default_rng(12); A = np.zeros((h, w)); n = 230 if k == 'bred' else 150
    for _ in range(n):
        X, Y = rng.random()*w, rng.random()**1.5*horisont*.86; X0, Y0 = int(X), int(Y)
        if himmel[min(h-1, Y0+4), X0] < .99: continue
        r, a = .7+rng.random()**4*1.5, .35+rng.random()*.65; y0, y1, x0, x1 = max(0, Y0-8), Y0+9, max(0, X0-8), X0+9; A[y0:y1, x0:x1] = np.maximum(A[y0:y1, x0:x1], a*np.exp(-((xx[y0:y1, x0:x1]-X)**2+(yy[y0:y1, x0:x1]-Y)**2)/(r*r)))
    s = np.dstack([np.full((h, w, 3), 255.), A*255]).astype('uint8'); Image.fromarray(s, 'RGBA').save(ut/f'gry-{k}-s.webp', quality=60, alpha_quality=70, method=6); print('stjärnor', (ut/f'gry-{k}-s.webp').stat().st_size//1024, 'kB')
