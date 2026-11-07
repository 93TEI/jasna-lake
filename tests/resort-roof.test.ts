import {it,expect} from 'vitest';
import settlement from '../src/world/settlement.json';
import {createResortRoof,resortRoofWings} from '../src/world/resort-roof';
import {inPolygon,distanceToPolygon,type Point} from '../src/world/geography';
it('keeps both roof wings on the concave footprint and preserves its projected area',()=>{const outline=settlement.buildings.find(b=>b.id==='1248219231')!.points.map(p=>[p[0],p[1]] as Point),{roofs,wall}=createResortRoof(outline,5,3.2);let area=0;
 for(const roof of roofs){const p=roof.attributes.position,index=roof.index!;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);expect(inPolygon(x,z,outline)||distanceToPolygon(x,z,outline)<.00001).toBe(true);expect(p.getY(i)).toBeGreaterThanOrEqual(5);expect(p.getY(i)).toBeLessThanOrEqual(8.20001);}for(let i=0;i<index.count;i+=3){const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);area+=Math.abs((p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))-(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a)))/2;}}
 const footprint=Math.abs(outline.reduce((sum,a,i)=>{const b=outline[(i+1)%outline.length];return sum+a[0]*b[1]-b[0]*a[1]},0))/2;expect(area).toBeCloseTo(footprint,3);expect(wall.attributes.position.count).toBeGreaterThan(0);for(const wing of resortRoofWings)expect(wing.front[1]).toBeGreaterThan(wing.back[1]);
});
