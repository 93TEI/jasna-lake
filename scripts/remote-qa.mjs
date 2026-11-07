import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal']});
try{
 const page=await browser.newPage();await page.route('http://localhost:5173/remote-test',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}));await page.goto('http://localhost:5173/remote-test');
 const result=await page.evaluate(async()=>{
 const {loadTerrain}=await import('/src/world/terrain.ts');await loadTerrain();const {RemotePlayers}=await import('/src/network/remote.ts');const T=await import('/node_modules/.vite/deps/three.js');const {rewards}=await import('/src/core/rewards.ts');const scene=new T.Scene(),messages=[];const remote=new RemotePlayers(scene,s=>messages.push(s));const mythic=rewards.find(r=>r.tier==='very-rare');const at=Date.now(),now=performance.now();
 const players=Array.from({length:30},(_,i)=>({id:String(i),name:'친구'+i,color:'hsl('+i*12+',65%,60%)',x:18+i*.1,z:-60,angle:0,connected:true,fish:{phase:'result',startedAt:at,landedAt:at,waitMs:14000,target:{x:18,z:-48},result:null},emote:'show',emoteAt:at,reward:mythic.id}));
 remote.sync(players,'self');const camera=new T.PerspectiveCamera(53,1,.1,1000);camera.position.set(18,5,-72);camera.lookAt(18,2,-60);camera.updateMatrixWorld();remote.update(now+100,camera,new T.Vector3(18,0,-60));
 const detailed=[...remote.players.values()].filter(r=>r.avatar.token.children.length>0).length;const scales=[...remote.players.values()].filter(r=>r.avatar.token.children.length>0).map(r=>r.avatar.token.scale.x);let shadows=0;for(const r of remote.players.values())r.avatar.group.traverse(o=>{if(o.castShadow)shadows++;});
 const effect=i=>({eventId:String(i),playerId:'0',name:'친구',target:{x:18,z:-48},record:{id:String(i),speciesId:mythic.id,rarity:'very-rare',waitMs:14000,caughtAt:at},at});
 for(let i=0;i<6;i++)remote.mythic(effect(i),0);const pooled=remote.effects.length;remote.mythic(effect(5),0);remote.mythic({...effect(99),at:at-13000},0);const announcements=messages.length;remote.update(now+13000,camera,new T.Vector3());const visibleEffects=remote.effects.filter(f=>f.group.visible).length;
 remote.sync(players.slice(0,2),'self');remote.sync(players,'self');remote.clear();return {detailed,scales,shadows,pooled,announcements,visibleEffects,remainingObjects:scene.children.length,remainingLabels:document.querySelectorAll('.player-label').length};
 });
 assert.equal(result.detailed,6);assert.ok(result.scales.every(s=>s===2.5));assert.equal(result.shadows,0);assert.equal(result.pooled,4);assert.equal(result.announcements,6);assert.equal(result.visibleEffects,0);assert.equal(result.remainingObjects,0);assert.equal(result.remainingLabels,0);await writeFile('docs/remote-qa.json',JSON.stringify({status:'passed',...result},null,2));console.log('PASS 30 remote avatars, six detailed rewards, 2.5× mythics, four pooled effects, deduplication, expiry and cleanup');
}finally{await browser.close();}
