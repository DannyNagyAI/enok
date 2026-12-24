"""Bakar rådata till spelets filer i public/data/. Solen står still, så ljus och skuggor förberäknas.
Med argumentet sonfjallet bakas björnens berg till bjorn-data/ i stället."""
import sys, numpy as np, gzip, rasterio
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd
B = Path(__file__).parent.parent; SON = 'sonfjallet' in sys.argv
R = B/'data'/('sonfjallet' if SON else ''); O = B/('bjorn-data' if SON else 'public/data'); O.mkdir(exist_ok=True)
def load(n):
    f, k = {'arctic10': ('hojd_arcticdem_10m_dm', .1), 'cop50': ('hojd_copernicus_50m_dm', .1), 'nir': ('sentinel2_host_nir', 16)}.get(n, (f'sentinel2_{n}', 1))
    with rasterio.open(R/f'{f}.tif') as d: a = d.read()
    return (a if len(a) == 3 else a[0]).astype('f4')*k
NEAR, FAR = 16384., 81920.
SUN_AZ, SUN_EL = np.radians(255. if SON else 287.), np.radians(19. if SON else 11.5)      # sen augustikväll, VNV. Sonfjället: septembereftermiddag
rng = np.random.default_rng(7)
ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))

def sample(a, half, res, size, n, order=1):
    """n x n texlar (centrerade) över size meter ur raster med halvsida half."""
    c = (np.arange(n)+.5)/n*size - size/2
    ix = (c+half)/res-.5
    return nd.map_coordinates(a, np.meshgrid(ix, ix, indexing='ij'), order=order, mode='nearest')

arc, cop = load('arctic10').astype('f8'), load('cop50').astype('f8')
arcd = nd.uniform_filter(arc, 5)[2::5, 2::5]             # 50 m
c24 = cop[640:1120, 640:1120]
arc -= np.median(arcd-c24)                               # ellipsoid -> havsnivå (Copernicus EGM2008)
if SON:                                                  # mätfel i höjddatan (spikar) byts mot Copernicus
    ref = nd.zoom(c24, 5, order=1); d = nd.median_filter(arc, 5); bad = nd.binary_dilation((abs(arc-ref) > 45) | (abs(arc-d) > 12), iterations=3); print('spikar', bad.mean()); arc = np.where(bad, ref, arc)
arcd = nd.uniform_filter(arc, 5)[2::5, 2::5]
yy, xx = np.mgrid[0:480, 0:480]; e = np.maximum(abs(xx-239.5), abs(yy-239.5))/240
w = 1-ss(.8, .97, e); cop[640:1120, 640:1120] = c24*(1-w)+arcd*w
print('topp', arc.max())

# --- vatten: mörkt i nära infrarött och plant
nir = nd.gaussian_filter(load('nir'), .7)
gy, gx = np.gradient(nd.gaussian_filter(arc, 1.5), 10); slope = np.hypot(gx, gy)
water = (nir < 1050) & (slope < .10)
host = load('host').astype('f4')
lab, k = nd.label(water); sz = np.bincount(lab.ravel()); keep = sz > 25; keep[0] = False; water = keep[lab]
# lägg sjöarna plana
lab, k = nd.label(water)
idx = np.arange(1, k+1); ref = nd.zoom(c24, 5, order=1); lev = nd.median(ref, lab, idx)      # Copernicus har plana sjöar
spread = nd.standard_deviation(arc, lab, idx)
bad = np.zeros(k+1, bool); bad[1:] = (spread > 4) & (np.bincount(lab.ravel())[1:] < 400); water &= ~bad[lab]
lm = np.concatenate([[0], lev]); arc = np.where(water, lm[lab]-.6, arc)
soft = nd.gaussian_filter(water.astype('f4'), 1.2)
print('sjöar', k, water.mean())

def sun_light(z, res, soften=.035):
    """Mjuk solsynlighet + N·L längs solriktningen (roterat raster, svep)."""
    n = z.shape[0]; dx, dy = np.sin(SUN_AZ), -np.cos(SUN_AZ)           # rad växer söderut
    t0 = np.tan(SUN_EL); hor = np.full_like(z, -9.)
    d = 1.0; I, J = np.mgrid[0:n, 0:n].astype('f4')
    while d*res < 9000:
        s = nd.map_coordinates(z, [I+dy*d, J+dx*d], order=1, mode='nearest')
        hor = np.maximum(hor, (s-z)/(d*res)); d *= 1.09 if d > 8 else 1; d += .7 if d <= 8 else 0
    vis = ss(-soften, soften, t0-hor)
    gy, gx = np.gradient(z, res); inv = 1/np.sqrt(1+gx**2+gy**2)
    L = np.array([dx*np.cos(SUN_EL), dy*np.cos(SUN_EL), np.sin(SUN_EL)])
    ndl = (-gx*L[0]-gy*L[1]+L[2])*inv
    return vis, ndl
def sky_vis(z, res):
    n = z.shape[0]; acc = 0; I, J = np.mgrid[0:n, 0:n].astype('f4')
    for a in np.arange(12)*np.pi/6:
        h = np.zeros_like(z)
        for d in (1.5, 3, 6, 12, 24, 48, 96):
            s = nd.map_coordinates(z, [I+np.sin(a)*d, J+np.cos(a)*d], order=1, mode='nearest'); h = np.maximum(h, (s-z)/(d*res))
        acc = acc + 1-np.sin(np.arctan(h))
    return acc/12
def light(z, res):
    vis, ndl = sun_light(z, res); wrap = np.clip((ndl+.05)/1.05, 0, 1)**.72
    return vis*wrap, sky_vis(z, res)

# --- snöfläckar ur sommarbilden
if SON: snow = np.zeros_like(arc)
else:
  som = load('sommar').astype('f4'); snow = nd.gaussian_filter(ss(150, 235, som.min(0)), .8)
  snow = np.maximum(snow, nd.gaussian_filter(ss(170, 235, host.min(0)), .8)); 
  rik = load('snorik').astype('f4'); snow = np.maximum(snow, nd.gaussian_filter(ss(175, 240, rik.min(0)), 1.)*ss(1060, 1240, arc)*ss(.03, .10, slope))
snow *= 1-soft

# --- målad markfärg: satellitens mönster styr en egen palett
def kuwahara(im, r):
    best = None
    for sy in (-1, 1):
        for sx in (-1, 1):
            o = (sy*r//2, sx*r//2); f = lambda a: nd.shift(nd.uniform_filter(a, r+1), o, order=0, mode='nearest')
            m = [f(c) for c in im]; v = sum(f(c*c)-q*q for c, q in zip(im, m))
            best = (v, m) if best is None else (np.minimum(v, best[0]), [np.where(v < best[0], q, p) for q, p in zip(m, best[1])])
    return np.stack(best[1])
land = ~(nd.binary_dilation(water, iterations=2) | (host.min(0) > 120))
h = np.stack([c for c in host]); fill = np.stack([np.median(c[land]) for c in h])[:, None, None]
h = np.where(land, h, fill)
h = np.stack([nd.gaussian_filter(c, 1.3) for c in h]); h = .45*kuwahara(h, 8)+.55*np.stack([nd.gaussian_filter(c, 1.) for c in h])
wa = [nd.gaussian_filter(rng.standard_normal(arc.shape), 4) for _ in range(2)]; wa = [a/a.std()*2.6 for a in wa]
I, J = np.mgrid[0:2400, 0:2400]; h = np.stack([nd.map_coordinates(c, [I+wa[0], J+wa[1]], order=1, mode='nearest') for c in h])
lum = h.mean(0); red = (h[0]-h[1])/(h[0]+h[1]+1); sat = (h.max(0)-h.min(0))/(h.max(0)+1)
def rank(a):
    q = np.percentile(a[land], np.linspace(0, 100, 201)); return np.interp(a, q, np.linspace(0, 1, 201)).astype('f4')
rl, rr = rank(lum), rank(red); rock = np.clip(ss(.55, .28, sat)*ss(38, 62, lum)+ss(.55, .9, slope), 0, 1)
P = lambda *c: np.array(c, 'f4')[:, None, None]
moss, olive, ochre, rust, wine = P(.31,.39,.17), P(.46,.45,.20), P(.68,.51,.24), P(.60,.37,.19), P(.44,.25,.18)
def ramp(t, cs):
    t = np.clip(t, 0, .9999)*(len(cs)-1); i = t.astype(int); f = t-i; C = np.stack([np.broadcast_to(c, (3,)+t.shape) for c in cs])
    out = 0
    for q in range(len(cs)-1): out = out+(i == q)*(C[q]*(1-f)+C[q+1]*f)
    return out
col = ramp(rr*.92+.04, [moss*.85, moss, olive, ochre, rust, wine])
col = col*(.62+.72*rl)
if SON:                                                  # skog, hed och kvartsit
    ls = nd.gaussian_filter(host.mean(0), 1.5); nv = nd.gaussian_filter(load('nir'), 1.5)
    skog = ss(58, 40, ls)*ss(1140, 1040, arc)*(1-soft)*(1-ss(.9, 1.3, slope)); skog = nd.gaussian_filter(skog, 1.); rock = np.clip(ss(62, 92, ls)*ss(900, 1010, arc)+ss(.62, .95, slope), 0, 1)*(1-skog)
    hed = ramp(rr*.75+.25*rl, [olive, ochre*.95, rust*.95, wine*1.05])*(.72+.5*rl); bark = ramp(rr, [P(.15,.22,.10), P(.20,.27,.11), P(.27,.27,.12)])*(.75+.5*rl)
    myr = ss(.5, .85, rr)*ss(960, 900, arc)*(1-skog); hed = hed*(1-myr*.5)+ochre*myr*.5; col = hed*(1-skog)+bark*skog
    print('skog', skog.mean(), 'berg', rock.mean())
rk = ramp(rl, [P(.36,.34,.37), P(.50,.47,.47), P(.68,.62,.57)])
col = col*(1-rock)+rk*rock
col = col*(1-.25*(soft > .02))                             # blöt strandkant

def far_col(z, res):
    gy, gx = np.gradient(z, res); s = np.hypot(gx, gy)
    n1 = nd.gaussian_filter(rng.standard_normal(z.shape), 5); n1 /= n1.std(); n2 = nd.gaussian_filter(rng.standard_normal(z.shape), 1.5); n2 /= n2.std()
    t = np.clip(ss(420, 930, z)*.66+.10*n1+.07*n2, 0, 1)
    if SON: t = np.clip(ss(560, 1250, z)*.75+.12*n1+.08*n2, 0, 1)
    c = ramp(t, [P(.16,.25,.13), P(.22,.32,.13), olive, ochre*.9, rust*.95])
    r = np.clip(ss(1080, 1400, z+60*n1)+ss(.4, .7, s), 0, 1); c = c*(1-r)+P(.50,.47,.48)*r
    flat = nd.uniform_filter((s < .0035).astype('f4'), 3) > .8
    l, kk = nd.label(flat); q = np.bincount(l.ravel()) > 14; q[0] = False; wat = q[l]
    sn = ss(1300, 1600, z+110*n2+60*n1)*ss(.65, .3, s)*.9
    return c, wat.astype('f4'), sn

def save(a, name, q=82, lossless=False):
    a = np.clip(a, 0, 1)*255+.5
    im = Image.fromarray(a.astype('u1') if a.ndim == 2 else a.transpose(1, 2, 0).astype('u1'))
    im.save(O/name, quality=q, method=6, lossless=lossless); print(name, im.size, (O/name).stat().st_size//1024, 'kB')

near2k = lambda a, o=1: sample(a, 12000, 10, NEAR, 2048, o)
zf = sample(cop, 44000, 50, FAR, 1024)
zn = sample(nd.gaussian_filter(arc, .6), 12000, 10, NEAR, 1024, 1)
# kanten på närkartan går mjukt över i fjärrkartan (exakt samma bilinjära tolkning som i spelet)
back = sample(zf, FAR/2, FAR/1024, NEAR, 1024)
i = np.abs((np.arange(1024)+.5)/512-1); e = np.maximum.outer(i, i); w = ss(.90, .985, e); zn = zn*(1-w)+back*w
w2 = ss(.90, .985, np.maximum.outer(*(np.abs((np.arange(2048)+.5)/1024-1),)*2))
li, ao = light(nd.gaussian_filter(arc, .7), 10); lf, af = light(zf, 80)
cf, wf, sf = far_col(zf, 80)
up = lambda a: sample(a, FAR/2, 80, NEAR, 2048)
mix = lambda n, f: n*(1-w2)+f*w2
c2 = np.stack([mix(near2k(col[c]), up(cf[c])) for c in range(3)])
save(c2, 'mark.webp', 78); save(cf, 'mark_fjarran.webp', 80)
save(mix(near2k(li), up(lf)), 'sol.webp', 80); save(lf, 'sol_fjarran.webp', 82)
if SON: save(sample(skog, 12000, 10, NEAR, 512), 'skog.webp', 88)
half = lambda a: nd.uniform_filter(a, 2)[1::2, 1::2]
m = np.stack([mix(near2k(snow), up(sf)), mix(near2k(soft), up(wf)), mix(near2k(ao), up(af))])
save(np.concatenate([half(x) for x in m], 0), 'mask.webp', 86)          # snö / vatten / himmelsljus staplade
save(np.concatenate([sf, nd.gaussian_filter(wf, .5), af], 0), 'mask_fjarran.webp', 82)

# --- höjder: 16 bitar, 0,1 m, gradientprediktion, bytes delade, gzip
def enc(z, name):
    q = np.round(z*10).astype(np.int32); p = q.copy()
    p[1:, 1:] = q[1:, 1:]-(q[1:, :-1]+q[:-1, 1:]-q[:-1, :-1]); p[0, 1:] = q[0, 1:]-q[0, :-1]; p[1:, 0] = q[1:, 0]-q[:-1, 0]
    u = ((p << 1) ^ (p >> 31)).astype(np.uint16)
    b = (u & 255).astype('u1').tobytes()+(u >> 8).astype('u1').tobytes()
    (O/name).write_bytes(gzip.compress(b, 9, mtime=0)); print(name, (O/name).stat().st_size//1024, 'kB', z.min(), z.max())
enc(zn, 'hojd.bin'); enc(zf, 'hojd_fjarran.bin')

if SON:
    i, j = np.unravel_index(zn.argmax(), zn.shape); print('topp', (j+.5)*16-8192, (i+.5)*16-8192, zn.max())
    sys.exit()
# --- brus (sömlöst): R fint, G moln/fbm, B fläckar
def tile(n, beta, lo=1, seed=0):
    r = np.random.default_rng(seed); f = np.hypot(*np.meshgrid(np.fft.fftfreq(n)*n, np.fft.fftfreq(n)*n)); f[0, 0] = 1
    a = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n)))*f**-beta*(f >= lo)*(f < n*.45)).real
    q = np.sort(a.ravel()); return (np.searchsorted(q, a)/a.size).astype('f4')
save(np.concatenate([tile(512, .55, 8, 1), tile(512, 1.75, 2, 2), tile(512, 1.25, 4, 3)], 0), 'brus.webp', 84)

i, j = np.unravel_index(zn.argmax(), zn.shape); print('topp i spelkoordinater (x öst, z syd)', (j+.5)*16-8192, (i+.5)*16-8192, zn.max())
