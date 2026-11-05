import * as T from 'three';
import type {Point} from './geography';
// Ridge directions follow the two principal OSM front/back footprint edges.
// Cross-checked against the local DOF025 image and the 2023 front photograph.
// Roof heights and the junction division remain estimates, not measured roof data.
export const resortRoofEvidence={footprint:'OSM way 1248219231',photo:'https://www.moonhoneytravel.com/wp-content/uploads/2023/05/moonhoneytravel_Jasna-Chalet-Resort_Lake-Jasna-1.jpg',aerial:'GURS DOF025; request/hash in shore-zones.json',era:'pre-2025 facade reference; later renovation roof not verified',status:'estimated' as const};
export const resortRoofWings=[
 {id:'west',front:[-13.6525,-76.241] as Point,back:[-15.059,-85.83] as Point,halfWidth:3.95,frontWidth:7.78},
 {id:'east',front:[-1.1255,-73.906] as Point,back:[.7845,-83.252] as Point,halfWidth:6.15,frontWidth:11.36},
];
function clip(polygon:readonly Point[],distance:(p:Point)=>number,positive:boolean):Point[]{const out:Point[]=[];for(let i=0;i<polygon.length;i++){const a=polygon[i],b=polygon[(i+1)%polygon.length],da=distance(a),db=distance(b),inside=positive?da>=0:da<=0,next=positive?db>=0:db<=0;if(inside)out.push(a);if(inside!==next){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}return out;}
export function createResortRoof(outline:readonly Point[],eave:number,rise:number){
 const roofs:T.BufferGeometry[]=[],walls:number[]=[];
 for(const [index,wing] of resortRoofWings.entries()){
  const polygon=clip(outline,p=>p[0]+8.2,index===1),dx=wing.back[0]-wing.front[0],dz=wing.back[1]-wing.front[1],length=Math.hypot(dx,dz);
  const ridgeDistance=(p:Point)=>((p[0]-wing.front[0])*dz-(p[1]-wing.front[1])*dx)/length;
  const height=(p:Point)=>eave+rise*Math.max(0,1-Math.abs(ridgeDistance(p))/wing.halfWidth);
  for(const positive of [false,true]){const side=clip(polygon,ridgeDistance,positive);if(side.length<3)continue;const geometry=new T.ShapeGeometry(new T.Shape(side.map(p=>new T.Vector2(p[0],-p[1]))));geometry.rotateX(-Math.PI/2);const position=geometry.attributes.position;for(let i=0;i<position.count;i++)position.setY(i,height([position.getX(i),position.getZ(i)]));geometry.computeVertexNormals();roofs.push(geometry);}
  for(let i=0;i<polygon.length;i++){const a=polygon[i],b=polygon[(i+1)%polygon.length],da=ridgeDistance(a),db=ridgeDistance(b),points:Point[]=[a];if(da*db<0){const t=da/(da-db);points.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}points.push(b);for(let j=1;j<points.length;j++){const u=points[j-1],v=points[j];for(const p of [[u[0],eave,u[1]],[v[0],eave,v[1]],[u[0],height(u),u[1]],[u[0],height(u),u[1]],[v[0],eave,v[1]],[v[0],height(v),v[1]]])walls.push(...p);}}
 }
 const wall=new T.BufferGeometry();wall.setAttribute('position',new T.Float32BufferAttribute(walls,3));wall.computeVertexNormals();return {roofs,wall};
}
