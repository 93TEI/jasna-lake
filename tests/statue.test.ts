import {it,expect} from 'vitest';
import {statue} from '../src/world/statue';
import {worldToGeographic} from '../src/world/coordinates';
it('places Zlatorog at the source OSM node on the north-west shore',()=>{
 const coordinate=worldToGeographic(statue.x,statue.z);
 expect(coordinate.longitude).toBeCloseTo(13.7828596,7);
 expect(coordinate.latitude).toBeCloseTo(46.4753115,7);
 expect(statue.x).toBeLessThan(-39);
 expect(statue.z).toBeLessThan(-58);
 expect(Math.hypot(statue.x-11,statue.z+65)/.65).toBeGreaterThan(77);
});
