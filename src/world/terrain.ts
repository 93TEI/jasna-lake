import * as T from 'three';
import meta from './dem.json';
import localMeta from './local-dem.json';
import mountainMeta from './mountain-dem.json';
import { distanceToShore, inPolygon, lakeBedHeight } from './geography';
import { assetTexture } from './environment';
let data:Uint16Array;let localData:Float32Array;let mountainData:Float32Array|undefined;let mountainCoverage:Uint8Array|undefined;
export const terrainCoverage={mountainLoaded:false,missingPolicy:'Mapzen fallback'};
import { altitudeToWorld } from './coordinates';
export { WATER_DATUM } from './coordinates';
export async function loadTerrain(){const response=await fetch('/assets/jasna-dem.bin');if(!response.ok)throw new Error('지형 데이터를 불러오지 못했습니다.');data=new Uint16Array(await response.arrayBuffer());if(data.length!==meta.width*meta.height)throw new Error('잘못된 지형 데이터');const local=await fetch('/assets/jasna-local-dem.bin');if(!local.ok)throw new Error('지역 지형 로딩 실패');localData=new Float32Array(await local.arrayBuffer());if(localData.length!==localMeta.width*localMeta.height)throw new Error('지역 지형 크기 오류');try{const r=await fetch('/assets/jasna-mountain-dem.bin');if(r.ok){const values=new Float32Array(await r.arrayBuffer());const mask=await fetch('/assets/jasna-mountain-coverage.bin');if(mask.ok){const coverage=new Uint8Array(await mask.arrayBuffer());if(values.length===mountainMeta.width*mountainMeta.height&&coverage.length===values.length){mountainData=values;mountainCoverage=coverage;terrainCoverage.mountainLoaded=true;}}}}catch{terrainCoverage.mountainLoaded=false;}}
function coarseElevation(x:number,z:number){
  const u=T.MathUtils.clamp((x-meta.minX)/(meta.maxX-meta.minX)*(meta.width-1),0,meta.width-1.001),v=T.MathUtils.clamp((z-meta.minZ)/(meta.maxZ-meta.minZ)*(meta.height-1),0,meta.height-1.001);
  const ix=Math.floor(u),iz=Math.floor(v),fx=u-ix,fz=v-iz,i=iz*meta.width+ix;
  return T.MathUtils.lerp(T.MathUtils.lerp(data[i],data[i+1],fx),T.MathUtils.lerp(data[i+meta.width],data[i+meta.width+1],fx),fz);
}
function regionalElevation(x:number,z:number){
 const m=mountainMeta,fallback=()=>coarseElevation(x,z);if(!mountainData||!mountainCoverage||x<m.minX||x>m.maxX||z<m.minZ||z>m.maxZ)return fallback();
 const u=(x-m.minX)/(m.maxX-m.minX)*(m.width-1),v=(z-m.minZ)/(m.maxZ-m.minZ)*(m.height-1),ix=Math.min(m.width-2,Math.floor(u)),iz=Math.min(m.height-2,Math.floor(v)),fx=u-ix,fz=v-iz,i=iz*m.width+ix;
 const samples=[mountainData[i],mountainData[i+1],mountainData[i+m.width],mountainData[i+m.width+1]];if(!samples.every(Number.isFinite))return fallback();
 const h=T.MathUtils.lerp(T.MathUtils.lerp(samples[0],samples[1],fx),T.MathUtils.lerp(samples[2],samples[3],fx),fz),edge=Math.min(x-m.minX,m.maxX-x,z-m.minZ,m.maxZ-z);const coverage=T.MathUtils.lerp(T.MathUtils.lerp(mountainCoverage[i],mountainCoverage[i+1],fx),T.MathUtils.lerp(mountainCoverage[i+m.width],mountainCoverage[i+m.width+1],fx),fz)/16;return T.MathUtils.lerp(fallback(),h,T.MathUtils.smoothstep(edge,0,100)*T.MathUtils.smoothstep(coverage,1/16,1));
}
export function elevation(x:number,z:number){
 const m=localMeta;if(x<m.minX||x>m.maxX||z<m.minZ||z>m.maxZ)return regionalElevation(x,z);
 const u=(x-m.minX)/(m.maxX-m.minX)*(m.width-1),v=(z-m.minZ)/(m.maxZ-m.minZ)*(m.height-1);
 const ix=Math.min(m.width-2,Math.floor(u)),iz=Math.min(m.height-2,Math.floor(v)),fx=u-ix,fz=v-iz,i=iz*m.width+ix;
 const h=T.MathUtils.lerp(T.MathUtils.lerp(localData[i],localData[i+1],fx),T.MathUtils.lerp(localData[i+m.width],localData[i+m.width+1],fx),fz);
 const edge=Math.min(x-m.minX,m.maxX-x,z-m.minZ,m.maxZ-z);return T.MathUtils.lerp(regionalElevation(x,z),h,T.MathUtils.smoothstep(edge,0,45));
}
export function terrainHeight(x:number,z:number){
 const real=altitudeToWorld(elevation(x,z));
 // Only the immediate shoreline reconciles the mapped bank with the single water plane.
 if(x < -80 || x>85 || z < -85 || z>140)return real;
 const d=distanceToShore(x,z);if(d<.03)return .32;if(inPolygon(x,z))return lakeBedHeight(x,z)!;
 return T.MathUtils.lerp(.32,real,T.MathUtils.smoothstep(d,1.2,6));
}
export function buildTerrain(scene:T.Scene){
  // A single conforming rectilinear grid: exact central cutout edges, shared vertices,
  // 8m middle-distance / 16m far-distance spacing. No overlapping DEM/ground strips.
  function axis(min:number,max:number,breaks:number[]){const cuts=[min,...breaks.filter(v=>v>min&&v<max),max].sort((a,b)=>a-b),values:number[]=[];for(let i=1;i<cuts.length;i++){const a=cuts[i-1],b=cuts[i],step=Math.abs((a+b)/2)<1000?5.2:10.4,n=Math.ceil((b-a)/step);for(let j=0;j<n;j++)values.push(a+(b-a)*j/n);}values.push(max);return values;}
  const xs=axis(meta.minX,meta.maxX,[-1000,-300,300,1000]),zs=axis(meta.minZ,meta.maxZ,[-1000,-350,280,1000]),vertices:number[]=[],indices:number[]=[];
  for(const z of zs)for(const x of xs)vertices.push(x,0,z);
  for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){if(xs[i]>=-300&&xs[i+1]<=300&&zs[j]>=-350&&zs[j+1]<=280)continue;const a=j*xs.length+i,b=a+1,c=a+xs.length,d=c+1;indices.push(a,c,b,b,c,d);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(vertices.flatMap((v,i)=>i%3===0?[v,vertices[i+2]]:[]),2));geo.setIndex(indices);
  const p=geo.attributes.position;const cols:number[]=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),h=terrainHeight(x,z);p.setY(i,h);
    const steep=Math.hypot(terrainHeight(x+20,z)-terrainHeight(x-20,z),terrainHeight(x,z+20)-terrainHeight(x,z-20))/40;
    const alpine=T.MathUtils.smoothstep(elevation(x,z),1550,2050),cliff=T.MathUtils.smoothstep(steep,.65,1.5);
    const blend=Math.max(alpine,cliff*.85);const forest=new T.Color('#71806b'),rock=new T.Color('#c9cfc9');const c=forest.lerp(rock,blend);cols.push(c.r,c.g,c.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals();
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,map:assetTexture('rock-diff.jpg',1),normalMap:assetTexture('rock-normal.jpg',1,false),normalScale:new T.Vector2(.7,.7)});
  material.onBeforeCompile=shader=>{
    shader.uniforms.forestMap={value:assetTexture('forest-diff.jpg',1)};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 terrainWorld;varying vec3 terrainNormal;').replace('#include <begin_vertex>','#include <begin_vertex>\nterrainWorld=position;terrainNormal=normal;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 terrainWorld;varying vec3 terrainNormal;uniform sampler2D forestMap;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`vec3 triplanar=pow(abs(normalize(terrainNormal)),vec3(4.));triplanar/=dot(triplanar,vec3(1.));vec3 rock=texture2D(map,terrainWorld.yz*.007).rgb*triplanar.x+texture2D(map,terrainWorld.xz*.007).rgb*triplanar.y+texture2D(map,terrainWorld.xy*.007).rgb*triplanar.z;float gray=dot(rock,vec3(.299,.587,.114));rock=mix(rock,vec3(gray*1.16,gray*1.2,gray*1.22),.85);vec3 forest=texture2D(forestMap,terrainWorld.xz*.06).rgb;float alpine=smoothstep(430.,820.,terrainWorld.y);float cliff=smoothstep(.2,.7,1.-abs(normalize(terrainNormal).y));diffuseColor.rgb*=mix(mix(forest,vec3(dot(forest,vec3(.3,.59,.11)))*vec3(.65,.85,.55),.8),rock*1.05,max(alpine,cliff*.8));`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float determinant=dot(dx,r1);vec3 gradient=sign(determinant)*(dFdx(gray)*r1+dFdy(gray)*r2);normal=normalize(abs(determinant)*normal-gradient*2.8);`);
  };
  // Share vertex/normal buffers, but bound index chunks separately so the camera
  // and reflection passes can cull slopes outside their frusta.
  const stride=96;
  for(let row=0;row<zs.length-1;row+=stride)for(let col=0;col<xs.length-1;col+=stride){
    const ids:number[]=[],bounds=new T.Box3();
    for(let j=row;j<Math.min(row+stride,zs.length-1);j++)for(let i=col;i<Math.min(col+stride,xs.length-1);i++){
      if(xs[i]>=-300&&xs[i+1]<=300&&zs[j]>=-350&&zs[j+1]<=280)continue;
      const a=j*xs.length+i,b=a+1,c=a+xs.length,d=c+1;ids.push(a,c,b,b,c,d);
      for(const id of [a,b,c,d])bounds.expandByPoint(new T.Vector3(p.getX(id),p.getY(id),p.getZ(id)));
    }
    if(!ids.length)continue;
    const chunk=new T.BufferGeometry();for(const [name,attribute] of Object.entries(geo.attributes))chunk.setAttribute(name,attribute);chunk.setIndex(ids);chunk.boundingBox=bounds;chunk.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
    const mesh=new T.Mesh(chunk,material);mesh.receiveShadow=false;mesh.castShadow=false;scene.add(mesh);
  }
}
