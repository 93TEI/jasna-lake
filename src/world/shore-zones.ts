import source from './shore-zones.json';
import {inPolygon,type Point} from './geography';
export const shoreZones=source;
export function shoreMaterialAt(x:number,z:number){for(const zone of source.zones){if(inPolygon(x,z,zone.polygon as [number,number][]))return zone.material;}return 'grass';}
export const shorePolygons=source.zones.map(z=>({...z,polygon:z.polygon.map(p=>[p[0],p[1]] as Point)}));
