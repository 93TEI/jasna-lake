import {beforeAll,afterAll,it,expect,vi} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {loadTerrain,terrainHeight} from '../src/world/terrain';
import {canWalk,onPier,piers,walkableDecks,waterHeight} from '../src/world/geography';
import {walkingHeight,inspectWalkSegment} from '../src/world/walking';
import {bridgeHeight,bridgeRoutes,bridgeDeckHeight} from '../src/world/roads';
beforeAll(async()=>{vi.stubGlobal('fetch',async(path:string)=>{const b=readFileSync('public'+path);return{ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}});await loadTerrain();});
afterAll(()=>vi.unstubAllGlobals());
mkdirSync('docs/calibration',{recursive:true});
it('connects shore loop and village entrance on the walkable map; records terrain steps for review',()=>{
 const step=1.5,minX=-80,minZ=-150,w=110,h=190;
 const pos=(i:number)=>[minX+i%w*step,minZ+Math.floor(i/w)*step] as const;
 const valid=Array.from({length:w*h},(_,i)=>canWalk(...pos(i)));
 const checkpoints=[[18,-60],[-52,-30],[-46,10],[-28,43],[-3,94],[29,122],[64,62],[55,25],[49,-12],[29,-49],[36,-113],[-6,-62],[18,-60]];
 const nearest=([x,z]:number[])=>{let best=-1,d=Infinity;for(let i=0;i<valid.length;i++){if(!valid[i])continue;const p=pos(i),dist=Math.hypot(x-p[0],z-p[1]);if(dist<d){d=dist;best=i;}}expect(d).toBeLessThan(8);return best;};
 const legs=[];for(let k=1;k<checkpoints.length;k++){const start=nearest(checkpoints[k-1]),end=nearest(checkpoints[k]),previous=new Int32Array(valid.length).fill(-1),queue=[start];previous[start]=start;for(let q=0;q<queue.length&&previous[end]===-1;q++){const i=queue[q];for(const j of [i-w,i+w,i%w>0?i-1:-1,i%w<w-1?i+1:-1])if(j>=0&&j<valid.length&&valid[j]&&previous[j]===-1){previous[j]=i;queue.push(j);}}expect(previous[end],`route ${k}`).not.toBe(-1);const path:number[]=[];for(let i=end;i!==start;i=previous[i])path.push(i);path.push(start);path.reverse();const height=(i:number)=>{const [x,z]=pos(i);return walkingHeight(x,z);};let maxStep=0;for(let i=1;i<path.length;i++)maxStep=Math.max(maxStep,Math.abs(height(path[i])-height(path[i-1])));legs.push({from:checkpoints[k-1],to:checkpoints[k],distanceWorld:(path.length-1)*step,maxHeightChangePer1_5WorldUnits:maxStep,path:path.map(pos)});}
 writeFileSync('docs/walkthrough-audit.json',JSON.stringify({method:'1.5 world-unit grid BFS; map collision only',limitation:'Not a full visual walkthrough; tree/facility obstacles, wall appearance and slope traversability require visual review',legs},null,2));
});
it('keeps bridge profile endpoint heights aligned and uses the same height for walking',()=>{for(const r of bridgeRoutes){if(!r.smoothed.length)continue;expect(bridgeDeckHeight(r,0)).toBeCloseTo(terrainHeight(...r.smoothed[0])+.06,6);expect(bridgeDeckHeight(r,r.smoothed.length-1)).toBeCloseTo(terrainHeight(...r.smoothed.at(-1)!)+.06,6);for(const i of [0,Math.floor(r.smoothed.length/2),r.smoothed.length-1]){const p=r.smoothed[i];expect(bridgeHeight(...p)).toBeCloseTo(bridgeDeckHeight(r,i),3);}}});
it('keeps relocated piers walkable and above their water surface',()=>{for(const p of piers){expect(canWalk(p.x,p.z)).toBe(true);expect(waterHeight(p.x,p.z)).toBeLessThan(.63);}});

it('checks every land-side dock boundary at 5cm substeps, including the central platform and connecting bridge',()=>{
 const audit=[];
 for(const p of walkableDecks){const c=Math.cos(p.rotation),s=Math.sin(p.rotation),point=(x:number,z:number)=>({x:p.x+x*c+z*s,z:p.z-x*s+z*c});for(const axis of ['x','z'])for(const sign of [-1,1])for(let t=-.4;t<=.4;t+=.2){const a=axis==='x'?point(sign*(p.w/2-.1),t*p.d):point(t*p.w,sign*(p.d/2-.1)),b=axis==='x'?point(sign*(p.w/2+.75),t*p.d):point(t*p.w,sign*(p.d/2+.75));if(!canWalk(b.x,b.z))continue;const segment=inspectWalkSegment(a,b);audit.push({id:p.id,...segment});expect(segment.possibleArtificialJump,JSON.stringify({id:p.id,a,b,segment})).toBe(false);}}
 expect(new Set(audit.map(a=>a.id)).size).toBe(4);writeFileSync('docs/dock-access-audit.json',JSON.stringify({method:'All four deck rectangles; land-side boundary samples, <=5cm height substeps',samples:audit},null,2));
});
