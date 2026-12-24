"""Bakar skärgården utanför Skuleskogen ur Copernicus höjddata till utter-data/oar.webp (gråskala, höjd = (v/12)^2 meter, 0 = hav).
Kör: python3 tools/baka_oar.py <mapp med 18.tif och 19.tif>. Källa och licens: data/KALLOR.md
Rutan är 20 x 20 km, 50 m per bildpunkt. Väster är vänster kant, vid stranden nedanför Slåttdalsberget."""
import sys, math, numpy as np, rasterio
from rasterio.windows import from_bounds
from PIL import Image
from pathlib import Path
from scipy.ndimage import map_coordinates, gaussian_filter
T = Path(sys.argv[1]); LO, LA = 18.5325, 63.1080; N, R = 400, 50.
d1, d2 = rasterio.open(T/'18.tif'), rasterio.open(T/'19.tif')
def las(d, w, e): return d.read(1, window=from_bounds(w, 63.005, e, 63.21, d.transform).round_offsets().round_lengths())
A, B = las(d1, 18.5, 18.9997), las(d2, 19., 19.2); n = min(len(A), len(B)); M = np.hstack([A[:n], B[:n]]).astype('f4'); print(M.shape, M.max())
ost = (np.arange(N)+.5)*R; nord = (N/2-np.arange(N)-.5)*R
lon = LO+ost/(111320*math.cos(math.radians(LA))); lat = LA+nord/111400
r = (63.21-lat)*3600; c = (lon-18.5)*1800
rr, cc = np.meshgrid(r, c, indexing='ij'); G = gaussian_filter(M, .7); h = map_coordinates(G, [rr, cc], order=1, mode='constant'); h[h < 1.2] = 0
v = np.clip(np.sqrt(h)*12, 0, 255).round().astype('u1'); print('högst', h.max(), 'land', (h > 0).mean())
Image.fromarray(v).save(Path(__file__).parent.parent/'utter-data/oar.webp', lossless=True, method=6)
