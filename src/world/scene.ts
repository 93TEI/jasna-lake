import {walkingHeight} from './walking';
import {statue} from './statue';
import {assetTexture,batchStatic} from './environment';
import * as T from 'three';
import { detailSky } from './sky-detail';
import { shoreMaterialAt } from './shore-zones';
import { shoreGround } from './ground';
import { enhanceWater } from './water-detail';
import { buildSettlement } from './architecture';
import { loadTerrain,buildTerrain,terrainHeight } from './terrain';
import { buildVegetation } from './vegetation';
import { Sky } from 'three/addons/objects/Sky.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { Water } from 'three/addons/objects/Water.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildingAt, pierAt, walkableDecks, shoreline, streams, inPolygon, distanceToShore, piers, waterBodies, lakeBedHeight, roadDistance, type Point } from './geography';

function random(seed = 831) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rng = random();
const loader = new T.TextureLoader();
function surface(file: string, repeat: number, color = true) { const t=loader.load('/assets/'+file); t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=8;if(color)t.colorSpace=T.SRGBColorSpace;return t; }
const mat = (color: T.ColorRepresentation, roughness = .85) => new T.MeshStandardMaterial({ color, roughness });
const wood = mat('#8c7653'), darkWood = mat('#4e4834'), stone = mat('#a6a69a'), bronze = new T.MeshStandardMaterial({ color: '#9b8659', metalness: .65, roughness: .45,envMapIntensity:1.4 });
export const obstacles: { x: number; z: number; r: number }[] = [];
export function mesh(geo: T.BufferGeometry, material: T.Material, parent: T.Object3D, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function box(parent: T.Object3D, material: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) { return mesh(new T.BoxGeometry(w, h, d), material, parent, x, y, z); }
export function limb(parent: T.Object3D, material: T.Material, a: T.Vector3, b: T.Vector3, r: number, r2 = r) {
  const m = mesh(new T.CylinderGeometry(r2, r, a.distanceTo(b), 8), material, parent);
  m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); return m;
}
function texture(kind: 'gravel' | 'normal') {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d')!;
  if (kind === 'normal') {
    const data = c.createImageData(512, 512);
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
      const i = (y * 512 + x) * 4;
      data.data[i] = 128 + 32 * Math.sin(x * .19 + Math.cos(y * .13) * 2) + 14 * Math.sin(y * .47);
      data.data[i + 1] = 128 + 28 * Math.cos(y * .18 + Math.sin(x * .07) * 2); data.data[i + 2] = 244; data.data[i + 3] = 255;
    } c.putImageData(data, 0, 0);
  } else {
    c.fillStyle = '#acae9c'; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 18000; i++) {
      const x = rng() * 512, y = rng() * 512, r = 1 + rng() * 4, l = 100 + rng() * 100;
      c.fillStyle = `rgb(${l + 9},${l + 7},${l})`; c.beginPath(); c.ellipse(x, y, r * 1.5, r, rng() * 6, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#555b4a30'; c.stroke();
    }
  }
  const t = new T.CanvasTexture(canvas); t.wrapS = t.wrapT = T.RepeatWrapping; if (kind === 'gravel') { t.colorSpace = T.SRGBColorSpace; t.repeat.set(.24, .24); t.anisotropy = 8; } return t;
}
function shape(points: readonly Point[]) { return new T.Shape(points.map(p => new T.Vector2(p[0], -p[1]))); }
function flatShape(points: readonly Point[]) { const geo = new T.ShapeGeometry(shape(points)); geo.rotateX(-Math.PI / 2); return geo; }
function shoreDetails(scene: T.Scene) {
  const pebbleGeo = new T.IcosahedronGeometry(1, 1);
  const pebbles = new T.InstancedMesh(pebbleGeo, stone, 3500); const dummy = new T.Object3D();
  let count = 0;
  for (let i=0;i<10000 && count<3500;i++) {
    const x=(rng()-.5)*150,z=rng()*205-76,d=distanceToShore(x,z);
    if(d>3||roadDistance(x,z)<1.1||buildingAt(x,z,.4)||(!inPolygon(x,z)&&shoreMaterialAt(x,z)!=='gravel')) continue;
    const underwater=inPolygon(x,z); const size=.035+rng()*.19;
    dummy.position.set(x,underwater?lakeBedHeight(x,z)!+.035:terrainHeight(x,z)+.035,z);dummy.scale.set(size*1.5,size*.5,size);dummy.rotation.set(rng(),rng()*6,rng());dummy.updateMatrix();pebbles.setMatrixAt(count,dummy.matrix);pebbles.setColorAt(count,new T.Color().setHSL(.12,.06,.52+rng()*.35));count++;
  }
  pebbles.count=count;pebbles.receiveShadow=true;scene.add(pebbles);
  // Grass tufts on the outer bank, kept away from the walking strip.
  const blades: T.BufferGeometry[]=[];
  for(let i=0;i<7;i++){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.025,0,0,.025,0,0,.015,.28,.025,.015,.28,.025,.025,0,0,.07,.5,.08],3));g.computeVertexNormals();g.rotateY(i*1.9);g.rotateZ((rng()-.5)*.8);blades.push(g);}
  const grass=new T.InstancedMesh(mergeGeometries(blades),new T.MeshStandardMaterial({color:'#667845',side:T.DoubleSide,roughness:1}),1400);
  count=0;
  for(let i=0;i<9000&&count<1400;i++){const x=(rng()-.5)*170,z=rng()*220-80;if(shoreMaterialAt(x,z)!=='grass'||inPolygon(x,z)||distanceToShore(x,z)<4||roadDistance(x,z)<2||buildingAt(x,z,12))continue;dummy.position.set(x,terrainHeight(x,z)+.02,z);dummy.scale.setScalar(.5+rng());dummy.rotation.set(0,rng()*6,0);dummy.updateMatrix();grass.setMatrixAt(count++,dummy.matrix);}
  grass.count=count;scene.add(grass);
}
function facilities(scene: T.Group) {
  for(const p of piers){
    const deck=new T.Group();deck.position.set(p.x,0,p.z);deck.rotation.y=p.rotation;scene.add(deck);
    for(let z=-p.d/2;z<p.d/2;z+=.28)box(deck,wood,0,p.height-.05,z,p.w,.22,.255);
    if(!p.floating)for(const dx of [-p.w/2+.2,p.w/2-.2])for(const dz of [-p.d/2+.5,p.d/2-.5])box(deck,darkWood,dx,-.1,dz,.22,1.5,.22);
    else for(const x of [-p.w/2+.25,p.w/2-.25])box(deck,darkWood,x,p.height-.19,0,.22,.2,p.d);
  }
  // Land-side dock aprons use the same height interpolation as walking.
  for(const p of walkableDecks){const vertices:number[]=[],c=Math.cos(p.rotation),s=Math.sin(p.rotation),point=(x:number,z:number)=>({x:p.x+x*c+z*s,z:p.z-x*s+z*c});for(let x=-p.w/2-.8;x<p.w/2+.8;x+=.2)for(let z=-p.d/2-.8;z<p.d/2+.8;z+=.2){const q=[point(x,z),point(x+.2,z),point(x,z+.2),point(x+.2,z+.2)];if(q.some(v=>inPolygon(v.x,v.z))||q.every(v=>pierAt(v.x,v.z)))continue;for(const id of [0,2,1,1,2,3]){const v=q[id];vertices.push(v.x,walkingHeight(v.x,v.z)+.012,v.z);}}if(vertices.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();mesh(g,stone,scene).castShadow=false;}}
  // The narrow water link remains open beneath this footbridge.
  for(let x=32.5;x<41.8;x+=.27) box(scene,wood,x,.6,1.7,.25,.18,3.4);
  for(const z of [0,3.4]) { for(const x of [33,36,39,41])box(scene,darkWood,x,1.12,z,.12,1.1,.12);box(scene,wood,37,1.6,z,8.5,.12,.12); }
  for (const [x,z,rot] of [[16,-65,-.4],[-48,-15,1.5],[51,44,-1.5],[23,123,3.2]]) {
    const group=new T.Group();group.position.set(x,terrainHeight(x,z)+.02,z);group.rotation.y=rot;scene.add(group);
    for(let j=0;j<3;j++)box(group,wood,0,.55,j*.2,2.5,.1,.17);
    for(let j=0;j<3;j++)box(group,wood,0,1+j*.18,-.16,2.5,.13,.1);
    for(const a of [-.85,.85]){box(group,darkWood,a,.27,.22,.12,.6,.55);box(group,darkWood,a,.95,-.2,.1,.9,.1);}
    obstacles.push({x,z,r:1.4});
  }
  // Timber viewing tower by the second lake.
  const tower=new T.Group();tower.position.set(47,terrainHeight(47,41)+.02,41);scene.add(tower);
  for(const x of [-1.5,1.5])for(const z of [-1.5,1.5])box(tower,darkWood,x,3,z,.23,6,.23);
  for(const y of [2.5,5]){box(tower,wood,0,y,0,3.5,.2,3.5);for(const x of [-1.6,1.6]){box(tower,wood,x,y+.9,0,.12,.12,3.5);limb(tower,darkWood,new T.Vector3(x,y-2.5,-1.5),new T.Vector3(x,y,1.5),.07);}}
  for(let i=0;i<13;i++)box(tower,wood,0,.2+i*.19,2.9-i*.2,1.4,.12,.3);obstacles.push({x:47,z:41,r:2.5});
  // Authored approximate bronze ibex: articulated legs, body, neck, ears and swept horns.
  const goat=new T.Group();goat.position.set(statue.x,terrainHeight(statue.x,statue.z)+.02,statue.z);goat.rotation.y=statue.rotation;goat.scale.setScalar(.65);scene.add(goat);
  const rockMaterial=new T.MeshStandardMaterial({map:assetTexture('rock-diff.jpg',1),normalMap:assetTexture('rock-normal.jpg',1,false),normalScale:new T.Vector2(.6,.6),color:'#e0dfd4',roughness:1,flatShading:true});rockMaterial.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',"vec3 texel=texture2D(map,vMapUv).rgb;float limestone=dot(texel,vec3(.3,.59,.11));diffuseColor.rgb*=vec3(.65+.35*limestone);");};
  for(const [x,y,z,sx,sy,sz] of [[0,.53,0,1.12,.86,.84],[-.65,.18,.2,.48,.42,.5],[.6,.16,-.25,.55,.34,.5]]){const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const f=1+.1*Math.sin(p.getX(i)*7+p.getZ(i)*9)*Math.cos(p.getY(i)*8);p.setXYZ(i,p.getX(i)*f,p.getY(i)*f,p.getZ(i)*f);}g.computeVertexNormals();const rock=mesh(g,rockMaterial,goat,x,y,z);rock.scale.set(sx,sy,sz);}
  const body=mesh(new T.SphereGeometry(.6,16,12),bronze,goat,0,2,0);body.scale.set(1.35,.64,.48);
  for(const x of [-.55,.55])for(const z of [-.24,.24]){limb(goat,bronze,new T.Vector3(x,1.95,z),new T.Vector3(x+.15,1.45,z),.065,.1);limb(goat,bronze,new T.Vector3(x+.15,1.45,z),new T.Vector3(x+.1,1.05,z),.045,.065);}
  limb(goat,bronze,new T.Vector3(.55,2.1,0),new T.Vector3(.83,2.85,0),.25,.2);
  const head=mesh(new T.SphereGeometry(.27,12,10),bronze,goat,.96,2.9,0);head.scale.set(1.3,.8,.8);
  for(const z of [-.15,.15]){
    const points=[new T.Vector3(.83,3.05,z),new T.Vector3(.65,3.55,z*1.4),new T.Vector3(.25,3.7,z*1.5),new T.Vector3(-.1,3.5,z*1.7),new T.Vector3(-.16,3.2,z*1.8)];
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),20,.065,7,false),bronze,goat);
    limb(goat,bronze,new T.Vector3(.75,2.97,z),new T.Vector3(.58,3.13,z*2.5),.055);
  }
  limb(goat,bronze,new T.Vector3(-.7,2.05,0),new T.Vector3(-1.02,2.25,0),.06);obstacles.push({x:statue.x,z:statue.z,r:1.1});
}
export async function buildWorld(renderer: T.WebGLRenderer) {
  await loadTerrain();obstacles.length=0;
  const scene=new T.Scene();scene.background=new T.Color('#a5c9d4');scene.fog=new T.FogExp2('#adc9d9',.00014);
  scene.add(new T.HemisphereLight('#d8e9ff','#6b7859',1.25));
  const sun=new T.DirectionalLight('#fff1dd',2.6);sun.position.set(-250,260,180);sun.castShadow=true;sun.shadow.mapSize.set(innerWidth<760?2048:4096,innerWidth<760?2048:4096);Object.assign(sun.shadow.camera,{left:-200,right:200,top:250,bottom:-200,near:1,far:800});sun.shadow.bias=-.00006;sun.shadow.normalBias=.025;scene.add(sun);sun.target.position.set(0,0,20);scene.add(sun.target);
  const sky=new Sky();sky.scale.setScalar(40000);sky.material.uniforms.turbidity.value=1.8;sky.material.uniforms.rayleigh.value=2.8;sky.material.uniforms.mieCoefficient.value=.004;sky.material.uniforms.mieDirectionalG.value=.82;sky.material.uniforms.sunPosition.value.copy(sun.position).normalize();detailSky(sky);scene.add(sky);
  const environment=new T.Scene();environment.add(sky.clone());const pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(environment,.04,1,50000).texture;scene.environmentIntensity=.25;pmrem.dispose();
  buildTerrain(scene);
  const groundShape=new T.Shape([new T.Vector2(-300,-280),new T.Vector2(300,-280),new T.Vector2(300,350),new T.Vector2(-300,350)]);
  groundShape.holes.push(new T.Path(shoreline.map(p=>new T.Vector2(p[0],-p[1]))));
  const gravel=surface('gravel-diff.jpg',.23);const groundGeo=new TessellateModifier(1.3,20).modify(new T.ShapeGeometry(groundShape));groundGeo.rotateX(-Math.PI/2);const groundPos=groundGeo.attributes.position;for(let i=0;i<groundPos.count;i++)groundPos.setY(i,terrainHeight(groundPos.getX(i),groundPos.getZ(i))+.015);groundGeo.computeVertexNormals();
  const ground=mesh(groundGeo,shoreGround(),scene,0,0);ground.castShadow=false;
  const bankVertices:number[]=[],bankUvs:number[]=[];
  // Shared miter vertices close the gaps between individually offset bank segments.
  const ring=shoreline.slice(0,-1),inner=ring.map((p,i)=>{const previous=ring[(i+ring.length-1)%ring.length],next=ring[(i+1)%ring.length];
    const normal=(a:Point,b:Point)=>{const n=new T.Vector2(-(b[1]-a[1]),b[0]-a[0]).normalize(),cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2;if(!inPolygon(cx+n.x*.1,cz+n.y*.1))n.negate();return n;};
    const a=normal(previous,p),b=normal(p,next),n=a.clone().add(b).normalize(),offset=Math.min(3,1.3/Math.max(.35,n.dot(b)));let x=p[0]+n.x*offset,z=p[1]+n.y*offset;if(!inPolygon(x,z)){x=p[0]+b.x*.25;z=p[1]+b.y*.25;}return [x,lakeBedHeight(x,z)??-.18,z];});
  for(let i=0;i<ring.length;i++){const j=(i+1)%ring.length,a=ring[i],b=ring[j],pts=[[a[0],.335,a[1]],[b[0],.335,b[1]],inner[i],inner[j]];for(const id of [0,2,1,1,2,3]){bankVertices.push(...pts[id]);bankUvs.push(pts[id][0],pts[id][2]);}}
  const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(bankVertices,3));bg.setAttribute('uv',new T.Float32BufferAttribute(bankUvs,2));bg.computeVertexNormals();mesh(bg,new T.MeshStandardMaterial({map:gravel,color:'#deded1',roughness:1,side:T.DoubleSide}),scene).castShadow=false;

  const bedGeo=new TessellateModifier(2,16).modify(flatShape(shoreline));const bp=bedGeo.attributes.position;for(let i=0;i<bp.count;i++)bp.setY(i,lakeBedHeight(bp.getX(i),bp.getZ(i))??-.18);bedGeo.computeVertexNormals();
  const bed=mesh(bedGeo,new T.MeshStandardMaterial({map:gravel,color:'#aab8a1',roughness:1}),scene);bed.castShadow=false;
  const waters=waterBodies.map(body=>{
  const water=new Water(flatShape(body.polygon),{textureWidth:innerWidth<760?512:1536,textureHeight:innerWidth<760?512:1536,waterNormals:texture('normal'),sunDirection:sun.position.clone().normalize(),sunColor:0xfff5de,waterColor:0x168577,distortionScale:.65,alpha:.92,fog:true});
  // Water expects a local XY plane. Geometry was rotated for horizontal coordinates;
  // undo it and rotate the object so the reflection plane normal is correct.
  water.material.fragmentShader=water.material.fragmentShader.replace('float rf0 = 0.3;', 'float rf0 = 0.08;').replace('vec3( 1.5, 1.0, 1.5 )','vec3( 0.35, 1.0, 0.35 )').replace('vec3 outgoingLight = albedo;', 'vec3 outgoingLight = mix(waterColor * (0.65 + 0.35 * max(dot(sunDirection,surfaceNormal),0.0)), reflectionSample, clamp(reflectance * 0.65, 0.12, 0.55)) + specularLight * 0.14;');water.material.transparent=true;
  enhanceWater(water);water.geometry.rotateX(Math.PI/2);water.rotation.x=-Math.PI/2;water.position.y=body.height;scene.add(water);
  return water;});
  // Equal-level bodies share one planar reflection per render camera/time. Different
  // future water levels get independent groups; water is hidden during reflection.
  for(const level of new Set(waters.map(w=>w.position.y))){
    const group=waters.filter(w=>w.position.y===level),master=group[0],reflect=master.onBeforeRender.bind(master);
    for(const water of group)for(const key of ['mirrorSampler','textureMatrix','eye'])water.material.uniforms[key]=master.material.uniforms[key];
    let lastTime=-1,lastCamera:T.Camera|undefined;
    for(const water of group)water.onBeforeRender=(...args)=>{
      const time=master.material.uniforms.time.value;if(lastTime===time&&lastCamera===args[2])return;
      const visible=waters.map(w=>w.visible);waters.forEach(w=>w.visible=false);
      try{reflect(...args);lastTime=time;lastCamera=args[2];}finally{waters.forEach((w,i)=>w.visible=visible[i]);}
    };
  }
  for(const stream of streams){const pts=stream.points.filter(p=>Math.abs(p[0])<290&&p[1]>-340&&p[1]<270);if(pts.length<2)continue;const vertices:number[]=[];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2)),width=stream.tags.waterway==='river'?2.6:.7;const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;for(let j=0;j<n;j++){const quad=[];for(const t of [j/n,(j+1)/n])for(const side of [-1,1]){const x=T.MathUtils.lerp(a[0],b[0],t)-dz/len*width*side,z=T.MathUtils.lerp(a[1],b[1],t)+dx/len*width*side;quad.push([x,terrainHeight(x,z)+.025,z]);}for(const id of [0,2,1,1,2,3])vertices.push(...quad[id]);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();mesh(g,new T.MeshStandardMaterial({color:'#7db9ad',roughness:.3,side:T.DoubleSide}),scene).castShadow=false;}
  buildSettlement(scene);const structures=new T.Group();facilities(structures);scene.add(batchStatic(structures));const updateVegetation=await buildVegetation(scene,obstacles);shoreDetails(scene);
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
  return {scene,waters,sun,updateVegetation};
}
