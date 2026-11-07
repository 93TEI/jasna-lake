import {planWalkthrough} from '../world/walking';
import {moveOnGround,type Obstacle} from '../world/movement';
export function setupWalkthrough(obstacles:Obstacle[]){
 if(!new URLSearchParams(location.search).has('walkthrough'))return null;
 const {route,...audit}=planWalkthrough(obstacles);let index=0,last:number|undefined,blockedSince:number|undefined;
 const position={x:route[0]?.x??18,z:route[0]?.z??-60};const collisionFailures:number[]=[];
 return {sample(now:number){const dt=last===undefined?0:Math.min(.2,(now-last)/1000);last=now;let budget=dt*12;
  while(budget>0&&index<route.length-1){const next=route[index+1],dx=next.x-position.x,dz=next.z-position.z,distance=Math.hypot(dx,dz);if(distance<.001){index++;continue;}const step=Math.min(budget,distance),before={...position};moveOnGround(position,dx/distance*step,dz/distance*step,obstacles);budget-=step;
   if(Math.hypot(position.x-before.x,position.z-before.z)<step*.1){blockedSince??=now;if(now-blockedSince>2000&&!collisionFailures.includes(next.leg))collisionFailures.push(next.leg);break;}blockedSince=undefined;
  }
  if(index<route.length-1&&Math.hypot(position.x-route[index+1].x,position.z-route[index+1].z)<.001)index++;
  return {...position,leg:route[index]?.leg??0};
 },report(){return {done:route.length>0&&index===route.length-1,leg:route[index]?.leg,index,samples:route.length,...audit,routeFailures:[...audit.routeFailures,...collisionFailures],movement:'shared player collision, <=8cm substeps; no per-frame teleport'};}};
}
