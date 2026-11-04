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
export function distanceToShore(x: number, z: number) {
  let distance = Infinity;
  for (let i = 1; i < shoreline.length; i++) {
    const [ax, az] = shoreline[i - 1], [bx, bz] = shoreline[i];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    distance = Math.min(distance, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return distance;
}
export const piers = [{ x: -26, z: -58, w: 4, d: 15 }, { x: 43, z: 53, w: 12, d: 4 }];
export function onPier(x: number, z: number) { return [...piers, { x: 37.15, z: 1.7, w: 9.3, d: 3.4 }].some(p => Math.abs(x - p.x) < p.w / 2 && Math.abs(z - p.z) < p.d / 2); }
export function isWater(x: number, z: number) { return inPolygon(x, z) && !onPier(x, z); }
export function canWalk(x: number, z: number) {
  return x > -160 && x < 195 && z > -215 && z < 155 && !buildingAt(x,z,.35) && (onPier(x, z) || (!inPolygon(x, z) && distanceToShore(x, z) > .65));
}

export function buildingAt(x:number,z:number,margin=0){return settlement.buildings.some(b=>{if(b.id==='1119175864'||b.tags.building==='roof')return false;const dx=x-b.x,dz=z-b.z,c=Math.cos(b.rotation),s=Math.sin(b.rotation);return Math.abs(dx*c-dz*s)<b.width/2+margin&&Math.abs(dx*s+dz*c)<b.depth/2+margin;});}
export function roadDistance(x:number,z:number){let distance=Infinity;for(const road of settlement.roads){for(let i=1;i<road.points.length;i++){const a=road.points[i-1],b=road.points[i],dx=b[0]-a[0],dz=b[1]-a[1];const l=dx*dx+dz*dz;if(l<.001)continue;const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l));distance=Math.min(distance,Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz));}}return distance;}
