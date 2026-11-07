import {canWalk} from './geography';
export type Obstacle={x:number;z:number;r:number};
/** The player and development walkthrough use identical collision and sliding rules. */
export function moveOnGround(p:{x:number;z:number},dx:number,dz:number,obstacles:readonly Obstacle[]){
 const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.08));
 const allowed=(x:number,z:number)=>canWalk(x,z)&&!obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.3);
 for(let i=0;i<count;i++){if(allowed(p.x+dx/count,p.z))p.x+=dx/count;if(allowed(p.x,p.z+dz/count))p.z+=dz/count;}
 return p;
}
