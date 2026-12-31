"""Download public terrain tiles for GIS processing, retry transient failures."""
import requests,os,sys,concurrent.futures,pathlib,time
base=pathlib.Path(sys.argv[1])/'dem'
def download(key):
 z,x,y=key
 path=base/f'{z}-{x}-{y}.png'
 if path.exists():return True
 for i in range(3):
  try:
   r=requests.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',timeout=15)
   if r.status_code==200 and r.content[:4]==b'\x89PNG':
    path.write_bytes(r.content)
    return True
  except requests.RequestException:pass
  time.sleep(i+.5)
 return False
base.mkdir(exist_ok=True)
for z,xs,ys in [(6,range(40,53),range(23,33)),(7,range(86,100),range(49,62)),(10,range(770,786),range(432,446))]:
 with concurrent.futures.ThreadPoolExecutor(10) as pool:
  results=list(pool.map(download,[(z,x,y) for y in ys for x in xs]))
  print(z,sum(results),len(results),flush=True)
