"""Convert the official DMR1 export (north-up Float32 GeoTIFF) without inventing detail."""
from PIL import Image
from pathlib import Path
import json,struct,sys
im=Image.open(sys.argv[1]);im.load()
# Every second original sample: ~2 m; preserve pixel centres, not image edges.
w,h=im.size;values=[im.getpixel((x,y)) for y in range(0,h,2) for x in range(0,w,2)]
assert all(400<v<2000 for v in values), 'Unexpected/no-data elevations'
root=Path(__file__).resolve().parents[1]
(root/'public/assets/jasna-local-dem.bin').write_bytes(struct.pack('<'+'f'*len(values),*values))
meta={'width':(w+1)//2,'height':(h+1)//2,'minX':(-.01+.02/w*.5)*76600*.65,'maxX':(-.01+.02/w*(w-1.5))*76600*.65,'minZ':(-.01+.02/h*.5)*111200*.65,'maxZ':(-.01+.02/h*(h-1.5))*111200*.65,'source':'GURS GeoHub TEMELJNI_RASTRI/DMR1','sourcePixelMetres':1,'runtimeSampleMetres':2,'encoding':'float32-le absolute metres'}
(root/'src/world/local-dem.json').write_text(json.dumps(meta))
print(meta);print('Lake centre',im.getpixel((766,1112)))
