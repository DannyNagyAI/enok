"""Målar kartan över Sverige till public/karta.webp, av öppna höjddata och Natural Earth.
Kör: python3 tools/baka_karta.py <mapp för nedladdade filer>. Källor och licenser: se data/KALLOR.md"""
import sys, json, math, urllib.request
from io import BytesIO
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as edt, map_coordinates
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import transform_geom, transform as wt
T = Path(sys.argv[1]); UT = Path(__file__).parent.parent / 'public'
X0, Y1, W, H, R = -190e3, 7830e3, 1500, 1960, 1000.            # UTM 33N, meter per bildpunkt
NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'

def fil(namn, url):
    p = T / namn
    if not p.exists(): p.write_bytes(urllib.request.urlopen(url).read())
    return p
Z, tx, ty = 7, range(62, 80), range(25, 46)
def ruta(k): return k, np.asarray(Image.open(BytesIO(fil(f'z{Z}_{k[0]}_{k[1]}.png', f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{k[0]}/{k[1]}.png').read_bytes())).convert('RGB')).astype('f4')
M = np.zeros((256*len(ty), 256*len(tx)), 'f4')
with ThreadPoolExecutor(12) as ex:
    for (a, b), t in ex.map(ruta, [(a, b) for a in tx for b in ty]):
        M[(b-ty[0])*256:(b-ty[0]+1)*256, (a-tx[0])*256:(a-tx[0]+1)*256] = t[..., 0]*256 + t[..., 1] + t[..., 2]/256 - 32768
xs, ys = np.meshgrid(X0 + (np.arange(W)+.5)*R, Y1 - (np.arange(H)+.5)*R)
lon, lat = (np.array(a).reshape(H, W) for a in wt('EPSG:32633', 'EPSG:4326', xs.ravel(), ys.ravel()))
px = ((lon+180)/360*2**Z - tx[0])*256 - .5; py = ((1 - np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*2**Z - ty[0])*256 - .5
h = map_coordinates(G(M, .8), [py, px], order=1, mode='nearest')

tr = from_origin(X0, Y1, R/2, R/2)                              # dubbel upplösning ger mjuka kanter
def mask(former): return np.asarray(Image.fromarray(rasterize([(transform_geom('EPSG:4326', 'EPSG:32633', g), 255) for g in former], (H*2, W*2), transform=tr, dtype='u1')).resize((W, H), Image.BOX)).astype('f4')/255
L = json.load(open(fil('ne_10m_admin_0_countries.json', NE+'ne_10m_admin_0_countries.geojson')))['features']
nara = {'SWE', 'NOR', 'FIN', 'DNK', 'RUS', 'EST', 'LVA', 'LTU', 'POL', 'DEU', 'BLR', 'ALD'}
def klipp(g):                                                   # bara det som ligger i närheten
    P = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    P = [p for p in P if any(-5 < x < 60 and 48 < y < 75 for x, y in p[0])]
    return {'type': 'MultiPolygon', 'coordinates': P} if P else None
def land(koder): return [k for f in L if f['properties']['ADM0_A3'] in koder and (k := klipp(f['geometry']))]
sve, allt = mask(land({'SWE'})), mask(land(nara))
S = [k for f in json.load(open(fil('ne_10m_lakes.json', NE+'ne_10m_lakes.geojson')))['features'] if (k := klipp(f['geometry']))]
sjo = mask(S); allt = np.maximum(allt, sve); ln = allt*(1-sjo); h = np.where(ln > .3, np.maximum(h, 0), 0)

rng = np.random.default_rng(7)
def brus(s): a = G(rng.standard_normal((H, W)).astype('f4'), s, mode='wrap'); return a/a.std()
b1, b2, b3 = brus(1.1), brus(5), brus(26)
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def mx(a, b, t): return a + (b-a)*np.asarray(t)[..., None]
C = lambda s: np.array([int(s[i:i+2], 16)/255 for i in (0, 2, 4)], 'f4')

# färgen: gyllene slätt i söder, skog, kalfjäll i rost och lila, snö högst upp
trad = np.interp(lat, [59, 62, 64, 66, 68.5], [1000, 880, 760, 640, 520])   # ungefärlig trädgräns
backe = np.hypot(*np.gradient(G(h, 1.5)))
slatt = ss(15, 3, G(backe, 5))*ss(130, 40, h)*ss(61, 58, lat + b3*.25)
skog = mx(C('6d763a'), C('46613f'), ss(56.5, 65, lat + b3*.6)); skog = mx(skog, C('93893f'), .40*ss(.2, 1.5, b2)); skog = mx(skog, C('a8692c'), .30*ss(.7, 1.9, b1*.5+b2*.7+b3*.5))
f = mx(skog, mx(C('d9a944'), C('b9a24a'), ss(-.8, 1, b2)), slatt*.88)
kal = mx(C('b9633a'), C('8a5a6a'), ss(0, 420, h - trad + b2*70)); f = mx(f, kal, ss(-130, 60, h - trad + b2*45 + b1*25))
f = mx(f, C('fff3e2'), ss(330, 560, h - trad + b2*60 + b1*45))
# ljuset: låg kvällssol från nordväst, som i spelet
gy, gx = np.gradient(G(h, .9)*.013); n = np.sqrt(gx*gx+gy*gy+1); az, el = math.radians(303), math.radians(40)
ljus = (-gx*math.sin(az)*math.cos(el) + gy*math.cos(az)*math.cos(el) + math.sin(el))/n
u = ljus/math.sin(el); f = f*np.where(u[..., None] > 1, 1 + (u[..., None]-1)*np.array([.75, .58, .36]), 1 + (np.maximum(u, 0)[..., None]-1)*np.array([.80, .72, .50])); f *= (1 + b1*.035)[..., None]
# sjöarna och havet
vatten = mx(C('3f6f96'), C('8fb3c4'), ss(-1.0, 2.4, b3 + (xs/9e5)[::1]*-.8))
fs = mx(f, vatten, sjo)
ut = edt(ln < .5); inne = edt(sve > .5)
hav = mx(C('16364f'), C('2b4a6b'), ss(1500, 100, np.arange(H)[:, None]*.75 + np.arange(W)[None]*.55 + b3*40)); hav = mx(hav, C('4f86a3'), .62*np.exp(-ut/6)); hav = mx(hav, C('2f6684'), .55*np.exp(-ut/38)); hav *= (1 + .03*np.sin(ut*.42 + b2*.4)*np.exp(-ut/50) + b2*.008)[..., None]
# grannländerna ligger i dis
gr = mx(f*.62, C('33506a'), .70); gr = mx(gr, C('1d405a'), sjo*.85)
bild = mx(hav, gr, allt)
sk = G(np.roll(sve, (9, 7), (0, 1)), 9); bild = bild*(1 - .62*sk*(1-sve))[..., None]        # Sverige lyfter lite
def lyft(f, a, hh, k=.0125):                                    # bergen reser sig: varje rad flyttas upp efter höjden
    o, oa = np.zeros_like(f), np.zeros_like(a); rad, kol = np.arange(H), np.arange(W)
    for y in rad:
        t = y - hh[y]*k; t0 = np.floor(t).astype(int); m = a[y] > 0
        for d in range(int(np.max(hh[y])*k) + 2):
            r = t0 + d; ok = m & (r <= y) & (r >= 0); o[r[ok], kol[ok]] = f[y][ok]; oa[r[ok], kol[ok]] = np.maximum(oa[r[ok], kol[ok]], a[y][ok])
    return o, oa
fl, sl = lyft(fs, sve, h); kant = np.clip(1 - edt(sl > .5)/3.2, 0, 1)*(sl > .5); fl = mx(fl, C('ffe9c0'), kant*.75)
bild = mx(bild, fl, sl)
# ut mot kanterna löses kartan upp i det djupa havet
r = np.maximum(np.abs(np.arange(W)[None] - 760)/750, 0); s = np.arange(H)[:, None]/H
dis = np.maximum(ss(.56, .98, r + b3*.03), np.maximum(ss(.075, 0, s), ss(.93, 1, s))) * np.ones((H, W)); bild = mx(bild, C('16364f'), dis)
Image.fromarray((np.clip(bild, 0, 1)*255 + .5).astype('u1')).save(UT/'karta.webp', quality=80, method=6)
for namn, lo, la in [('fjall', 12.45, 62.91), ('skog', 15.2, 61.2), ('hav', 18.95, 59.35), ('ang', 13.55, 55.68), ('natt', 14.9, 57.3)]:
    (x,), (y,) = wt('EPSG:4326', 'EPSG:32633', [lo], [la]); a, b = (x-X0)/R, (Y1-y)/R; print(namn, round(a/W*100, 2), round((b - h[int(b), int(a)]*.0125)/H*100, 2))
