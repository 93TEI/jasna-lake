import {CatmullRomCurve3, Vector3, CanvasTexture, LinearFilter, LinearMipmapLinearFilter} from 'three';
import settlement from './settlement.json';
import {streams} from './geography';
import {terrainHeight} from './terrain';
export type RoadPoint=readonly [number,number];
export function smoothRoad(input:readonly RoadPoint[],spacing=.35,maxDeviation=.65):RoadPoint[]{
 const points=input.filter((p,i)=>i===0||Math.hypot(p[0]-input[i-1][0],p[1]-input[i-1][1])>.001);
 if(points.length<2)return points;
 const curve=new CatmullRomCurve3(points.map(p=>new Vector3(p[0],0,p[1])),false,'centripetal');const out:RoadPoint[]=[];
 for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],count=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/spacing));
  for(let j=0;j<count;j++){const t=j/count,v=curve.getPoint((i+t)/(points.length-1)),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,dx=v.x-x,dz=v.z-z,len=Math.hypot(dx,dz),limit=Math.min(1,maxDeviation/Math.max(len,.0001));out.push([x+dx*limit,z+dz*limit]);}
 }out.push(points.at(-1)!);return out;
}
export const roadWidth=(kind:string)=>kind==='secondary'?4.6:kind==='residential'?3.5:kind==='service'?2.3:1.35;
const paved=(kind:string)=>['secondary','residential','unclassified'].includes(kind);
/** RGB encodes asphalt, gravel, edging. Alpha covers the ground; white marks paint.
 * The whole network is composited before upload, so junctions have no internal kerbs.
 * Roads share the ground's depth and triangles: no competing surfaces or z-fighting.
 */
export function roadMask(){
 const c=document.createElement('canvas');c.width=innerWidth<760?2048:4096;c.height=Math.round(c.width*630/600);const ctx=c.getContext('2d')!;const scale=c.width/600;ctx.scale(scale,scale);ctx.translate(300,350);ctx.lineCap='round';ctx.lineJoin='round';
 const roads=settlement.roads.filter(r=>r.bridge!=='yes').map(r=>({...r,smoothed:smoothRoad(r.points.map(p=>[p[0],p[1]] as RoadPoint))}));
 function draw(r:typeof roads[number],width:number,color:string,dash:number[]=[]){if(r.smoothed.length<2)return;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();r.smoothed.forEach(([x,z],i)=>i?ctx.lineTo(x,z):ctx.moveTo(x,z));ctx.stroke();}
 for(const r of roads.filter(r=>!paved(r.kind)))draw(r,roadWidth(r.kind),'#00ff00');
 for(const r of roads.filter(r=>paved(r.kind)))draw(r,roadWidth(r.kind)+.32,'#0000ff');
 for(const r of roads.filter(r=>paved(r.kind)))draw(r,roadWidth(r.kind),'#ff0000');
 for(const r of roads.filter(r=>r.kind==='secondary'))draw(r,.09,'#ffffff',[1.5,3.5]);
 const tex=new CanvasTexture(c);tex.flipY=false;tex.minFilter=LinearMipmapLinearFilter;tex.magFilter=LinearFilter;tex.anisotropy=8;return tex;
}

/** Watercourses use the ground's exact triangles, preventing interpenetrating strips.
 * Kept separate from the road mask so roads and bridge landings remain on top.
 */
export function streamMask(){
 const c=document.createElement('canvas');c.width=innerWidth<760?2048:4096;c.height=Math.round(c.width*630/600);const ctx=c.getContext('2d')!;
 ctx.scale(c.width/600,c.height/630);ctx.translate(300,350);ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#fff';
 for(const stream of streams){const points=stream.points.filter(p=>Math.abs(p[0])<290&&p[1]>-340&&p[1]<270);if(points.length<2)continue;ctx.lineWidth=stream.tags.waterway==='river'?5.2:1.4;ctx.beginPath();points.forEach(([x,z],i)=>i?ctx.lineTo(x,z):ctx.moveTo(x,z));ctx.stroke();}
 const texture=new CanvasTexture(c);texture.flipY=false;texture.minFilter=LinearMipmapLinearFilter;texture.magFilter=LinearFilter;texture.anisotropy=8;return texture;
}

/** Identical smoothed centerline and height profile for rendered decks and walking. */
export const bridgeRoutes=settlement.roads.filter(r=>r.bridge==='yes').map(r=>({...r,smoothed:smoothRoad(r.points.map(p=>[p[0],p[1]] as RoadPoint))}));
export function bridgeDeckHeight(r:typeof bridgeRoutes[number],index:number){const points=r.smoothed,first=points[0],last=points.at(-1)!;let length=0,travelled=0;for(let i=1;i<points.length;i++){const d=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);length+=d;if(i<=index)travelled+=d;}const t=length?travelled/length:0,linear=terrainHeight(...first)*(1-t)+terrainHeight(...last)*t+.06;
 if(index===0||index===points.length-1)return linear;
 const p=points[index],a=points[index-1],b=points[index+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,half=roadWidth(r.kind)/2;
 return Math.max(linear,...[-1,0,1].map(side=>terrainHeight(p[0]-dz/len*half*side,p[1]+dx/len*half*side)+.09));}
export function bridgeHeight(x:number,z:number):number|undefined{
 let nearest=Infinity,result:number|undefined;
 for(const r of bridgeRoutes){const points=r.smoothed,width=roadWidth(r.kind);for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=dx*dx+dz*dz;if(length<.000001)continue;const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/length));const distance=Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);if(distance>width/2+.8||distance>=nearest)continue;nearest=distance;const deck=bridgeDeckHeight(r,i-1)*(1-t)+bridgeDeckHeight(r,i)*t,blend=Math.max(0,Math.min(1,(width/2+.8-distance)/.8));result=terrainHeight(x,z)*(1-blend)+deck*blend;}}
 return result;
}
