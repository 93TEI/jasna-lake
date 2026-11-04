import * as T from 'three';
import meta from './dem.json';
import settlement from './settlement.json';
import localMeta from './local-dem.json';
import { distanceToShore, inPolygon } from './geography';
import { assetTexture } from './environment';
let data:Uint16Array;let localData:Float32Array;
export const WATER_DATUM=832.0;
export async function loadTerrain(){const response=await fetch('/assets/jasna-dem.bin');if(!response.ok)throw new Error('지형 데이터를 불러오지 못했습니다.');data=new Uint16Array(await response.arrayBuffer());if(data.length!==meta.width*meta.height)throw new Error('잘못된 지형 데이터');const local=await fetch('/assets/jasna-local-dem.bin');if(!local.ok)throw new Error('지역 지형 로딩 실패');localData=new Float32Array(await local.arrayBuffer());if(localData.length!==localMeta.width*localMeta.height)throw new Error('지역 지형 크기 오류');}
function coarseElevation(x:number,z:number){
  const u=T.MathUtils.clamp((x-meta.minX)/(meta.maxX-meta.minX)*(meta.width-1),0,meta.width-1.001),v=T.MathUtils.clamp((z-meta.minZ)/(meta.maxZ-meta.minZ)*(meta.height-1),0,meta.height-1.001);
  const ix=Math.floor(u),iz=Math.floor(v),fx=u-ix,fz=v-iz,i=iz*meta.width+ix;
  return T.MathUtils.lerp(T.MathUtils.lerp(data[i],data[i+1],fx),T.MathUtils.lerp(data[i+meta.width],data[i+meta.width+1],fx),fz);
}
export function elevation(x:number,z:number){
 const m=localMeta;if(x<m.minX||x>m.maxX||z<m.minZ||z>m.maxZ)return coarseElevation(x,z);
 const u=(x-m.minX)/(m.maxX-m.minX)*(m.width-1),v=(z-m.minZ)/(m.maxZ-m.minZ)*(m.height-1);
 const ix=Math.min(m.width-2,Math.floor(u)),iz=Math.min(m.height-2,Math.floor(v)),fx=u-ix,fz=v-iz,i=iz*m.width+ix;
 const h=T.MathUtils.lerp(T.MathUtils.lerp(localData[i],localData[i+1],fx),T.MathUtils.lerp(localData[i+m.width],localData[i+m.width+1],fx),fz);
 const edge=Math.min(x-m.minX,m.maxX-x,z-m.minZ,m.maxZ-z);return T.MathUtils.lerp(coarseElevation(x,z),h,T.MathUtils.smoothstep(edge,0,45));
}
const pads=settlement.buildings.filter(b=>b.tags.building!=='roof').map(b=>({...b,c:Math.cos(b.rotation),s:Math.sin(b.rotation)}));
export function terrainHeight(x:number,z:number){
 let real=(elevation(x,z)-WATER_DATUM)*meta.scale;
 // Small level building pads avoid terrain intersecting ground-floor rooms. No village-wide flattening.
 if(x>-210&&x<240&&z>-270&&z<200){for(const b of pads){if(Math.abs(x-b.x)>b.width+b.depth||Math.abs(z-b.z)>b.width+b.depth)continue;const dx=x-b.x,dz=z-b.z;const edge=Math.max(Math.abs(dx*b.c-dz*b.s)-b.width/2,Math.abs(dx*b.s+dz*b.c)-b.depth/2);if(edge<1.5){real=T.MathUtils.lerp((elevation(b.x,b.z)-WATER_DATUM)*meta.scale,real,T.MathUtils.smoothstep(edge,0,1.5));break;}}}
 // Only the immediate shoreline reconciles the mapped bank with the single water plane.
 if(x < -80 || x>85 || z < -85 || z>140)return real;
 const d=distanceToShore(x,z);if(d<.03)return .32;if(inPolygon(x,z))return -.75;
 return T.MathUtils.lerp(.32,real,T.MathUtils.smoothstep(d,1.2,6));
}
export function buildTerrain(scene:T.Scene){
  const geo=new T.PlaneGeometry(meta.maxX-meta.minX,meta.maxZ-meta.minZ,meta.width-1,meta.height-1);geo.rotateX(-Math.PI/2);geo.translate((meta.minX+meta.maxX)/2,0,(meta.minZ+meta.maxZ)/2);
  const p=geo.attributes.position;const cols:number[]=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),h=terrainHeight(x,z);p.setY(i,h);
    const steep=Math.hypot(terrainHeight(x+20,z)-terrainHeight(x-20,z),terrainHeight(x,z+20)-terrainHeight(x,z-20))/40;
    const alpine=T.MathUtils.smoothstep(elevation(x,z),1550,2050),cliff=T.MathUtils.smoothstep(steep,.65,1.5);
    const blend=Math.max(alpine,cliff*.85);const forest=new T.Color('#71806b'),rock=new T.Color('#c9cfc9');const c=forest.lerp(rock,blend);cols.push(c.r,c.g,c.b);
  }
  // Exact lake/shore surfaces below own the central patch. Skip DEM triangles there.
  const indices=geo.index!.array,kept:number[]=[];
  for(let i=0;i<indices.length;i+=3){const ids=[indices[i],indices[i+1],indices[i+2]];const cx=ids.reduce((s,id)=>s+p.getX(id),0)/3,cz=ids.reduce((s,id)=>s+p.getZ(id),0)/3;if(Math.abs(cx)<290&&cz>-340&&cz<270)continue;kept.push(...ids);}
  geo.setIndex(kept);geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals();
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,map:assetTexture('rock-diff.jpg',1),normalMap:assetTexture('rock-normal.jpg',1,false),normalScale:new T.Vector2(.7,.7)});
  material.onBeforeCompile=shader=>{
    shader.uniforms.forestMap={value:assetTexture('forest-diff.jpg',1)};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 terrainWorld;varying vec3 terrainNormal;').replace('#include <begin_vertex>','#include <begin_vertex>\nterrainWorld=position;terrainNormal=normal;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 terrainWorld;varying vec3 terrainNormal;uniform sampler2D forestMap;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`vec3 triplanar=pow(abs(normalize(terrainNormal)),vec3(4.));triplanar/=dot(triplanar,vec3(1.));vec3 rock=texture2D(map,terrainWorld.yz*.007).rgb*triplanar.x+texture2D(map,terrainWorld.xz*.007).rgb*triplanar.y+texture2D(map,terrainWorld.xy*.007).rgb*triplanar.z;float gray=dot(rock,vec3(.299,.587,.114));rock=mix(rock,vec3(gray*1.16,gray*1.2,gray*1.22),.85);vec3 forest=texture2D(forestMap,terrainWorld.xz*.06).rgb;float alpine=smoothstep(430.,820.,terrainWorld.y);float cliff=smoothstep(.2,.7,1.-abs(normalize(terrainNormal).y));diffuseColor.rgb*=mix(mix(forest,vec3(dot(forest,vec3(.3,.59,.11)))*vec3(.65,.85,.55),.8),rock*1.05,max(alpine,cliff*.8));`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float determinant=dot(dx,r1);vec3 gradient=sign(determinant)*(dFdx(gray)*r1+dFdy(gray)*r2);normal=normalize(abs(determinant)*normal-gradient*2.8);`);
  };
  const mesh=new T.Mesh(geo,material);mesh.receiveShadow=false;mesh.castShadow=false;scene.add(mesh);
}
