import {planWalkthrough} from '../world/walking';
export function setupWalkthrough(obstacles:{x:number;z:number;r:number}[]){
 if(!new URLSearchParams(location.search).has('walkthrough'))return null;
 const {route,...audit}=planWalkthrough(obstacles);let index=0,start:number|undefined;
 return {sample(now:number){start??=now;const time=(now-start)/90;index=Math.min(Math.max(0,route.length-1),Math.floor(time));const a=route[index],b=route[Math.min(index+1,route.length-1)];if(!a||!b)return undefined;const t=Math.min(1,time-index);return {...a,x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};},report(){return {done:route.length>0&&index===route.length-1,leg:route[index]?.leg,index,samples:route.length,...audit};}};
}
