import * as T from 'three';
export interface CameraObservation {id:string; world:readonly [number,number,number]; photo:{u:number;v:number}; role:'fit'|'check'}
export interface CameraPose {position:readonly [number,number,number];yaw:number;pitch:number;fov:number;aspect:number}
export function cameraFromPose(pose:CameraPose){const camera=new T.PerspectiveCamera(pose.fov,pose.aspect,.1,50000);camera.position.fromArray(pose.position);camera.lookAt(camera.position.clone().add(new T.Vector3(Math.sin(pose.yaw)*Math.cos(pose.pitch),Math.sin(pose.pitch),Math.cos(pose.yaw)*Math.cos(pose.pitch))));camera.updateMatrixWorld();return camera;}
export function measureCamera(pose:CameraPose,observations:readonly CameraObservation[]){const camera=cameraFromPose(pose);return observations.map(observation=>{const p=new T.Vector3(...observation.world).project(camera),u=(p.x+1)/2,v=(1-p.y)/2;return {id:observation.id,role:observation.role,photo:observation.photo,render:{u,v},visible:p.z>=-1&&p.z<=1&&u>=0&&u<=1&&v>=0&&v<=1,diagonalError:Math.hypot((u-observation.photo.u)*pose.aspect,v-observation.photo.v)/Math.hypot(pose.aspect,1)};});}
/** Fits orientation and vertical FOV only. Never moves terrain, landmarks or the camera position.
 * Fit residuals are NOT validation; only unused check observations are independent checks.
 */
export function fitCamera(initial:CameraPose,observations:readonly CameraObservation[]){
 const fit=observations.filter(o=>o.role==='fit');
 if(fit.length<2)throw new Error('At least two fit observations are required');
 if(observations.some(o=>![...o.world,o.photo.u,o.photo.v].every(Number.isFinite)||o.photo.u<0||o.photo.u>1||o.photo.v<0||o.photo.v>1))throw new Error('Invalid observation');
 let spread=0,angle=0;for(const a of fit)for(const b of fit){spread=Math.max(spread,Math.hypot(a.photo.u-b.photo.u,a.photo.v-b.photo.v));angle=Math.max(angle,new T.Vector3(...a.world).sub(new T.Vector3(...initial.position)).angleTo(new T.Vector3(...b.world).sub(new T.Vector3(...initial.position))));}
 if(spread<.03||angle<.01)throw new Error('Observations do not constrain the camera');
 let parameters=[initial.yaw,initial.pitch,initial.fov],steps=[.12,.08,8];
 const pose=(p:number[]):CameraPose=>({...initial,yaw:p[0],pitch:p[1],fov:p[2]});
 const loss=(p:number[])=>{if(p[2]<15||p[2]>110||Math.abs(p[1])>Math.PI*.45)return Infinity;const results=measureCamera(pose(p),fit);if(results.some(r=>!r.visible))return Infinity;return results.reduce((sum,r)=>sum+r.diagonalError**2,0);};
 let error=loss(parameters);if(!Number.isFinite(error))throw new Error('Initial camera must see the fit landmarks');
 for(let iteration=0;iteration<220;iteration++){let changed=false;for(let axis=0;axis<3;axis++)for(const direction of [-1,1]){const candidate=[...parameters];candidate[axis]+=steps[axis]*direction;const value=loss(candidate);if(value<error){parameters=candidate;error=value;changed=true;}}if(!changed)steps=steps.map(s=>s*.65);if(Math.max(...steps)<1e-7)break;}
 const result=pose(parameters),measurements=measureCamera(result,observations),checks=measurements.filter(m=>m.role==='check');
 return {pose:result,measurements,fitRms:Math.sqrt(error/fit.length),independentCheckCount:checks.length,status:'fitted-not-surveyed' as const,independentChecksWithin2Percent:checks.length>0&&checks.every(c=>c.visible&&c.diagonalError<=.02)};
}
