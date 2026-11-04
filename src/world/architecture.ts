import * as T from 'three';
import { smoothRoad } from './roads';
import { roofTexture,plasterTexture,contactTexture } from './architectural-textures';
import settlement from './settlement.json';
import { assetTexture,batchStatic,seeded } from './environment';
import { terrainHeight } from './terrain';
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
 const g=new T.Group();g.position.set(b.x,terrainHeight(b.x,b.z)+.04,b.z);g.rotation.y=b.rotation;root.add(g);
 const resort=b.id==='1248219231',small=['garage','barn','roof'].includes(b.tags.building),cafe=!!b.tags.amenity;
 const w=b.width,d=b.depth,floors=small?1:resort?2:cafe?1:Math.min(3,Number(b.tags['building:levels']||2));const floor=1.95,h=small?1.9:floors*floor,rise=resort?3.2:Math.min(d*.6,2.5);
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
export function buildSettlement(scene:T.Scene){const root=new T.Group();settlement.buildings.forEach((b,i)=>{if(b.tags.building==='roof'||b.id==='1119175864')return;chalet(b,root,i);});scene.add(batchStatic(root));buildRoads(scene);return settlement.buildings.length;}
function buildRoads(scene:T.Scene){const root=new T.Group();
 // Only true mapped bridges are separate geometry. Ordinary roads are part of the ground material.
 const bridgeMaterial=new T.MeshStandardMaterial({color:'#525b59',roughness:.9});
 for(const r of settlement.roads){if(r.bridge!=='yes')continue;const points=smoothRoad(r.points as [number,number][]);if(points.length<2)continue;if(!points.some(p=>Math.abs(p[0])<290&&p[1]>-340&&p[1]<270))continue;
 const width=r.kind==='secondary'?4.6:1.35,start=points[0],end=points.at(-1)!;
 const h=Math.max(terrainHeight(...start),terrainHeight(...end))+.15;const vertices:number[]=[];
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,nx=-dz/len*width/2,nz=dx/len*width/2;
 const q=[[a[0]+nx,h,a[1]+nz],[a[0]-nx,h,a[1]-nz],[b[0]+nx,h,b[1]+nz],[b[0]-nx,h,b[1]-nz]];for(const k of [0,2,1,1,2,3])vertices.push(...q[k]);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();put(g,bridgeMaterial,root);
 }
 const rnd=seeded(23);for(const b of settlement.buildings){if(b.z>-70||b.tags.building==='garage'||rnd()>.24)continue;const pole=new T.Group();pole.position.set(b.x+b.width*.7,terrainHeight(b.x+b.width*.7,b.z+6),b.z+6);root.add(pole);put(new T.CylinderGeometry(.045,.08,3.6,7),black,pole,0,1.8,0);box(pole,black,0,3.6,0,.45,.12,.45);box(pole,light,0,3.49,0,.34,.1,.34);}
 scene.add(batchStatic(root));}
