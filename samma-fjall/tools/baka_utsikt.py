"""Bakar utsikten från grantoppen: det riktiga fjället sett från en höjd knappt tio kilometer öster om Helags.
R = sol på sluttningen, G = avstånd (0..1), B = ljus eller mörk mark, A = fjäll eller himmel."""
import numpy as np, rasterio, sys
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd
B = Path(__file__).parent.parent; W, H = 8192, 256; LO, HI = -3.5, 7.5
def las(n, k=1):
    with rasterio.open(B/f'data/{n}.tif') as d: a = d.read().astype('f4')*k; return (a if len(a) > 1 else a[0]), d.transform
cop, tc = las('hojd_copernicus_50m_dm', .1); arc, ta = las('hojd_arcticdem_10m_dm', .1); snorik, ts = las('sentinel2_snorik')
def rc(t, x, y): return (t.f-y)/-t.e-.5, (x-t.c)/t.a-.5
def ta_(a, t, x, y): r, c = rc(t, x, y); return nd.map_coordinates(a, [r, c], order=1, mode='nearest')
def inne(a, t, x, y): r, c = rc(t, x, y); m = np.minimum(np.minimum(r, a.shape[0]-1-r), np.minimum(c, a.shape[1]-1-c)); return np.clip(m/60, 0, 1)
# 10 m-data ligger på ellipsoiden: flytta till havsnivå
yy, xx = np.mgrid[40:arc.shape[0]-40:20, 40:arc.shape[1]-40:20]; X = ta.c+(xx+.5)*ta.a; Y = ta.f+(yy+.5)*ta.e
arc -= np.median(arc[yy, xx]-ta_(cop, tc, X, Y)); print('förskjutning klar')
PK = (326400+882.5*50, 7023000-909.5*50); b, d0 = np.radians(88), 9700; ox, oy = PK[0]+np.sin(b)*d0, PK[1]+np.cos(b)*d0; oz = ta_(cop, tc, np.array([ox]), np.array([oy]))[0]+20; print('plats', ox, oy, oz)
def norm(a, res): g = nd.gaussian_filter(a, 1.1); gy, gx = np.gradient(g, res); return -gx, gy
nc, na = norm(cop, 50), norm(arc, 10); SA, SE = np.radians(287), np.radians(17); sol = (np.sin(SA)*np.cos(SE), np.cos(SA)*np.cos(SE), np.sin(SE))
lum = nd.gaussian_filter(snorik.mean(0), .6); lum = np.clip((lum-np.percentile(lum, 5))/(np.percentile(lum, 99.5)-np.percentile(lum, 5)), 0, 1)
th = np.radians(np.arange(W)/W*360); el = np.tan(np.radians(np.linspace(HI, LO, H)))
D = [700.]
while D[-1] < 43000: D.append(D[-1]+max(7, D[-1]*.0011))
hog = np.full(W, -9.); ut = np.zeros((H, W, 4), 'f4'); rad = np.arange(H)
for d in D:
    x, y = ox+np.sin(th)*d, oy+np.cos(th)*d; w = inne(arc, ta, x, y); z = ta_(cop, tc, x, y)*(1-w)+ta_(arc, ta, x, y)*w; r, c = rc(tc, x, y); z = np.where((r < 2) | (c < 2) | (r > cop.shape[0]-3) | (c > cop.shape[1]-3), -999, z)
    t = (z-oz-d*d/1.47e7)/d; ny = t > hog
    if not ny.any(): continue
    k = np.nonzero(ny)[0]; xk, yk, wk = x[k], y[k], w[k]; gx = ta_(nc[0], tc, xk, yk)*(1-wk)+ta_(na[0], ta, xk, yk)*wk; gy = ta_(nc[1], tc, xk, yk)*(1-wk)+ta_(na[1], ta, xk, yk)*wk
    L = np.clip((gx*sol[0]+gy*sol[1]+sol[2])/np.sqrt(1+gx*gx+gy*gy), 0, 1); s = ta_(lum, ts, xk, yk)*wk+(1-wk)*np.clip((z[k]-900)/900, 0, .5)
    m = (el[:, None] > hog[k]) & (el[:, None] <= t[k]); i, j = np.nonzero(m); ut[i, k[j]] = np.stack([L[j], np.full(len(j), d), s[j], np.ones(len(j))], 1); hog[k] = t[k]
A = ut[..., 3]; G = 1-np.exp(-ut[..., 1]/16000); L = ut[..., 0]; S = ut[..., 2]
idx = nd.distance_transform_edt(A == 0, return_distances=False, return_indices=True); L, G, S = (q[idx[0], idx[1]] for q in (L, G, S))
im = np.stack([L, G, np.sqrt(S), A], 2); Image.fromarray((im*255).round().astype('u1'), 'RGBA').save(B/'skog-data/utsikt.webp', quality=86, method=6, exact=True, alpha_quality=100)
Image.fromarray((im[:, int(W*.6):int(W*.86), :3]*im[:, int(W*.6):int(W*.86), 3:]*255).astype('u1')).save(sys.argv[1] if len(sys.argv) > 1 else '/dev/null')
