import {it,expect} from 'vitest';
import {bankGeometry} from '../src/world/shore-surface';
it('closes raised shoreline approaches at ground edge subdivisions, not only map corners',()=>{
 const ring=[[0,0],[8,0],[8,8],[0,8]] as const,inner=[[1,-1,1],[7,-1,1],[7,-1,7],[1,-1,7]];
 const height=(x:number,z:number)=>.32+.3*Math.max(0,1-Math.abs(x-4))*(z===0?1:0);
 const g=bankGeometry(ring,inner,height),p=g.attributes.position;let raised=false;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);expect(Number.isFinite(x+y+z)).toBe(true);if(z===0){expect(y).toBeCloseTo(height(x,z)+.015,6);if(x===4){expect(y).toBeCloseTo(.635,6);raised=true;}}}expect(raised).toBe(true);g.dispose();
});
