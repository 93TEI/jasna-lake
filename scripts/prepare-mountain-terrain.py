"""Convert GURS export using returned extent/pixel centres; preserve missing-data masks.
Usage: python3 scripts/prepare-mountain-terrain.py export.json export.tif
Request: EPSG:4326 bbox 13.68,46.37,13.89,46.51 size 2011,1946,
adjustAspectRatio=false, format=tiff, pixelType=F32, interpolation=RSP_BilinearInterpolation.
"""
from PIL import Image
from pathlib import Path
import json,sys,math,struct,hashlib
from collections import deque
root=Path(__file__).resolve().parents[1]
export=json.loads(Path(sys.argv[1]).read_text());im=Image.open(sys.argv[2]);w,h=im.size
assert (w,h)==(export['width'],export['height'])
e=export['extent'];dx=(e['xmax']-e['xmin'])/w;dy=(e['ymax']-e['ymin'])/h
values=[v if math.isfinite(v) and 0<v<4000 else float('nan') for v in im.getdata()]
binary=struct.pack('<'+'f'*len(values),*values)
(root/'public/assets/jasna-mountain-dem.bin').write_bytes(binary)
# Manhattan distance to no-data, capped at 16 samples (~128m). Runtime bilinear
# interpolation smoothly feathers official terrain into the existing DEM at gaps.
coverage=bytearray(0 if not math.isfinite(v) else 16 for v in values)
queue=deque(i for i,v in enumerate(coverage) if v==0)
while queue:
 i=queue.popleft();d=coverage[i]+1
 if d>=16:continue
 for j in (i-w,i+w,i-1 if i%w else -1,i+1 if i%w<w-1 else -1):
  if 0<=j<len(coverage) and coverage[j]>d:coverage[j]=d;queue.append(j)
(root/'public/assets/jasna-mountain-coverage.bin').write_bytes(coverage)
meta={'width':w,'height':h,'minX':(e['xmin']+dx/2-13.78365)*76600*.65,'maxX':(e['xmax']-dx/2-13.78365)*76600*.65,'minZ':(46.4745-e['ymax']+dy/2)*111200*.65,'maxZ':(46.4745-e['ymin']-dy/2)*111200*.65,'source':'GURS DMR1','sampleMetres':[dx*76600,dy*111200],'encoding':'float32-le absolute metres; NaN=use previous DEM'}
(root/'src/world/mountain-dem.json').write_text(json.dumps(meta,indent=2)+'\n')
audit={'service':'https://geohub.gov.si/image/rest/services/TEMELJNI_RASTRI/DMR1/ImageServer','export':export,'rawSha256':hashlib.sha256(Path(sys.argv[2]).read_bytes()).hexdigest(),'runtimeSha256':hashlib.sha256(binary).hexdigest(),'coverageSha256':hashlib.sha256(coverage).hexdigest(),'missingSamples':sum(not math.isfinite(v) for v in values),'sourceAcquisitionDate':None,'retrieved':'2026-11-04','license':'GURS CC BY 4.0','scale':.65,'note':'Service resampling at ~8m, not a new 8m survey. Missing samples and edges blend into the previous Mapzen DEM.'}
(root/'docs/mountain-data-audit.json').write_text(json.dumps(audit,indent=2)+'\n');print(meta);print('missing',audit['missingSamples'])
