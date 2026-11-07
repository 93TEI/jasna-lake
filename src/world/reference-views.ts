import {statue} from './statue';
import * as T from 'three';
export interface ReferenceView {
  id:string; label:string; position:[number,number,number]; target:[number,number,number]; fov:number; aspect:number;
  source:string; captured:string; evidence:string; landmarks:{id:string; position:[number,number,number]; status:string}[];
}
// Camera transforms are frozen before geometry changes. They are estimates, not recovered EXIF poses.
export const referenceViews:ReferenceView[]=[
 {id:'north',label:'북쪽 해안 → 남쪽 능선',position:[0,1.8,-63],target:[200,370,3600],fov:59,aspect:1920/1281,source:'https://kranjska-gora.si/wp-content/uploads/2020/08/F010464-jezero_jasna_tomo_jesenicnik_78-photo-l-1-1920x1281.jpg',captured:'촬영일 미상 · 여름 · URL 등록 2020/08',evidence:'북쪽 해안 위치·방향·화각 추정. 사진 대응점 미확정.',landmarks:[{id:'연결부',position:[37,.6,1.7],status:'OSM + 시설 높이 근사'},{id:'남쪽 해안',position:[29,.32,115.279],status:'OSM'}]},
 {id:'resort',label:'호수 건너편 → 리조트',position:[-8,1.8,9],target:[-6,5,-79],fov:53,aspect:1.5,source:'https://jasnaresort.com/en/',captured:'공식 갤러리 · 촬영일 미상',evidence:'대응 사진 및 화각 미확정. 지붕 기준점 높이는 근사.',landmarks:[{id:'리조트 중앙',position:[-6.23,7,-79.45],status:'OSM 평면 · 높이 근사'}]},
 {id:'link',label:'연결 수로 · 전망대',position:[27,2.4,-7],target:[43,2.6,30],fov:60,aspect:1.5,source:'https://kranjska-gora.si/en/attractions/jasna-lake',captured:'촬영일 미상',evidence:'대응 사진·카메라 위치 미확정.',landmarks:[{id:'연결부',position:[37,.6,1.7],status:'OSM + 시설 근사'},{id:'전망대',position:[47,5.5,41],status:'시설 높이 근사'}]},
 {id:'ibex',label:'산양 · 북쪽 진입부',position:[18,2.1,-71],target:[10,2,-61],fov:58,aspect:1.5,source:'https://kranjska-gora.si/en/attractions/jasna-lake',captured:'촬영일 미상',evidence:'대응 사진·조형물 치수 미확정.',landmarks:[{id:'산양 기단',position:[statue.x,.8,statue.z],status:'OSM node 5409616022 · 높이 근사'},{id:'북쪽 물가',position:[.946,.325,-62.587],status:'OSM'}]},
];
export function referenceCamera(view:ReferenceView){const c=new T.PerspectiveCamera(view.fov,view.aspect,.1,50000);c.position.fromArray(view.position);c.lookAt(new T.Vector3(...view.target));c.updateMatrixWorld();return c;}
export function projectLandmark(camera:T.PerspectiveCamera,point:readonly number[]){const v=new T.Vector3(point[0],point[1],point[2]).project(camera);return {u:(v.x+1)/2,v:(1-v.y)/2,visible:v.z>=-1&&v.z<=1&&Math.abs(v.x)<=1&&Math.abs(v.y)<=1};}
export function diagonalError(a:{u:number;v:number},b:{u:number;v:number},aspect:number){return Math.hypot((a.u-b.u)*aspect,a.v-b.v)/Math.hypot(aspect,1);}
