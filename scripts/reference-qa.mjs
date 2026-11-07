import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
const stage=process.argv[2]??'after';if(!['before','after'].includes(stage))throw Error('before|after');
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--use-angle=metal']});
const directory=`docs/screenshots/reference/${stage}`;await mkdir(directory,{recursive:true});const report={stage,errors:[],views:[],checks:[]};
try{
 for(const id of ['north','resort','link','ibex']){
  const page=await browser.newPage({viewport:{width:1800,height:1000}});page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
  await page.goto('http://localhost:5173/?reference='+id);await page.locator('#loading.done').waitFor({state:'attached',timeout:120000});const readyMs=await page.evaluate(()=>performance.now());await page.waitForTimeout(1500);
  await page.locator('#world').screenshot({path:`${directory}/${id}.png`});
  const performance=await page.evaluate(async()=>{const times=[];let last=globalThis.performance.now();for(let i=0;i<20;i++){await new Promise(requestAnimationFrame);const now=globalThis.performance.now();times.push(now-last);last=now;}return {meanFrameMs:times.reduce((a,b)=>a+b)/times.length,p95FrameMs:times.sort((a,b)=>a-b)[18]};});
  report.views.push({readyMs,...await page.evaluate(()=>window.__jasna),performance});
  if(id==='north'&&stage==='after'){
   await page.locator('input[type=file]').setInputFiles({name:'test-render.png',mimeType:'image/png',buffer:await page.locator('#world').screenshot()});await page.waitForFunction(()=>document.querySelector('#reference-panel img').naturalWidth>0);
   const photo=page.locator('.photo-frame canvas');await photo.click({position:{x:200,y:180}});
   const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'측정 JSON 저장'}).click();const download=await downloadPromise;const measured=JSON.parse(await readFile(await download.path(),'utf8'));
   assert.equal(measured.status,'unverified');assert.ok(Number.isFinite(measured.measurements[0].error));assert.equal(measured.cameraCalibrated,false);
   report.checks.push('Local image, landmark measurement, JSON download; unverified status retained');
   await page.screenshot({path:`${directory}/comparison-ui.png`});
   await page.setViewportSize({width:390,height:844});await page.waitForTimeout(600);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
   const box=await page.locator('.render-frame').boundingBox();assert.ok(Math.abs(box.width/box.height-1920/1281)<.01);report.checks.push('Mobile comparison layout retains aspect ratio without horizontal overflow');
  }
  await page.close();console.log(stage,id);
 }
 assert.deepEqual(report.errors,[]);
}finally{await writeFile(`docs/reference-${stage}.json`,JSON.stringify(report,null,2));await browser.close();}
