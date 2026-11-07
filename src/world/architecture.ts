import {createResortRoof,resortRoofWings} from './resort-roof';
import type {Point} from './geography';
import * as T from 'three';
import { bridgeRoutes,bridgeDeckHeight,roadWidth } from './roads';
import { roofTexture,plasterTexture,contactTexture } from './architectural-textures';
import settlement from './settlement.json';
import { assetTexture,batchStatic,seeded } from './environment';
import { terrainHeight } from './terrain';
import { detailedBuildingIds } from './geography';
const plasterMap=plasterTexture(),roofMap=roofTexture();
const contact=new T.MeshBasicMaterial({map:contactTexture(),transparent:true,opacity:.45,depthWrite:false});
const white=new T.MeshStandardMaterial({color:'#eee9db',map:plasterMap,bumpMap:plasterMap,bumpScale:.025,roughness:.88});
const plaster=new T.MeshStandardMaterial({color:'#d6d1bd',map:plasterMap,bumpMap:plasterMap,bumpScale:.025,roughness:.91});
const pale=new T.MeshStandardMaterial({color:'#dec7a9',map:plasterMap,bumpMap:plasterMap,bumpScale:.025,roughness:.9});
const timber=new T.MeshStandardMaterial({color:'#ae8255',map:assetTexture('wood-diff.jpg',1),normalMap:assetTexture('wood-normal.jpg',1,false),normalScale:new T.Vector2(.4,.4),roughness:.8});
const trim=new T.MeshStandardMaterial({color:'#51483b',roughness:.7});
const roofMat=new T.MeshStandardMaterial({color:'#b2bbbf',map:roofMap,bumpMap:roofMap,bumpScale:.06,roughness:.73,metalness:.12});
const redRoof=new T.MeshStandardMaterial({color:'#baa99b',map:roofMap,bumpMap:roofMap,bumpScale:.06,roughness:.85});
const glass=new T.MeshStandardMaterial({color:'#29494e',metalness:.62,roughness:.14,envMapIntensity:.9});
const black=new T.MeshStandardMaterial({color:'#283c3c',roughness:.6,metalness:.3});
const stone=new T.MeshStandardMaterial({color:'#bbbdb1',map:assetTexture('rock-diff.jpg',1),roughness:1});
const flowers=[new T.MeshStandardMaterial({color:'#a36b7b',roughness:1}),new T.MeshStandardMaterial({color:'#75855b',roughness:1})];
const light=new T.MeshStandardMaterial({color:'#ffdf9e',emissive:'#ffc36b',emissiveIntensity:2});
function put(g:T.BufferGeometry,m:T.Material,parent:T.Object3D,x=0,y=0,z=0){const obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj;}
const box=(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>put(new T.BoxGeometry(w,h,d),m,p,x,y,z);
function roof(p:T.Object3D,w:number,d:number,eave:number,rise:number,m:T.Material){
  const pts=[[-w/2,eave,-d/2],[w/2,eave,-d/2],[-w/2,eave,d/2],[w/2,eave,d/2],[-w/2,eave+rise,0],[w/2,eave+rise,0]];
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));g.setIndex([0,4,1,1,4,5,2,3,4,3,5,4]);g.setAttribute('uv',new T.Float32BufferAttribute([0,0,w,0,0,0,w,0,0,d,w,d],2));g.computeVertexNormals();put(g,m,p);
  // Eaves, ridge cap and individual tile seams.
  box(p,trim,0,eave-.08,-d/2,w,.16,.16);box(p,trim,0,eave-.08,d/2,w,.16,.16);box(p,m,0,eave+rise+.04,0,w,.1,.18);
  for(let i=1;i<Math.floor(d/.65);i++){const z=-d/2+i*.65;const y=eave+rise*(1-Math.abs(z)/(d/2));box(p,m,0,y+.035,z,w,.045,.06);}
  for(const x of [-w/2+.12,w/2-.12]){const side=new T.Shape([new T.Vector2(-d/2,0),new T.Vector2(d/2,0),new T.Vector2(0,rise)]);const g=new T.ShapeGeometry(side);g.rotateY(Math.PI/2);put(g,timber,p,x,eave,0);const other=g.clone();other.rotateY(Math.PI);put(other,timber,p,x,eave,0);}
}
function windowFrame(p:T.Object3D,x:number,y:number,z:number,w:number,h:number,balcony=false){
 box(p,trim,x,y,z,w+.15,h+.16,.14);box(p,glass,x,y,z+.09,w,h,.04);box(p,timber,x,y,z+.13,.055,h,.04);box(p,timber,x,y,z+.13,w,.05,.04);box(p,white,x,y-h/2-.07,z+.12,w+.22,.13,.25);
 if(balcony){box(p,timber,x,y-h/2-.15,z+.72,w+1.1,.16,1.45);box(p,trim,x,y-h/2+.66,z+1.4,w+1.1,.1,.09);for(let dx=-w/2-.4;dx<w/2+.5;dx+=.18)box(p,timber,x+dx,y-h/2+.3,z+1.4,.065,.73,.06);}
}
function frontGable(p:T.Object3D,x:number,w:number,z:number,eave:number,rise:number){
  const shape=new T.Shape([new T.Vector2(-w/2,0),new T.Vector2(w/2,0),new T.Vector2(0,rise)]);put(new T.ShapeGeometry(shape),timber,p,x,eave,z);
  const slopes=new T.BufferGeometry();slopes.setAttribute('position',new T.Float32BufferAttribute([-w/2,0,0,w/2,0,0,0,rise,0,-w/2,0,-z,w/2,0,-z,0,rise,-z],3));slopes.setAttribute('uv',new T.Float32BufferAttribute([0,0,w,0,w/2,0,0,z,w,z,w/2,z],2));slopes.setIndex([0,2,3,3,2,5,1,4,2,2,4,5]);slopes.computeVertexNormals();put(slopes,roofMat,p,x,eave+.03,z);
  for(const sign of [-1,1]){const length=Math.hypot(w/2,rise);const b=box(p,trim,x+sign*w/4,eave+rise/2,z+.1,length,.14,.22);b.rotation.z=sign===-1?Math.atan2(rise,w/2):-Math.atan2(rise,w/2);}
  box(p,trim,x,eave+rise*.4,z+.1,.16,rise*.8,.16);
}
function chair(p:T.Object3D,x:number,z:number,rotation:number){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;p.add(g);box(g,timber,0,.46,0,.43,.06,.43);box(g,black,0,.78,-.2,.46,.55,.055);for(const a of [-.18,.18])for(const b of [-.18,.18])box(g,black,a,.24,b,.035,.45,.035);}
function terrace(p:T.Object3D,w:number,d:number){
 box(p,timber,0,.14,0,w,.28,d);for(let x=-w/2;x<w/2;x+=.28)box(p,trim,x,.287,0,.012,.012,d);
 for(let x=-w/2+2;x<w/2-1;x+=3.5){for(const z of [-d/2+2,d/2-2]){put(new T.CylinderGeometry(.72,.72,.075,20),white,p,x,.85,z);put(new T.CylinderGeometry(.045,.045,.7,8),black,p,x,.48,z);chair(p,x,z-.94,0);chair(p,x,z+.94,Math.PI);chair(p,x-.95,z,Math.PI/2);chair(p,x+.95,z,-Math.PI/2);}}
 // Cream parasols on the lake-facing deck.
 for(let x=-w/2+3;x<w/2-1;x+=6){put(new T.CylinderGeometry(.035,.035,2.9,8),trim,p,x,1.6,0);put(new T.ConeGeometry(1.6,.5,8),white,p,x,3.1,0);}
 for(const x of [-w/2+.3,w/2-.3]){box(p,black,x,1.6,-d/2,.07,3.2,.07);}
 const points=[];for(let i=0;i<=30;i++){const t=i/30;points.push(new T.Vector3(-w/2+.3+(w-.6)*t,3.2-Math.sin(t*Math.PI)*.45,-d/2));}
 put(new T.TubeGeometry(new T.CatmullRomCurve3(points),30,.012,4,false),black,p);
 for(let i=1;i<15;i++){const t=i/15;put(new T.SphereGeometry(.045,6,5),light,p,-w/2+.3+(w-.6)*t,3.1-Math.sin(t*Math.PI)*.45,-d/2);}
}
function chalet(b:typeof settlement.buildings[number],root:T.Group,index:number){
 const g=new T.Group();g.position.set(b.x,Math.max(...b.points.map(([x,z])=>terrainHeight(x,z)))+.04,b.z);g.rotation.y=b.rotation;root.add(g);
 const resort=b.id==='1248219231',small=['garage','barn','roof'].includes(b.tags.building),cafe=!!b.tags.amenity;
 const w=b.width,d=b.depth,floors=small?1:resort?2:cafe?1:Math.min(3,Number(b.tags['building:levels']||2));const floor=1.95,h=small?1.9:floors*floor,rise=resort?3.2:Math.min(d*.6,2.5);
 const foundationDepth=g.position.y-Math.min(...b.points.map(([x,z])=>terrainHeight(x,z)))+.2;box(g,stone,0,-foundationDepth/2,0,w,foundationDepth,d);
 const shadow=put(new T.PlaneGeometry(w+4,d+4),contact,g,0,.015,0);shadow.rotation.x=-Math.PI/2;box(g,stone,0,.23,0,w+.15,.46,d+.15);box(g,index%3===0?pale:index%3===1?white:plaster,0,h/2+.23,0,w,h,d);
 box(g,timber,0,h-.32,0,w+.02,.8,d+.025);roof(g,w+.85,d+.9,h+.23,rise,index%5===0?redRoof:roofMat);
 for(const x of [-w/2+.12,w/2-.12]){box(g,trim,x,h/2+.3,d/2+.03,.14,h,.16);box(g,trim,x,h/2+.3,-d/2-.03,.14,h,.16);}
 const cols=Math.max(1,Math.floor(w/(resort?3.1:2.6)));for(let f=0;f<floors;f++)for(let i=0;i<cols;i++){
  const x=-w/2+(i+.5)*w/cols,y=.3+f*floor+1.05;const winW=Math.min(1.45,w/cols*.65),winH=resort?1.65:1.05;
  windowFrame(g,x,y,d/2+.06,winW,winH,f===1&&!small&&(resort||index%3!==0));
  const back=new T.Group();back.rotation.y=Math.PI;g.add(back);windowFrame(back,x,y,d/2+.06,winW,1.05);
 }
 // Side windows, shutters, gutters and a modest chimney.
 for(const sign of [-1,1]){const side=new T.Group();side.rotation.y=sign*Math.PI/2;g.add(side);for(let f=0;f<floors;f++)for(const x of [-d*.23,d*.23])windowFrame(side,x,.3+f*floor+1.05,w/2+.06,.85,1.05);box(g,black,sign*(w/2+.19),h/2,d/2+.15,.06,h,.06);}
 box(g,trim,0,.97,d/2+.1,.9,1.9,.08);box(g,glass,0,1.3,d/2+.15,.63,.8,.02);box(g,stone,0,.12,d/2+.6,1.5,.2,1);
 if(!small){box(g,plaster,w*.26,h+rise*.8,0,.6,1.7,.65);box(g,roofMat,w*.26,h+rise*.8+.87,0,.85,.1,.9);}
 if(resort){
  box(g,timber,0,h-.6,d/2+.025,w,1.5,.04);
  for(const x of [-w*.34,w*.34])frontGable(g,x,w*.31,d/2+.5,h+.2,3.3);
  for(const x of [-w*.12,w*.12]){const dormer=new T.Group();dormer.position.set(x,h+.4,d*.16);g.add(dormer);box(dormer,timber,0,.7,0,2.7,1.4,2.3);roof(dormer,3,2.8,1.4,1.1,roofMat);windowFrame(dormer,0,.7,1.2,1.6,1.1);}
  const deck=new T.Group();deck.position.set(0,0,d/2+5.5);g.add(deck);terrace(deck,w+1,9);
  const label=document.createElement('canvas');label.width=512;label.height=128;const c=label.getContext('2d')!;c.fillStyle='#dddbc8';c.fillRect(0,0,512,128);c.fillStyle='#31483e';c.font='40px Georgia';c.textAlign='center';c.fillText('J A S N A',256,65);c.font='14px sans-serif';c.fillText('N A T U R  R E S O R T',256,95);const tex=new T.CanvasTexture(label);tex.colorSpace=T.SRGBColorSpace;put(new T.PlaneGeometry(2.8,.7),new T.MeshStandardMaterial({map:tex,roughness:.9}),g,0,2.8,d/2+.19);
 }else if(cafe){const deck=new T.Group();deck.position.z=d/2+2.8;g.add(deck);terrace(deck,w+1,4.8);}
 // Planter boxes with foliage and flowers add scale to residential balconies.
 if(!small&&!cafe)for(const x of [-w*.28,w*.28]){box(g,trim,x,.4,d/2+1.4,1.1,.45,.5);put(new T.IcosahedronGeometry(.38,1),flowers[index%2],g,x,.73,d/2+1.4);}
}
/** Detailed shore buildings use the OSM perimeter, including recesses. Heights and facade spacing remain estimates. */
function mappedShoreBuilding(b:typeof settlement.buildings[number],root:T.Group){
 const resort=b.id==='1248219231',hotel=b.id==='1248219271';
 const c=Math.cos(b.rotation),s=Math.sin(b.rotation);
 const points=b.points.map(([x,z])=>new T.Vector2((x-b.x)*c-(z-b.z)*s,(x-b.x)*s+(z-b.z)*c));
 const ground=b.points.map(([x,z])=>terrainHeight(x,z));
 const base=Math.max(...ground)+.06,h=resort?3.9:hotel?5.85:2.2,rise=resort?3.2:hotel?2.4:1.4;
 const g=new T.Group();g.position.set(b.x,base,b.z);g.rotation.y=b.rotation;root.add(g);
 const outline=new T.Shape(points.map(p=>new T.Vector2(p.x,-p.y)));
 const body=new T.ExtrudeGeometry(outline,{depth:resort?h-1.6:h,bevelEnabled:false});body.rotateX(-Math.PI/2);put(body,white,g);if(resort){const cladding=new T.ExtrudeGeometry(outline,{depth:1.6,bevelEnabled:false});cladding.rotateX(-Math.PI/2);put(cladding,timber,g,0,h-1.6,0);}
 // A skirt follows each surveyed perimeter edge down to the terrain; the surrounding DEM stays intact.
 const foundation:number[]=[];
 for(let i=0;i<points.length;i++){const a=points[i],b2=points[(i+1)%points.length],ya=ground[i]-base-.15,yb=ground[(i+1)%points.length]-base-.15;
 for(const v of [[a.x,ya,a.y],[b2.x,yb,b2.y],[a.x,.12,a.y],[a.x,.12,a.y],[b2.x,yb,b2.y],[b2.x,.12,b2.y]])foundation.push(...v);}
 const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(foundation,3));fg.computeVertexNormals();const fm=stone.clone();fm.side=T.DoubleSide;put(fg,fm,g);
 if(resort){
  const roofGeometry=createResortRoof(b.points.map(p=>[p[0],p[1]] as Point),base+h,rise),roofMaterial=roofMat.clone(),wallMaterial=timber.clone();roofMaterial.side=wallMaterial.side=T.DoubleSide;
  for(const geometry of roofGeometry.roofs)put(geometry,roofMaterial,root);put(roofGeometry.wall,wallMaterial,root);
  for(const wing of resortRoofWings){
    const balcony=new T.Group();balcony.position.set(wing.front[0],base+2.05,wing.front[1]);balcony.rotation.y=Math.atan2(wing.front[0]-wing.back[0],wing.front[1]-wing.back[1]);root.add(balcony);const span=wing.frontWidth*.83;box(balcony,timber,0,0,.62,span,.13,1.35);for(const y of [.13,.86])box(balcony,timber,0,y,1.23,span,.07,.07);for(let x=-span/2;x<=span/2;x+=.18)box(balcony,white,x,.5,1.23,.045,.72,.045);for(const x of [-span/2,span/2]){box(balcony,timber,x,.86,.62,.07,.07,1.3);box(balcony,timber,x,.45,1.23,.09,.9,.09);}
    const facade=new T.Group();facade.position.set(wing.front[0],base+h+.16,wing.front[1]);facade.rotation.y=Math.atan2(wing.front[0]-wing.back[0],wing.front[1]-wing.back[1]);root.add(facade);
    const half=wing.frontWidth*.32,top=rise*.81;const shape=new T.Shape([new T.Vector2(-half,0),new T.Vector2(half,0),new T.Vector2(0,top)]);put(new T.ShapeGeometry(shape),glass,facade,0,0,.055);box(facade,trim,0,top/2,.09,.10,top,.12);box(facade,trim,0,.05,.09,half*2,.10,.12);
    for(const sign of [-1,1]){const beam=box(facade,trim,sign*half/2,top/2,.09,Math.hypot(half,top),.10,.12);beam.rotation.z=sign<0?Math.atan2(top,half):-Math.atan2(top,half);}
  }
 }else{
 // Split the perimeter at the ridge before triangulation, preserving concave footprints.
 function clip(poly:T.Vector2[],positive:boolean){const out:T.Vector2[]=[];for(let i=0;i<poly.length;i++){const a=poly[i],b2=poly[(i+1)%poly.length],ia=positive?a.y>=0:a.y<=0,ib=positive?b2.y>=0:b2.y<=0;if(ia)out.push(a.clone());if(ia!==ib)out.push(a.clone().lerp(b2,a.y/(a.y-b2.y)));}return out;}
 for(const positive of [false,true]){const polygon=clip(points,positive);if(polygon.length<3)continue;const shape=new T.Shape(polygon.map(p=>new T.Vector2(p.x,-p.y)));const roofGeo=new T.ShapeGeometry(shape);roofGeo.rotateX(-Math.PI/2);const pos=roofGeo.attributes.position;for(let i=0;i<pos.count;i++)pos.setY(i,h+rise*Math.max(0,1-Math.abs(pos.getZ(i))/(b.depth/2)));roofGeo.computeVertexNormals();const rm=roofMat.clone();rm.side=T.DoubleSide;put(roofGeo,rm,g);}
 // Close gable walls beneath the roof along the actual outline.
 const wall:number[]=[];for(let i=0;i<points.length;i++){const a=points[i],b2=points[(i+1)%points.length];const split=[a];if(a.y*b2.y<0)split.push(a.clone().lerp(b2,a.y/(a.y-b2.y)));split.push(b2);for(let j=1;j<split.length;j++){const u=split[j-1],v=split[j],hu=h+rise*Math.max(0,1-Math.abs(u.y)/(b.depth/2)),hv=h+rise*Math.max(0,1-Math.abs(v.y)/(b.depth/2));for(const p of [[u.x,h,u.y],[v.x,h,v.y],[u.x,hu,u.y],[u.x,hu,u.y],[v.x,h,v.y],[v.x,hv,v.y]])wall.push(...p);}}
 const wg=new T.BufferGeometry();wg.setAttribute('position',new T.Float32BufferAttribute(wall,3));wg.computeVertexNormals();const wm=timber.clone();wm.side=T.DoubleSide;put(wg,wm,g);
 }
 const signed=points.reduce((sum,p,i)=>sum+p.x*points[(i+1)%points.length].y-points[(i+1)%points.length].x*p.y,0);
 for(let i=0;i<points.length;i++){const a=points[i],b2=points[(i+1)%points.length],length=a.distanceTo(b2);if(length<2.4)continue;const facade=new T.Group();facade.position.set((a.x+b2.x)/2,0,(a.y+b2.y)/2);facade.rotation.y=-Math.atan2(b2.y-a.y,b2.x-a.x)+(signed>0?Math.PI:0);g.add(facade);const cols=Math.max(1,Math.floor(length/2.8));for(let floor=0;floor<(resort?2:hotel?3:1);floor++)for(let j=0;j<cols;j++)windowFrame(facade,-length/2+(j+.5)*length/cols,1.02+floor*1.95,.05,Math.min(1.4,length/cols*.6),resort?1.5:1.1,resort&&floor===1&&facade.position.z>0);}
 if(resort||b.tags.amenity){const deck=new T.Group(),depth=resort?7:3.2,width=resort?b.width: b.width*.9;deck.position.set(0,0,b.depth/2+depth/2+.2);g.add(deck);terrace(deck,width,depth);
 // Supports and steps are construction approximations, not surveyed retaining works.
 for(const x of [-width/2+.3,width/2-.3])for(const z of [-depth/2+.3,depth/2-.3]){const localZ=deck.position.z+z,wx=b.x+x*c+localZ*s,wz=b.z-x*s+localZ*c,bottom=terrainHeight(wx,wz)-base;box(deck,stone,x,(bottom+.1)/2,z,.3,Math.max(.1,.1-bottom),.3);}
 const front=deck.position.z+depth/2,wx=b.x+front*s,wz=b.z+front*c,drop=Math.max(.1,base+.28-terrainHeight(wx,wz)),steps=Math.max(1,Math.ceil(drop/.16));for(let i=0;i<steps;i++){const top=.28-drop*(i+1)/steps;const localZ=front+(i+.5)*.26,wx=b.x+localZ*s,wz=b.z+localZ*c,bottom=Math.min(top-.08,terrainHeight(wx,wz)-base-.04);box(g,stone,0,(top+bottom)/2,localZ,2.2,top-bottom,.28);}}
}
export function buildSettlement(scene:T.Scene){const root=new T.Group();settlement.buildings.forEach((b,i)=>{if(b.tags.building==='roof'||b.id==='1119175864')return;if(detailedBuildingIds.has(b.id))mappedShoreBuilding(b,root);else chalet(b,root,i);});scene.add(batchStatic(root));buildRoads(scene);return settlement.buildings.length;}
function buildRoads(scene:T.Scene){const root=new T.Group();
 // Only true mapped bridges are separate geometry. Ordinary roads are part of the ground material.
 const bridgeMaterial=new T.MeshStandardMaterial({color:'#525b59',roughness:.9});
 for(const r of bridgeRoutes){if(r.id==='432833101')continue;const points=r.smoothed;if(points.length<2)continue;if(!points.some(p=>Math.abs(p[0])<290&&p[1]>-340&&p[1]<270))continue;
 const width=roadWidth(r.kind);const vertices:number[]=[];
 const edges=points.map((point,i)=>{const previous=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)],dx=next[0]-previous[0],dz=next[1]-previous[1],length=Math.hypot(dx,dz)||1,h=bridgeDeckHeight(r,i);return [[point[0]-dz/length*width/2,h,point[1]+dx/length*width/2],[point[0]+dz/length*width/2,h,point[1]-dx/length*width/2]];});
 for(let i=1;i<points.length;i++){
 const q=[edges[i-1][0],edges[i-1][1],edges[i][0],edges[i][1]];for(const k of [0,2,1,1,2,3])vertices.push(...q[k]);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();if(r.id==='588561195'){
 // OSM way 588561195 v3 confirms surface=wood. Width, thickness and joints are estimates.
 const deckMaterial=new T.MeshStandardMaterial({map:assetTexture('wood-diff.jpg',1),color:'#a38c68',roughness:.85});
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),h0=bridgeDeckHeight(r,i-1),h1=bridgeDeckHeight(r,i);const plank=box(root,deckMaterial,(a[0]+b[0])/2,(h0+h1)/2-.055,(a[1]+b[1])/2,width,.11,Math.max(.01,length-.008));plank.rotation.y=Math.atan2(dx,dz);plank.rotation.x=-Math.atan2(h1-h0,length);}
 g.dispose();
 }else put(g,bridgeMaterial,root);
 if(r.id==='588561195')continue;
 // Narrow shoulders reconcile only the bridge edge with existing ground, without flattening the bank.
 const apron:number[]=[];
 for(const side of [-1,1]){const strip=points.map((point,i)=>{const prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)],dx=next[0]-prev[0],dz=next[1]-prev[1],len=Math.hypot(dx,dz)||1;return [0,.4,.8].map(offset=>{const x=point[0]-dz/len*(width/2+offset)*side,z=point[1]+dx/len*(width/2+offset)*side;return [x,terrainHeight(x,z)*(offset/.8)+bridgeDeckHeight(r,i)*(1-offset/.8),z];});});for(let i=1;i<strip.length;i++)for(let j=0;j<2;j++){const q=[strip[i-1][j],strip[i-1][j+1],strip[i][j],strip[i][j+1]];for(const k of [0,2,1,1,2,3])apron.push(...q[k]);}}
 const ag=new T.BufferGeometry();ag.setAttribute('position',new T.Float32BufferAttribute(apron,3));ag.computeVertexNormals();put(ag,new T.MeshStandardMaterial({color:'#a4a294',roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),root);

 }
 const rnd=seeded(23);for(const b of settlement.buildings){if(b.z>-70||b.tags.building==='garage'||rnd()>.24)continue;const pole=new T.Group();pole.position.set(b.x+b.width*.7,terrainHeight(b.x+b.width*.7,b.z+6),b.z+6);root.add(pole);put(new T.CylinderGeometry(.045,.08,3.6,7),black,pole,0,1.8,0);box(pole,black,0,3.6,0,.45,.12,.45);box(pole,light,0,3.49,0,.34,.1,.34);}
 scene.add(batchStatic(root));}
