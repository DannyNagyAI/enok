"""Bakar älvdalen kring Jockfall ur Copernicus höjddata till lax-data/dal.webp (gråskala, höjd över älven = (v/14)^2 meter).
Kör: python3 tools/baka_dal.py. Källa och licens: data/KALLOR.md
Rutan är 20 x 20 km, 50 m per bildpunkt, med fallet i mitten. Norr är uppåt."""
import os, math, numpy as np, rasterio
from rasterio.windows import from_bounds
from PIL import Image
from pathlib import Path
from scipy.ndimage import map_coordinates, gaussian_filter
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', AWS_NO_SIGN_REQUEST='YES')
LO, LA, N, R = 22.7145, 66.6540, 400, 50.; ALV = 64.   # fallet, och älvens höjd nedanför
u = '/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N66_00_E022_00_DEM/Copernicus_DSM_COG_10_N66_00_E022_00_DEM.tif'
W, E, S, T = 22.45, 22.98, 66.55, 66.76
with rasterio.open(u) as d: M = d.read(1, window=from_bounds(W, S, E, T, d.transform)).astype('f4')
ost = (np.arange(N)+.5-N/2)*R; nord = (N/2-np.arange(N)-.5)*R
lon = LO+ost/(111320*math.cos(math.radians(LA))); lat = LA+nord/111500
rr, cc = np.meshgrid((T-lat)*3600, (lon-W)*1800, indexing='ij')
h = np.maximum(map_coordinates(gaussian_filter(M, .7), [rr, cc], order=1, mode='nearest')-ALV, 0)
v = np.clip(np.sqrt(h)*14, 0, 255).round().astype('u1'); print('högst', h.max())
Image.fromarray(v).save(Path(__file__).parent.parent/'lax-data/dal.webp', lossless=True, method=6)
