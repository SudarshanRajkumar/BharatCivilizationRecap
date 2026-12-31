"""Prepare atlas vectors, place index and grid inputs. See README for source filenames."""
import math, sys, json, os, pathlib, collections, csv
from shapely.geometry import shape,box,mapping,Point
from shapely.ops import unary_union
from shapely import make_valid,set_precision
root=pathlib.Path(sys.argv[1])
out=pathlib.Path('public/geo')
def save(path,data):
 path.write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False))
def ne(key):
 return json.loads((root/(key+'.json')).read_text())['features']
def ft(g,**p):
 return dict(type='Feature',properties=p,geometry=mapping(set_precision(g,.0001)))
def write(key,items):
 save(out/(key+'.json'),dict(type='FeatureCollection',features=items))
def pt(p):return [round(p.x,4),round(p.y,4)]
def name(s):return {'Andaman and Nicobar':'Andaman and Nicobar Islands'}.get(s,s)
codes='AN AP AS - CH - DL - GJ HR HP JK KL LD - MH MN ML KA NL OR PY PB RJ TN TR - WB SK AR MZ - GA BR MP UP CT JH UT TG LA'.split()
def code(n):return codes[int(n)-1] if n.isdigit() and 0<int(n)<=len(codes) else 'DH' if n=='52' else '-'
states=[]; admin=[]; parts=[]
for f in ne('admin_1_states_provinces'):
 p=f['properties']
 if p['adm0_a3']!='IND':continue
 g=make_valid(shape(f['geometry']))
 k=p['iso_3166_2'][-2:]
 kind='Union territory' if k in 'AN CH DH DL JK LD LA PY'.split() else 'State'
 parts.append(g);states.append(ft(g,code=k))
 a=max(g.geoms,key=lambda a:a.area) if g.geom_type=='MultiPolygon' else g
 pos=pt(a.representative_point())
 admin.append(dict(name=name(p['name']),code=k,kind=kind,pos=pos,bounds=[round(q,4) for q in g.bounds]))
write('states',states)
india=unary_union(parts).buffer(.00005).buffer(-.00005)
write('india',[ft(india)])
scope=box(22.5,-11.18,135,48.93)
nations=[]
for f in ne('admin_0_countries'):
 g=shape(f['geometry'])
 if g.intersects(scope):
  g=make_valid(g).intersection(scope).simplify(.008)
  nations.append(ft(g,name=f['properties']['ADMIN']))
write('nations',nations)
names={}; regional=[]
for key,src in [('rivers','rivers_lake_centerlines'),('lakes','lakes'),('roads','roads'),('rail','railroads')]:
 features=[]
 clip=box(57,3,105,39) if key in ['roads','rail'] else scope
 for f in ne(src):
  p=f['properties']
  if key=='roads' and p.get('type') not in ['Major Highway','Secondary Highway','Beltway','Road']:continue
  g=shape(f['geometry'])
  if not clip.intersects(g):continue
  g=make_valid(g).intersection(clip).simplify(.003)
  if g.is_empty:continue
  props={}
  if key in ['rivers','lakes']:
   n=p.get('name_en') or p.get('name') or ''
   n={'Godävari':'Godavari','Mahäna Nadï':'Mahanadi','Ganges':'Ganga','Cauvery':'Kaveri','Jumna':'Yamuna'}.get(n,n)
   props={'name':n,'rank':p['scalerank']}
   if n and g.intersects(box(65,6,98,36)) and key=='rivers':
    if n not in names or names[n][1]<g.length:names[n]=(pt(g.interpolate(.5,normalized=True)),g.length)
  features.append(ft(g,**props))
 write(key,features)
 print(key,len(features),flush=True)
print(sorted(names.keys()))
save(out/'waterways.json',[[n,*p] for n,(p,l) in sorted(names.items(),key=lambda x:-x[1][1]) if l>.65])
# Keep GeoNames identifiers. Use reported population only to rank labels.
places=[]; grid=collections.Counter(); capital={}
priority='New Delhi Mumbai Kolkata Chennai Bengaluru Hyderabad Ahmedabad Jaipur Lucknow Srinagar Guwahati Imphal Kochi Bhopal Patna Varanasi Bhubaneswar Chandigarh Nagpur Leh Panaji Pune Visakhapatnam Raipur Surat Ranchi Jodhpur Amritsar Shimla Kohima Gangtok Agartala Aizawl Shillong Itanagar Jammu Thiruvananthapuram Kavaratti'.split(' ')
priority=['New Delhi']+priority[2:]
for line in open(root/'IN.txt'):
 p=line.split('\t')
 if p[7] not in ('PPLC','PPLA','PPLA2','PPLA3','PPL'):continue
 n={'Panjim':'Panaji','Port Blair':'Sri Vijaya Puram','Bangalore':'Bengaluru','Cochin':'Kochi'}.get(p[2],p[2])
 x=round(float(p[5]),5);y=round(float(p[4]),5); k=code(p[10])
 if k=='-' or not 66<x<99 or not 5<y<38:continue
 iscap=p[7] in ('PPLA','PPLC') and n!='Delhi' or (k=='LA' and n=='Leh')
 if iscap:capital.setdefault(k,[]).append(n)
 rank=priority.index(n) if n in priority and (int(p[14])>18000 or iscap or n=='Leh') else 60 if iscap else 100
 if n=='Delhi':rank=110
 places.append((rank,-int(p[14]),n,x,y,k,int(p[0]),iscap))
data=[]; labels=set()
for rank,pop,n,x,y,k,gid,cap in sorted(places):
 region=k in 'MN NL AR ML TR MZ AS SK LD AN'.split()
 scale=18 if region else 4
 cell=(int(x*scale),int(y*scale))
 if (n,k) in labels or (rank>=100 and -pop<20000 and grid[cell]>=1):continue
 if -pop<20000 and rank>=100 and not region and -pop==0:continue
 labels.add((n,k));grid[cell]+=1
 z=0 if rank<13 else 4.1 if rank<22 else 4.7 if rank<40 else 5.4 if cap else 6 if -pop>500000 else 7 if -pop>100000 else 8 if -pop>20000 else 9
 data.append([n,x,y,k,gid,z,int(cap)])
capital['PB']=capital['HR']=['Chandigarh']
for a in admin:a['centers']=capital.get(a['code'],[])
save(pathlib.Path('data/regions.json'),sorted(admin,key=lambda a:a['name']))
print(len(data),data[:30],capital)
save(out/'places.json',data)
