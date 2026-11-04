import {CatmullRomCurve3, Vector3, CanvasTexture, LinearFilter, LinearMipmapLinearFilter} from 'three';
import settlement from './settlement.json';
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
 const roads=settlement.roads.map(r=>({...r,smoothed:smoothRoad(r.points.map(p=>[p[0],p[1]] as RoadPoint))}));
 function draw(r:typeof roads[number],width:number,color:string,dash:number[]=[]){if(r.smoothed.length<2)return;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();r.smoothed.forEach(([x,z],i)=>i?ctx.lineTo(x,z):ctx.moveTo(x,z));ctx.stroke();}
 for(const r of roads.filter(r=>!paved(r.kind)))draw(r,roadWidth(r.kind),'#00ff00');
 for(const r of roads.filter(r=>paved(r.kind)))draw(r,roadWidth(r.kind)+.32,'#0000ff');
 for(const r of roads.filter(r=>paved(r.kind)))draw(r,roadWidth(r.kind),'#ff0000');
 for(const r of roads.filter(r=>r.kind==='secondary'))draw(r,.09,'#ffffff',[1.5,3.5]);
 const tex=new CanvasTexture(c);tex.flipY=false;tex.minFilter=LinearMipmapLinearFilter;tex.magFilter=LinearFilter;tex.anisotropy=8;return tex;
}

/** Elevation of mapped bridge decks, shared with avatar grounding. */
export function bridgeHeight(x:number,z:number):number|undefined{
 for(const r of settlement.roads){if(r.bridge!=='yes'||r.points.length<2)continue;const width=r.kind==='secondary'?4.6:1.35;
 for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=dx*dx+dz*dz;if(length<.001)continue;const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/length));if(Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)>width/2)continue;const first=r.points[0],last=r.points.at(-1)!;return Math.max(terrainHeight(first[0],first[1]),terrainHeight(last[0],last[1]))+.15;}}
}
