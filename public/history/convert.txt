"""Modified extracts of A. Ourednik et al., Historical Basemaps (GPL-3.0)."""
import pathlib,requests,sys,json,concurrent.futures,shapely
from shapely.geometry import shape,box,mapping
from shapely import make_valid
root=pathlib.Path(sys.argv[1])
years=[-500,-300,-200,400,600,800,1000,1100,1300,1500,1530,1600,1650,1700,1715,1800,1815,1900]
def download(info):
 y=info['year']
 if y not in years:return
 name=info['filename']
 src=root/name
 if not src.exists():
  r=requests.get('https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/'+name,timeout=70)
  r.raise_for_status()
  src.write_bytes(r.content)
 scope=box(59,4,101,39)
 features=[]
 for f in json.loads(src.read_text())['features']:
  if not f['geometry']:continue
  g=shape(f['geometry'])
  if not g.intersects(scope):continue
  g=make_valid(g).intersection(scope).simplify(.009)
  p=f['properties']
  title=p.get('NAME')
  if title=="Satavahanihara" or not title or g.is_empty or g.geom_type not in ['Polygon','MultiPolygon']:continue
  features.append(dict(type='Feature',geometry=mapping(shapely.set_precision(g,.001)),properties=dict(name=title,group=p.get('SUBJECTO') or title)))
 pathlib.Path(f'public/history/{y}.json').write_text(json.dumps(dict(type='FeatureCollection',features=features),separators=(',',':')))
 print(y,','.join(f['properties']['name'] for f in features)[:350],flush=True)
with concurrent.futures.ThreadPoolExecutor(5) as pool:list(pool.map(download,json.load(open(root/'index.json'))['years']))
