import {beforeAll,afterAll,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {lakeBedHeight} from '../src/world/geography';
import {loadTerrain,elevation,terrainHeight,WATER_DATUM} from '../src/world/terrain';
beforeAll(async()=>{vi.stubGlobal('fetch',async(path:string)=>{const b=readFileSync('public'+path);return{ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}});await loadTerrain();});
afterAll(()=>vi.unstubAllGlobals());
it('retains surveyed village elevation rather than flattening it to the shore',()=>{expect(elevation(36,-113)).toBeGreaterThan(854);expect(elevation(36,-113)).toBeLessThan(860);expect(terrainHeight(36,-113)-terrainHeight(18,-60)).toBeGreaterThan(12);});
it('does not modify elevations outside the narrow lake bank',()=>{for(const [x,z] of [[160,-160],[-160,-240],[240,200],[1200,1800]])expect(terrainHeight(x,z)).toBeCloseTo((elevation(x,z)-WATER_DATUM)*.65,5);});
it('uses a stable bank and a submerged lake bed without NaNs at dataset edges',()=>{expect(terrainHeight(0,-25)).toBe(lakeBedHeight(0,-25));for(const [x,z] of [[-498,0],[497,0],[0,-723],[0,722],[0,0]])expect(Number.isFinite(terrainHeight(x,z))).toBe(true);});
it('joins local and regional elevation continuously',()=>{for(const x of [-497.575,496.925])expect(Math.abs(elevation(x-.001,100)-elevation(x+.001,100))).toBeLessThan(.1);});

it('preserves actual terrain around building recesses and does not flatten its yard',()=>{for(const [x,z] of [[-6.23,-79.45],[-17,-76],[54.43,-46.42]])expect(terrainHeight(x,z)).toBeCloseTo((elevation(x,z)-WATER_DATUM)*.65,6);});
it('samples official mountain elevation and remains finite across fallback boundaries',()=>{expect(elevation(0,4000)).toBeGreaterThan(1000);for(const x of [-5158.134,-5158.133,5292.566,5292.567])expect(Number.isFinite(elevation(x,4000))).toBe(true);expect(Math.abs(elevation(-5158.134,4000)-elevation(-5158.133,4000))).toBeLessThan(.1);});
