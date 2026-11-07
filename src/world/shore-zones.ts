import source from './shore-zones.json';
import {inPolygon,type Point} from './geography';
export const shoreZones=source;
const bounds=source.zones.map(z=>({minX:Math.min(...z.polygon.map(p=>p[0])),maxX:Math.max(...z.polygon.map(p=>p[0])),minZ:Math.min(...z.polygon.map(p=>p[1])),maxZ:Math.max(...z.polygon.map(p=>p[1]))}));
export function shoreMaterialAt(x:number,z:number){for(let i=0;i<source.zones.length;i++){const b=bounds[i];if(x<b.minX||x>b.maxX||z<b.minZ||z>b.maxZ)continue;const zone=source.zones[i];if(inPolygon(x,z,zone.polygon as [number,number][]))return zone.material;}return 'grass';}
export const shorePolygons=source.zones.map(z=>({...z,polygon:z.polygon.map(p=>[p[0],p[1]] as Point)}));
