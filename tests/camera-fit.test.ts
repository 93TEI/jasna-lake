import {it,expect} from 'vitest';
import {writeFileSync,mkdirSync} from 'node:fs';
import {fitCamera,measureCamera,type CameraPose,type CameraObservation} from '../src/world/camera-fit';
import {northCameraFit,northPhotoEvidence,northObservations} from '../src/world/north-camera';
mkdirSync('docs/calibration',{recursive:true});
it('recovers a known pose while keeping camera position fixed and checking unused points',()=>{
 const actual:CameraPose={position:[0,2,-20],yaw:.12,pitch:.08,fov:62,aspect:1.5};
 const points:CameraObservation[]=[[-100,40,800],[200,100,900],[30,65,400]].map((world,i)=>({id:String(i),world:world as [number,number,number],photo:{u:0,v:0},role:i===2?'check':'fit'}));
 const projection=measureCamera(actual,points);points.forEach((p,i)=>p.photo=projection[i].render);
 const fit=fitCamera({...actual,yaw:0,pitch:0,fov:55},points);expect(fit.pose.position).toEqual(actual.position);expect(fit.fitRms).toBeLessThan(.0001);expect(fit.independentChecksWithin2Percent).toBe(true);expect(fit.measurements[2].diagonalError).toBeLessThan(.0001);
});
it('does not call two-point residuals independent validation',()=>{expect(northCameraFit.fitRms).toBeLessThan(.002);expect(northCameraFit.independentCheckCount).toBe(0);expect(northCameraFit.independentChecksWithin2Percent).toBe(false);expect(northCameraFit.status).toBe('fitted-not-surveyed');writeFileSync('docs/calibration/north-fit.json',JSON.stringify({evidence:northPhotoEvidence,observations:northObservations,...northCameraFit},null,2));});
it('rejects underdetermined and invalid observations',()=>{const initial=northCameraFit.pose;expect(()=>fitCamera(initial,[northObservations[0]])).toThrow();expect(()=>fitCamera(initial,[northObservations[0],northObservations[0]])).toThrow();expect(()=>fitCamera(initial,[{...northObservations[0],photo:{u:2,v:0}},northObservations[1]])).toThrow();});
