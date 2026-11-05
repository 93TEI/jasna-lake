import source from './north-photo.json';
import {geographicToWorld,altitudeToWorld} from './coordinates';
import {fitCamera,type CameraObservation} from './camera-fit';
export const northObservations:CameraObservation[]=source.observations.map(o=>{const p=geographicToWorld(o.longitude,o.latitude);return {id:o.id,world:[p.x,altitudeToWorld(o.altitude),p.z],photo:{u:o.pixel[0]/source.dimensions[0],v:o.pixel[1]/source.dimensions[1]},role:'fit'};});
export const northCameraFit=fitCamera({position:source.cameraPositionWorld as [number,number,number],yaw:Math.atan2(200,3663),pitch:Math.atan2(368.2,Math.hypot(200,3663)),fov:59,aspect:1920/1281},northObservations);
export {source as northPhotoEvidence};
