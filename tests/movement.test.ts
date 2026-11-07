import {it,expect} from 'vitest';
import {moveOnGround} from '../src/world/movement';
import {canWalk} from '../src/world/geography';
it('stops a long movement at the actual shoreline instead of tunnelling across it',()=>{
 const p={x:18,z:-60};expect(canWalk(p.x,p.z)).toBe(true);
 moveOnGround(p,0,40,[]);
 expect(canWalk(p.x,p.z)).toBe(true);expect(p.z).toBeLessThan(-50);expect(p.z).toBeGreaterThan(-60);
});
it('keeps facility collision active for both player and walkthrough movement',()=>{
 const p={x:18,z:-60},obstacle={x:18,z:-58,r:.4};
 moveOnGround(p,0,2,[obstacle]);
 expect(Math.hypot(p.x-obstacle.x,p.z-obstacle.z)).toBeGreaterThanOrEqual(.7);
 expect(p.z).toBeGreaterThan(-60);
});
