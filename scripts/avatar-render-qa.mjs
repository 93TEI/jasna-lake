import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';

const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal']});
try {
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('http://localhost:5173/avatar-render-test',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}));
 await page.goto('http://localhost:5173/avatar-render-test');
 const result=await page.evaluate(async()=>{
  const T=await import('/node_modules/.vite/deps/three.js');
  const {Avatar}=await import('/src/world/avatar.ts');const {AvatarInstances}=await import('/src/world/avatar-instances.ts');const {rewards}=await import('/src/core/rewards.ts');
  const scene=new T.Scene();scene.background=new T.Color('#9aaebb');scene.add(new T.HemisphereLight('#ffffff','#536154',2));const sun=new T.DirectionalLight('#fff4df',3);sun.position.set(4,9,-7);scene.add(sun);
  const renderer=new T.WebGLRenderer({antialias:true});renderer.setSize(800,600);const target=new T.WebGLRenderTarget(800,600);renderer.setRenderTarget(target);
  const avatars=Array.from({length:30},(_,i)=>{const a=new Avatar(scene,`hsl(${i*137%360},65%,60%)`);a.setReward(null);a.group.position.set((i%6-2.5)*1.8,0,Math.floor(i/6)*2);a.group.rotation.y=i*.19;return a;});
  const camera=new T.PerspectiveCamera(53,4/3,.1,200),pool=new AvatarInstances(scene),comparisons=[];
  const render=()=>{renderer.render(scene,camera);const pixels=new Uint8Array(800*600*4);renderer.readRenderTargetPixels(target,0,0,800,600,pixels);return {pixels,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};};
  for(const [view,position] of [[0,[0,9,-19]],[1,[15,6,9]],[2,[0,4,28]]]){
   camera.position.set(...position);camera.lookAt(0,1,4);
   avatars.forEach((a,i)=>{if(i%3===0)a.play('greet',2000);a.animate(2200+view*150,i%2===0,['idle','casting','retrieving'][i%3]);});
   const before=render();avatars.forEach(a=>pool.add(a));pool.update();const after=render();
   let differentPixels=0,maxChannelError=0;for(let i=0;i<before.pixels.length;i+=4){let different=false;for(let c=0;c<3;c++){const d=Math.abs(before.pixels[i+c]-after.pixels[i+c]);maxChannelError=Math.max(maxChannelError,d);if(d>2)different=true;}if(different)differentPixels++;}
   comparisons.push({view,beforeCalls:before.calls,afterCalls:after.calls,beforeTriangles:before.triangles,afterTriangles:after.triangles,differentPixelPct:differentPixels/(800*600)*100,maxChannelError});avatars.forEach(a=>pool.remove(a));
  }
  avatars.forEach(a=>a.dispose());render();const baselineGeometry=renderer.info.memory.geometries,remaining=[];
  for(let cycle=0;cycle<4;cycle++){
   const crowd=Array.from({length:30},(_,i)=>{const a=new Avatar(scene,'#ff9955');a.group.position.set((i%6-2.5)*1.8,0,Math.floor(i/6)*2);if(i<6)a.setReward(rewards.filter(r=>r.tier==='very-rare')[i].id);else a.setReward(null);a.animate(3000,false,'result');pool.add(a);return a;});pool.update();render();crowd.forEach(a=>{pool.remove(a);a.dispose();});render();remaining.push(renderer.info.memory.geometries);
  }
  target.dispose();renderer.dispose();return {comparisons,baselineGeometry,remaining};
 });
 assert.deepEqual(errors,[]);
 for(const c of result.comparisons){assert.ok(c.afterCalls<=c.beforeCalls*.1,JSON.stringify(c));assert.ok(c.differentPixelPct<.05,JSON.stringify(c));}
 assert.ok(result.remaining.every(n=>n===result.baselineGeometry),JSON.stringify(result));
 await writeFile('docs/avatar-render-qa.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));console.log('PASS: animated poses and colors match across three views; draw calls fall over 90%; four crowd/reward teardown cycles retain no geometry');
} finally {await browser.close();}
