import pierData from './piers.json';
import settlement from './settlement.json';
import features from './geography.json';
export type Point = readonly [number, number];
export const shoreline: Point[] = features.find(f => f.id === '36736687')!.points.map(p => [p[0], p[1]]);
export const streams = features.filter(f => f.tags.waterway && !f.tags.tunnel);
export function inPolygon(x: number, z: number, polygon: readonly Point[] = shoreline) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, zi] = polygon[i], [xj, zj] = polygon[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
export function distanceToPolygon(x: number, z: number, polygon: readonly Point[]) {
  let distance = Infinity;
  for (let i = 0; i < polygon.length; i++) {
    const [ax, az] = polygon[i], [bx, bz] = polygon[(i+1)%polygon.length];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / Math.max(1e-12, dx * dx + dz * dz)));
    distance = Math.min(distance, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return distance;
}
export const distanceToShore=(x:number,z:number)=>distanceToPolygon(x,z,shoreline);
export interface WaterBody {id:string; polygon:readonly Point[]; height:number; evidence:{outline:string;level:string;status:'estimated'}}
// Cut at the mapped neck under the footbridge, using existing opposite shore vertices.
// This partitions the original polygon exactly: no fabricated dam or measured level difference.
const westNeck=23,eastNeck=53;
export const waterBodies:WaterBody[]=[
 {id:'north',polygon:[...shoreline.slice(0,westNeck+1),...shoreline.slice(eastNeck)],height:.04,evidence:{outline:'OSM way 36736687; split at neck vertices 23/53',level:'Equal levels retained; no surveyed level difference available',status:'estimated'}},
 {id:'south',polygon:shoreline.slice(westNeck,eastNeck+1),height:.04,evidence:{outline:'OSM way 36736687; split at neck vertices 23/53',level:'Equal levels retained; no surveyed level difference available',status:'estimated'}},
];
export function waterBodyAt(x:number,z:number){if(!inPolygon(x,z))return undefined;return waterBodies.find(b=>inPolygon(x,z,b.polygon))??waterBodies[0];}
export const waterHeight=(x:number,z:number)=>waterBodyAt(x,z)?.height;
/** Estimated bathymetry only; never used as measured terrain evidence. */
export function lakeBedHeight(x:number,z:number){const body=waterBodyAt(x,z);return body?body.height-.22-Math.min(1,distanceToShore(x,z)/9)*2.1:undefined;}
export const piers=pierData.piers;
// One footprint for rendering, walking and fishing; OSM way 432833101.
const connectingRoute=settlement.roads.find(r=>r.id==='432833101')!;
const [bridgeStart,bridgeEnd]=[connectingRoute.points[0],connectingRoute.points.at(-1)!];
export const connectingBridge={id:'connecting-bridge',x:(bridgeStart[0]+bridgeEnd[0])/2,z:(bridgeStart[1]+bridgeEnd[1])/2,w:Math.hypot(bridgeEnd[0]-bridgeStart[0],bridgeEnd[1]-bridgeStart[1]),d:1.35,rotation:Math.atan2(bridgeStart[1]-bridgeEnd[1],bridgeEnd[0]-bridgeStart[0]),height:.63,floating:false};
export const walkableDecks=[...piers,connectingBridge];
export function pierAt(x:number,z:number){return walkableDecks.find(p=>{const dx=x-p.x,dz=z-p.z,c=Math.cos(p.rotation),s=Math.sin(p.rotation);return Math.abs(dx*c-dz*s)<p.w/2&&Math.abs(dx*s+dz*c)<p.d/2;});}
export const onPier=(x:number,z:number)=>pierAt(x,z)!==undefined;
export function pierApproachAt(x:number,z:number){for(const p of walkableDecks){const dx=x-p.x,dz=z-p.z;if(Math.abs(dx)>p.w/2+p.d/2+.8||Math.abs(dz)>p.w/2+p.d/2+.8)continue;const c=Math.cos(p.rotation),s=Math.sin(p.rotation),distance=Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-p.w/2),Math.max(0,Math.abs(dx*s+dz*c)-p.d/2));if(distance<.8)return {pier:p,distance};}return undefined;}
export function isWater(x: number, z: number) { return waterBodyAt(x,z)!==undefined && !onPier(x, z); }
export function canWalk(x: number, z: number) {
  return x > -160 && x < 195 && z > -215 && z < 155 && !buildingAt(x,z,.35) && (onPier(x, z) || (!inPolygon(x, z) && (distanceToShore(x, z) > .65 || !!pierApproachAt(x,z))));
}

export const detailedBuildingIds=new Set(['1248219231','1085623381','1085623382','1248219271']);
export function buildingAt(x:number,z:number,margin=0){return settlement.buildings.some(b=>{if(b.id==='1119175864'||b.tags.building==='roof')return false;if(Math.hypot(x-b.x,z-b.z)>b.width+b.depth+margin)return false;
 if(detailedBuildingIds.has(b.id)){const polygon=b.points.map(p=>[p[0],p[1]] as Point);return inPolygon(x,z,polygon)||(margin>0&&distanceToPolygon(x,z,polygon)<margin);}
 const dx=x-b.x,dz=z-b.z,c=Math.cos(b.rotation),s=Math.sin(b.rotation);return Math.abs(dx*c-dz*s)<b.width/2+margin&&Math.abs(dx*s+dz*c)<b.depth/2+margin;});}
export function roadDistance(x:number,z:number){let distance=Infinity;for(const road of settlement.roads){for(let i=1;i<road.points.length;i++){const a=road.points[i-1],b=road.points[i],dx=b[0]-a[0],dz=b[1]-a[1];const l=dx*dx+dz*dz;if(l<.001)continue;const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l));distance=Math.min(distance,Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz));}}return distance;}
