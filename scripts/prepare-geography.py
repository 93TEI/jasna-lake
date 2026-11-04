"""Rebuild runtime geography from OSM XML and Terrarium elevation tiles.
Inputs are read-only downloads; no reference photos are embedded in the game.
"""
import math,json,struct,sys,xml.etree.ElementTree as E
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]
xml=Path(sys.argv[1] if len(sys.argv)>1 else '/private/tmp/jasna-map.osm')
tile_dir=Path(sys.argv[2] if len(sys.argv)>2 else '/private/tmp/jasna-dem')
lon0,lat0,scale=13.78365,46.4745,.65
r=E.parse(xml).getroot();nodes={n.attrib['id']:(float(n.attrib['lon']),float(n.attrib['lat'])) for n in r.findall('node')}
def point(lon,lat):return [round((lon-lon0)*76600*scale,3),round((lat0-lat)*111200*scale,3)]
buildings=[];roads=[]
for w in r.findall('way'):
 t={t.attrib['k']:t.attrib['v'] for t in w.findall('tag')};pts=[point(*nodes[n.attrib['ref']]) for n in w.findall('nd') if n.attrib['ref'] in nodes]
 if len(pts)<2:continue
 cx=sum(p[0] for p in pts)/len(pts);cz=sum(p[1] for p in pts)/len(pts)
 if 'building' in t and -180<cx<210 and -240<cz<170:
  if pts[0]==pts[-1]:pts=pts[:-1]
  best=None
  for i,a in enumerate(pts):
   b=pts[(i+1)%len(pts)];angle=math.atan2(b[1]-a[1],b[0]-a[0]);c,s=math.cos(angle),math.sin(angle)
   local=[(p[0]*c+p[1]*s,-p[0]*s+p[1]*c) for p in pts];xs=[p[0] for p in local];zs=[p[1] for p in local];w2=max(xs)-min(xs);d=max(zs)-min(zs)
   if best is None or w2*d<best[0]:
    x=(max(xs)+min(xs))/2;z=(max(zs)+min(zs))/2;best=[w2*d,x*c-z*s,x*s+z*c,w2,d,-angle]
  _,x,z,width,depth,rotation=best
  if width<depth:width,depth=depth,width;rotation-=math.pi/2
  tags={k:v for k,v in t.items() if k in ['name','building','building:levels','roof:shape','roof:levels','amenity','tourism','height','material']}
  buildings.append({'id':w.attrib['id'],'x':round(x,2),'z':round(z,2),'width':round(width,2),'depth':round(depth,2),'rotation':round(rotation,5),'tags':tags,'points':pts})
 elif t.get('highway') in ['secondary','tertiary','residential','service','footway','path','unclassified','steps'] and any(-220<p[0]<250 and -290<p[1]<220 for p in pts):
  roads.append({'id':w.attrib['id'],'kind':t['highway'],'name':t.get('name',''),'bridge':t.get('bridge','no'),'points':pts})
(root/'src/world/settlement.json').write_text(json.dumps({'buildings':buildings,'roads':roads},ensure_ascii=False,separators=(',',':')))
# Bilinear sampling of Mapzen Terrarium integer encoding (R*256+G+B/256-32768).
tiles={}
for f in tile_dir.glob('*.png'):
 x,y=map(int,f.stem.split('-'));im=Image.open(f).convert('RGB');tiles[x,y]=im.load()
def elevation(lon,lat):
 tx=(lon+180)/360*4096;ty=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*4096
 px=tx*256;py=ty*256;ix,iy=math.floor(px),math.floor(py);fx,fy=px-ix,py-iy
 def val(x,y):
  r,g,b=tiles[x//256,y//256][x%256,y%256];return r*256+g+b/256-32768
 return (val(ix,iy)*(1-fx)+val(ix+1,iy)*fx)*(1-fy)+(val(ix,iy+1)*(1-fx)+val(ix+1,iy+1)*fx)*fy
base=elevation(lon0,lat0);width,height=641,705;minx,maxx,minz,maxz=-5500,5500,-2500,9500
values=[]
for row in range(height):
 z=minz+(maxz-minz)*row/(height-1)
 for col in range(width):
  x=minx+(maxx-minx)*col/(width-1);values.append(round(elevation(lon0+x/(76600*scale),lat0-z/(111200*scale))))
(root/'public/assets/jasna-dem.bin').write_bytes(struct.pack('<'+'H'*len(values),*values))
meta={'width':width,'height':height,'minX':minx,'maxX':maxx,'minZ':minz,'maxZ':maxz,'baseElevation':round(base,3),'scale':scale,'encoding':'uint16-le absolute elevation metres','source':'Mapzen Terrain Tiles / EU-DEM, SRTM','zoom':12,'tileBounds':[2203,1448,2206,1451]}
(root/'src/world/dem.json').write_text(json.dumps(meta,separators=(',',':')))
print('Buildings:',len(buildings),'Roads:',len(roads),'DEM:',width,height,'Base:',base,'Elevation:',min(values),max(values))

# Public copies make the ODbL-derived data downloadable from a production build.
public_data=root/'public/data';public_data.mkdir(exist_ok=True)
for filename in ['geography.json','settlement.json']:
 (public_data/filename).write_bytes((root/'src/world'/filename).read_bytes())
