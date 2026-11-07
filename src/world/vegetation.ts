import {shoreMaterialAt} from './shore-zones';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { foliageTexture,loadFirBranch } from './foliage';
import { terrainHeight,elevation } from './terrain';
import { inPolygon,distanceToShore,buildingAt,roadDistance } from './geography';
import { assetTexture,seeded } from './environment';
const rnd=seeded(741);
function leafTexture(pine:boolean){const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d')!;
 if(pine){for(let branch=0;branch<5;branch++){const angle=(branch-2)*.32;for(let i=0;i<150;i++){const t=rnd(),x=28+t*200,y=128+Math.sin(angle)*t*150;ctx.strokeStyle=`hsl(${90+rnd()*28} ${22+rnd()*15}% ${20+rnd()*30}%)`;ctx.lineWidth=1.5+rnd()*1.5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-12-rnd()*26,y+(rnd()>.5?1:-1)*(10+rnd()*24));ctx.stroke();}}}
 else{for(let i=0;i<45;i++){const angle=rnd()*6.28,r=Math.sqrt(rnd())*102,x=128+Math.cos(angle)*r,y=128+Math.sin(angle)*r;ctx.fillStyle=`hsl(${80+rnd()*26} ${28+rnd()*15}% ${24+rnd()*26}%)`;ctx.beginPath();ctx.ellipse(x,y,8+rnd()*7,4+rnd()*4,angle,0,6.28);ctx.fill();ctx.strokeStyle='#acc58660';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(x-6,y);ctx.lineTo(x+6,y);ctx.stroke();}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function cylinder(a:T.Vector3,b:T.Vector3,r:number){const g=new T.CylinderGeometry(r*.5,r,a.distanceTo(b),6);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize()));g.translate(...a.clone().add(b).multiplyScalar(.5).toArray());return g;}
function detailedTree(pine:boolean){const wood:T.BufferGeometry[]=[],leaves:T.BufferGeometry[]=[];wood.push(cylinder(new T.Vector3(),new T.Vector3(.1,6.8,0),.16));
 if(pine){for(let level=0;level<10;level++){const y=1.4+level*.54,r=(1-level/11)*2.1;for(let j=0;j<7;j++){const angle=j/7*Math.PI*2+level*1.83;const end=new T.Vector3(Math.cos(angle)*r,y-.15,Math.sin(angle)*r);wood.push(cylinder(new T.Vector3(0,y+.1,0),end,.025));for(let k=0;k<4;k++){const t=.25+k*.22;const geo=new T.PlaneGeometry(1.65,1.25);geo.rotateX(-Math.PI/2+(rnd()-.5)*1.4);geo.rotateY(angle+(rnd()-.5));geo.translate(end.x*t,y+(rnd()-.5)*.25,end.z*t);leaves.push(geo);}}}}
 else{for(let cluster=0;cluster<19;cluster++){const angle=cluster*2.4,r=.6+rnd()*1.5;const center=new T.Vector3(Math.cos(angle)*r,3.7+rnd()*2.5,Math.sin(angle)*r);wood.push(cylinder(new T.Vector3(0,1.6+cluster%3*.4,0),center,.045+rnd()*.03));for(let j=0;j<18;j++){const a=rnd()*Math.PI*2,latitude=Math.acos(2*rnd()-1),radius=Math.cbrt(rnd())*1.15;const x=center.x+Math.cos(a)*Math.sin(latitude)*radius,y=center.y+Math.cos(latitude)*radius*.85,z=center.z+Math.sin(a)*Math.sin(latitude)*radius;const geo=new T.PlaneGeometry(1.25+rnd()*.5,1.15+rnd()*.5);geo.rotateX(rnd()*Math.PI);geo.rotateY(rnd()*6.28);geo.rotateZ(rnd()*6.28);geo.translate(x,y,z);leaves.push(geo);}}}
 return {wood:mergeGeometries(wood),leaves:mergeGeometries(leaves)};}
export async function buildVegetation(scene:T.Scene,obstacles:{x:number;z:number;r:number}[]){
 const branch=await loadFirBranch();
 const positions:{x:number;y:number;z:number;s:number;type:number;near:boolean}[]=[];
 for(let i=0;i<650;i++){const x=(rnd()-.5)*580,z=rnd()*620-300;if(obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+3)||inPolygon(x,z)||distanceToShore(x,z)<4.7||buildingAt(x,z,4)||roadDistance(x,z)<4||((x+6)**2+(z+62)**2)<65)continue;if(z<-90&&rnd()>.3)continue;positions.push({x,y:terrainHeight(x,z),z,s:.95+rnd()*.8,type:rnd()<.68?1:0,near:Math.hypot(x,z)<150});obstacles.push({x,z,r:.24});}
 for(let i=0;i<125000;i++){const near=i<110000,r=near?1500:5300,x=(rnd()-.5)*r*2,z=near?rnd()*4400-2450:rnd()*r*2-2100;if(Math.abs(x)<260&&z>-310&&z<270)continue;const altitude=elevation(x,z);if(altitude>1780||altitude<780)continue;const slope=Math.hypot(terrainHeight(x+15,z)-terrainHeight(x-15,z),terrainHeight(x,z+15)-terrainHeight(x,z-15))/30;if(slope>1.6)continue;positions.push({x,y:terrainHeight(x,z),z,s:1+rnd()*1.3,type:rnd()<(altitude<1100?.17:.04)?1:0,near:false});}
 // Populate the mapped grass fringe, without hiding roads or inventing trees on gravel.
 for(let i=0;i<1000;i++){const x=rnd()*150-70,z=rnd()*210-75,d=distanceToShore(x,z);if(d<3||d>13||inPolygon(x,z)||shoreMaterialAt(x,z)!=='grass'||buildingAt(x,z,4)||roadDistance(x,z)<2.5||obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+2.7))continue;positions.push({x,y:terrainHeight(x,z),z,s:.85+rnd()*.55,type:rnd()<.8?1:0,near:true});obstacles.push({x,z,r:.24});}
 const wind={value:0};
 for(let type=0;type<2;type++){
   const list=positions.filter(p=>p.type===type&&p.near);const geo=detailedTree(type===0);const leafMat=new T.MeshStandardMaterial({map:type===0?assetTexture('fir-twig-diff.jpg',1):leafTexture(false),alphaMap:type===0?assetTexture('fir-twig-alpha.png',1,false):null,alphaTest:.38,side:T.DoubleSide,roughness:.92,color:type===0?'#acbc8b':'#e5e7c1'});
   if(type===0){for(const tex of [leafMat.map!,leafMat.alphaMap!]){tex.repeat.set(400/1024,420/1024);tex.offset.set(275/1024,219/1024);}}
   leafMat.onBeforeCompile=shader=>{shader.uniforms.windTime=wind;shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float windTime;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x += sin(windTime*.7+position.y*1.3+position.x)*.025*max(0.,position.y-2.);');};
   const canopy=new T.InstancedMesh(geo.leaves,leafMat,list.length),trunks=new T.InstancedMesh(geo.wood,new T.MeshStandardMaterial({map:assetTexture('bark-diff.jpg',1),color:'#b2afa1',roughness:1}),list.length);const d=new T.Object3D();list.forEach((p,i)=>{d.position.set(p.x,p.y,p.z);d.rotation.y=rnd()*6.28;d.scale.setScalar(p.s);d.updateMatrix();canopy.setMatrixAt(i,d.matrix);trunks.setMatrixAt(i,d.matrix);canopy.setColorAt(i,new T.Color().setHSL(.18+rnd()*.06,.06+rnd()*.12,.68+rnd()*.25));});canopy.castShadow=true;canopy.receiveShadow=true;trunks.castShadow=true;scene.add(canopy,trunks);
   const far=positions.filter(p=>p.type===type&&!p.near);const cards=[];for(let j=0;j<1;j++){const g=new T.PlaneGeometry(type===0?5:6.5,9);g.translate(0,4.5,0);g.rotateY(j*Math.PI/2);cards.push(g);}
   const farGeo=mergeGeometries(cards),farMat=new T.MeshBasicMaterial({map:foliageTexture(type,branch),alphaTest:.35,side:T.DoubleSide,color:'#aab79a'});
   // Spatial chunks let the GPU skip whole slopes behind the camera, including in the reflection pass.
   farMat.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`vec4 treeCenter=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vec3 treeRight=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));vec3 treeScale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vec4 treePoint=treeCenter+vec4(treeRight*position.x*treeScale.x+vec3(0.,position.y*treeScale.y,0.),0.);vec4 mvPosition=viewMatrix*treePoint;gl_Position=projectionMatrix*mvPosition;`);};
   const chunks=new Map<string,typeof far>();for(const p of far){const key=Math.floor(p.x/600)+','+Math.floor(p.z/600);const group=chunks.get(key)||[];group.push(p);chunks.set(key,group);}
   for(const list of chunks.values()){const m=new T.InstancedMesh(farGeo,farMat,list.length);list.forEach((p,i)=>{d.position.set(p.x,p.y,p.z);d.rotation.y=rnd()*6.28;d.scale.setScalar(p.s);d.updateMatrix();m.setMatrixAt(i,d.matrix);m.setColorAt(i,new T.Color().setScalar(.8+rnd()*.2));});m.computeBoundingSphere();scene.add(m);}

 }
 return (time:number)=>{wind.value=time;};
}
