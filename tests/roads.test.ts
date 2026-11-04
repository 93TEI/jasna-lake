import {it,expect} from 'vitest';
import {smoothRoad} from '../src/world/roads';
it('rounds a bend while preserving mapped endpoints and limiting displacement',()=>{const p=smoothRoad([[0,0],[10,0],[10,10]]);expect(p[0]).toEqual([0,0]);expect(p.at(-1)).toEqual([10,10]);expect(p.some(([x,z])=>x<10&&z<-.01)).toBe(true);for(const [x,z] of p){const distance=Math.min(Math.hypot(x-Math.max(0,Math.min(10,x)),z),Math.hypot(x-10,z-Math.max(0,Math.min(10,z))));expect(distance).toBeLessThanOrEqual(.651);}});
it('handles repeated map nodes without invalid segments and preserves straight roads',()=>{const p=smoothRoad([[0,0],[0,0],[10,0],[10,0]]);expect(p.every(([x,z])=>Number.isFinite(x)&&z===0)).toBe(true);expect(p.at(-1)).toEqual([10,0]);});
it('preserves shared junction coordinates between separately mapped ways',()=>{const a=smoothRoad([[-10,0],[0,0],[5,5]]),b=smoothRoad([[0,-10],[0,0]]);expect(a.some(p=>p[0]===0&&p[1]===0)).toBe(true);expect(b.at(-1)).toEqual([0,0]);});
