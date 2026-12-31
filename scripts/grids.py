"""Transform geospatial inputs to EPSG:3857 sampling grids for terrain.mjs."""
import numpy as np,sys,pathlib,rasterio,warnings
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_bounds
from rasterio.features import rasterize
from scipy.ndimage import zoom,distance_transform_edt
from rasterio.errors import NotGeoreferencedWarning
import json
warnings.filterwarnings('ignore',category=NotGeoreferencedWarning)
src=pathlib.Path(sys.argv[1])
# Tiles x36..55 and y20..35 at z6. Work one aligned four-tile band at a time.
def dem(z,x,y):
 with rasterio.open(src/'dem'/f'{z}-{x}-{y}.png') as ds:
  a=ds.read().astype('float32')
  return a[0]*256+a[1]+a[2]/256-32768
D=np.zeros((8192,10240),np.int16)
for y in range(23,33):
 for x in range(40,53):
  h=zoom(dem(6,x,y),2,order=1)
  for i in range(2):
   for j in range(2):
    X,Y=2*x+i,2*y+j
    if 86<=X<100 and 49<=Y<62:h[j*256:(j+1)*256,i*256:(i+1)*256]=dem(7,X,Y)
  a,b=(y-20)*512,(x-36)*512
  D[a:a+512,b:b+512]=h
D.tofile(src/'height.raw')
del D
for prefix in ['NE1','HYP']:
 with rasterio.open(next(src.glob(prefix+'*.tif'))) as ds,open(src/(prefix+'.raw'),'wb') as fh:
  for row in range(20,36,2):
   c=20037508.342789244/32
   a=np.zeros((3,1024,10240),dtype=np.uint8)
   tr=from_bounds(4*c,(30-row)*c,24*c,(32-row)*c,10240,1024)
   reproject(source=rasterio.band(ds,[1,2,3]),destination=a,dst_crs='EPSG:3857',dst_transform=tr,resampling=Resampling.bilinear)
   a.transpose(1,2,0).tofile(fh)
 print(prefix,'ready',flush=True)
