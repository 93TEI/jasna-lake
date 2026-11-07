import {pierAt,pierApproachAt,inPolygon,canWalk,roadDistance} from './geography';
import {terrainHeight,elevation} from './terrain';
import {altitudeToWorld} from './coordinates';
import {bridgeHeight} from './roads';
export type WalkPoint={x:number;z:number};
export function walkingSurface(x:number,z:number){const pier=pierAt(x,z);if(pier)return {height:pier.height,kind:'pier' as const};const approach=pierApproachAt(x,z);if(approach&&!inPolygon(x,z)){const t=approach.distance/.8;return {height:approach.pier.height*(1-t)+terrainHeight(x,z)*t,kind:'pier-approach' as const};}const bridge=bridgeHeight(x,z);return bridge!==undefined?{height:bridge,kind:'bridge' as const}:{height:terrainHeight(x,z),kind:'terrain' as const};}
export const walkingHeight=(x:number,z:number)=>walkingSurface(x,z).height;
export function inspectWalkSegment(from:WalkPoint,to:WalkPoint){
 const distance=Math.hypot(to.x-from.x,to.z-from.z),count=Math.max(1,Math.ceil(distance/.05));
 const first=walkingSurface(from.x,from.z),last=walkingSurface(to.x,to.z),raw=(p:WalkPoint)=>altitudeToWorld(elevation(p.x,p.z));
 const rawStart=raw(from),rawEnd=raw(to);let previous=first.height,previousRaw=rawStart,maxSubstep=0,maxRawSubstep=0,maxAddedSubstep=0;
 for(let i=1;i<=count;i++){const t=i/count,p={x:from.x+(to.x-from.x)*t,z:from.z+(to.z-from.z)*t},height=walkingHeight(p.x,p.z),survey=raw(p);maxSubstep=Math.max(maxSubstep,Math.abs(height-previous));maxRawSubstep=Math.max(maxRawSubstep,Math.abs(survey-previousRaw));maxAddedSubstep=Math.max(maxAddedSubstep,Math.abs((height-previous)-(survey-previousRaw)));previous=height;previousRaw=survey;}
 const correctionDelta=(last.height-first.height)-(rawEnd-rawStart);
 const classification=first.kind!==last.kind||first.kind!=='terrain'?'constructed-surface':Math.abs(correctionDelta)>.05?'shore-reconciliation':'dem-slope';
 return {from,to,distance,delta:Math.abs(last.height-first.height),rawDelta:Math.abs(rawEnd-rawStart),correctionDelta,grade:distance?Math.abs(last.height-first.height)/distance:0,classification,substepDistance:distance/count,maxSubstep,maxRawSubstep,maxAddedSubstep,possibleArtificialJump:maxAddedSubstep>.12};
}
export const walkCheckpoints:WalkPoint[]=[[18,-60],[-52,-30],[-46,10],[-28,43],[-3,94],[29,122],[64,62],[55,25],[49,-12],[29,-49],[36,-113],[-6,-62],[18,-60]].map(([x,z])=>({x,z}));
type Obstacle=WalkPoint&{r:number};
/** Inspection follows mapped paths and moderate grades instead of shortest cuts across lawns.
 * Ground samples are unchanged. Edges are checked between grid nodes against obstacles.
 */
export function planWalkthrough(obstacles:readonly Obstacle[]=[]){
 const step=1.5,width=110,height=190,position=(id:number)=>({x:-80+id%width*step,z:-150+Math.floor(id/width)*step});
 const allowed=(p:WalkPoint)=>canWalk(p.x,p.z)&&!obstacles.some(o=>Math.hypot(p.x-o.x,p.z-o.z)<o.r+.3);
 const points=Array.from({length:width*height},(_,i)=>position(i)),valid=points.map(allowed),heights=points.map((p,i)=>valid[i]?walkingHeight(p.x,p.z):NaN),cost=points.map((p,i)=>valid[i]?1+Math.min(4,roadDistance(p.x,p.z)/2):Infinity);
 const neighbors=new Map<number,{id:number;cost:number}[]>();
 const adjacent=(id:number)=>{const cached=neighbors.get(id);if(cached)return cached;const out:{id:number;cost:number}[]=[];for(const next of [id-width,id+width,id%width>0?id-1:-1,id%width<width-1?id+1:-1]){if(next<0||next>=points.length||!valid[next])continue;const a=points[id],b=points[next];let clear=true;for(let i=1;i<5;i++)if(!allowed({x:a.x+(b.x-a.x)*i/5,z:a.z+(b.z-a.z)*i/5})){clear=false;break;}if(clear){const grade=Math.abs(heights[id]-heights[next])/step;out.push({id:next,cost:(cost[id]+cost[next])/2+grade*grade*18});}}neighbors.set(id,out);return out;};
 const nearest=(p:WalkPoint)=>{let best=-1,distance=Infinity;points.forEach((v,i)=>{if(!valid[i])return;const d=Math.hypot(v.x-p.x,v.z-p.z);if(d<distance){distance=d;best=i;}});return {id:best,distance};};
 const route:(WalkPoint&{leg:number})[]=[],failures:number[]=[],snaps:{leg:number;distance:number}[]=[];
 for(let leg=1;leg<walkCheckpoints.length;leg++){
  const start=nearest(walkCheckpoints[leg-1]),end=nearest(walkCheckpoints[leg]);snaps.push({leg,distance:Math.max(start.distance,end.distance)});if(start.id<0||end.id<0||start.distance>8||end.distance>8){failures.push(leg);continue;}
  const previous=new Int32Array(points.length).fill(-1),distance=new Float64Array(points.length).fill(Infinity),heap:{id:number;priority:number;cost:number}[]=[];
  function push(entry:typeof heap[number]){heap.push(entry);let i=heap.length-1;while(i){const parent=(i-1)>>1;if(heap[parent].priority<=entry.priority)break;heap[i]=heap[parent];i=parent;}heap[i]=entry;}
  function pop(){const first=heap[0],last=heap.pop()!;if(heap.length){let i=0;while(i*2+1<heap.length){let child=i*2+1;if(child+1<heap.length&&heap[child+1].priority<heap[child].priority)child++;if(heap[child].priority>=last.priority)break;heap[i]=heap[child];i=child;}heap[i]=last;}return first;}
  const heuristic=(id:number)=>(Math.abs(points[id].x-points[end.id].x)+Math.abs(points[id].z-points[end.id].z))/step;
  distance[start.id]=0;previous[start.id]=start.id;push({id:start.id,priority:heuristic(start.id),cost:0});
  while(heap.length){const entry=pop();if(entry.cost!==distance[entry.id])continue;if(entry.id===end.id)break;for(const next of adjacent(entry.id)){const value=entry.cost+next.cost;if(value>=distance[next.id])continue;distance[next.id]=value;previous[next.id]=entry.id;push({id:next.id,priority:value+heuristic(next.id),cost:value});}}
  if(previous[end.id]===-1){failures.push(leg);continue;}const path:number[]=[];for(let i=end.id;i!==start.id;i=previous[i])path.push(i);path.push(start.id);for(const id of path.reverse()){const p={...points[id],leg};if(route.length&&route.at(-1)!.x===p.x&&route.at(-1)!.z===p.z)continue;route.push(p);}
 }
 const segments=route.slice(1).map((p,i)=>({leg:p.leg,...inspectWalkSegment(route[i],p)}));
 const steepSteps=segments.filter(s=>s.delta>.5||s.possibleArtificialJump);
 const surfaceAudit={segmentsChecked:segments.length,substepLimit:.05,possibleArtificialJumps:segments.filter(s=>s.possibleArtificialJump),maxAddedSubstep:Math.max(0,...segments.map(s=>s.maxAddedSubstep))};
 return {route,surfaceAudit,routeFailures:failures,snaps,steepSteps,method:'A*; mapped-path proximity and slope cost; sub-grid obstacle checks'};
}
