"""Hämtar öppna höjddata och satellitbilder kring Helags till data/*.tif.
De färdiga filerna ligger redan i repot; kör bara om du vill hämta om dem.
Kör: pip install rasterio numpy scipy pillow && python3 tools/hamta_data.py [sonfjallet]
Källor och licenser: se data/KALLOR.md"""
import os, sys, numpy as np, rasterio
from pathlib import Path
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.merge import merge
from rasterio.io import MemoryFile
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', AWS_NO_SIGN_REQUEST='YES', GDAL_HTTP_MAX_RETRY='4')
SON = 'sonfjallet' in sys.argv
R = Path(__file__).parent.parent / 'data' / ('sonfjallet' if SON else ''); R.mkdir(exist_ok=True)
CX, CY = (423400, 6906000) if SON else (370400, 6979000)   # Sonfjället eller Helags topp, UTM 33N (EPSG:32633)

def grab(src, half, res, name, rs, band=1, k=1.):
    n = int(2*half/res); t = from_origin(CX-half, CY+half, res, res)
    with rasterio.open(src) as d, WarpedVRT(d, crs='EPSG:32633', transform=t, width=n, height=n, resampling=rs) as v:
        a = v.read(band).astype('float32')*k
    hojd = name.startswith('hojd'); a = np.round(a).astype('int16') if hojd else np.clip(a, 0, 255).astype('u1')
    a = a if a.ndim == 3 else a[None]
    opt = dict(compress='deflate', predictor=2, zlevel=9) if hojd else dict(compress='jpeg', jpeg_quality=90, **({'photometric': 'ycbcr'} if len(a) == 3 else {}))
    with rasterio.open(R/f'{name}.tif', 'w', driver='GTiff', height=n, width=n, count=len(a), dtype=a.dtype, crs='EPSG:32633', transform=t, tiled=True, **opt) as o: o.write(a)
    print(name, a.shape, a.min(), a.max(), flush=True)

grab('/vsicurl/https://pgc-opendata-dems.s3.us-west-2.amazonaws.com/arcticdem/mosaics/v4.1/10m_dem_tiles.vrt', 12000, 10, 'hojd_arcticdem_10m_dm', Resampling.average, k=10.)
u = '/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N%02d_00_E%03d_00_DEM/Copernicus_DSM_COG_10_N%02d_00_E%03d_00_DEM.tif'
m, t = merge([rasterio.open(u % (a, b, a, b)) for a in ((61, 62) if SON else (62, 63)) for b in ((12, 13, 14) if SON else (11, 12, 13))], bounds=(12.4, 61.8, 14.5, 62.75) if SON else (11.3, 62.35, 13.7, 63.5))
with MemoryFile() as mem:
    with mem.open(driver='GTiff', height=m.shape[1], width=m.shape[2], count=1, dtype='float32', crs='EPSG:4326', transform=t) as o: o.write(m)
    grab(mem.name, 44000, 50, 'hojd_copernicus_50m_dm', Resampling.average, k=10.)
if SON:
    s2 = '/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/33/V/VK/2021/9/S2B_33VVK_20210904_0_L2A/'
    grab(s2+'TCI.tif', 12000, 10, 'sentinel2_host', Resampling.nearest, [1, 2, 3]); grab(s2+'B08.tif', 12000, 10, 'sentinel2_host_nir', Resampling.nearest, k=1/16); sys.exit()
s2 = '/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/33/V/UK/'
grab(s2+'2022/9/S2A_33VUK_20220907_0_L2A/TCI.tif', 12000, 10, 'sentinel2_host', Resampling.nearest, [1, 2, 3])
grab(s2+'2022/9/S2A_33VUK_20220907_0_L2A/B08.tif', 12000, 10, 'sentinel2_host_nir', Resampling.nearest, k=1/16)
grab(s2+'2024/7/S2B_33VUK_20240713_0_L2A/TCI.tif', 12000, 10, 'sentinel2_sommar', Resampling.nearest, [1, 2, 3])
grab(s2+'2025/7/S2A_33VUK_20250712_1_L2A/TCI.tif', 12000, 10, 'sentinel2_snorik', Resampling.nearest, [1, 2, 3])
