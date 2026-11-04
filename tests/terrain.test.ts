import {beforeAll,afterAll,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {loadTerrain,elevation,terrainHeight,WATER_DATUM} from '../src/world/terrain';
beforeAll(async()=>{vi.stubGlobal('fetch',async(path:string)=>{const b=readFileSync('public'+path);return{ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}});await loadTerrain();});
afterAll(()=>vi.unstubAllGlobals());
it('retains surveyed village elevation rather than flattening it to the shore',()=>{expect(elevation(36,-113)).toBeGreaterThan(854);expect(elevation(36,-113)).toBeLessThan(860);expect(terrainHeight(36,-113)-terrainHeight(18,-60)).toBeGreaterThan(12);});
it('does not modify elevations outside the narrow lake bank',()=>{for(const [x,z] of [[160,-160],[-160,-240],[240,200],[1200,1800]])expect(terrainHeight(x,z)).toBeCloseTo((elevation(x,z)-WATER_DATUM)*.65,5);});
it('uses a stable bank and a submerged lake bed without NaNs at dataset edges',()=>{expect(terrainHeight(0,-25)).toBe(-.75);for(const [x,z] of [[-498,0],[497,0],[0,-723],[0,722],[0,0]])expect(Number.isFinite(terrainHeight(x,z))).toBe(true);});
it('joins local and regional elevation continuously',()=>{for(const x of [-497.575,496.925])expect(Math.abs(elevation(x-.001,100)-elevation(x+.001,100))).toBeLessThan(.1);});
