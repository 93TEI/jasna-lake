import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--use-angle=metal']});
const report={errors:[],checks:[],reference:null};await mkdir('docs/screenshots/calibration',{recursive:true});await mkdir('docs/calibration',{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1800,height:1000}});page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
 await page.goto('http://localhost:5173/?reference=north&calibration=north');await page.locator('#loading.done').waitFor({timeout:120000});await page.waitForTimeout(1200);
 const reference=await page.evaluate(()=>window.__jasna.reference);assert.equal(reference.calibration.independentCheckCount,0);assert.equal(reference.calibration.independentChecksWithin2Percent,false);assert.equal(reference.cameraCalibrated,false);assert.ok(reference.calibration.fitRms<.002);report.checks.push('Fitted orientation/FOV active; independent validation remains false');
 await page.locator('#world').screenshot({path:'docs/screenshots/calibration/north-fit.png'});
 const photo=process.env.REFERENCE_PHOTO;
 if(photo){await page.locator('input[type=file]').setInputFiles(photo);await page.waitForFunction(()=>document.querySelector('#reference-panel img').naturalWidth>0);assert.equal(await page.evaluate(()=>window.__jasna.reference.calibration.loadedPhotoMatchesEvidence),true);const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'측정 JSON 저장'}).click();const download=await downloadPromise;const record=JSON.parse(await readFile(await download.path(),'utf8'));assert.ok(record.measurements.every(m=>Number.isFinite(m.error)));assert.equal(record.status,'unverified');report.checks.push('Original local photo SHA-256 matches, stored pixel observations load and export');}
 // A different image must not inherit the official photograph's point measurements.
 await page.locator('input[type=file]').setInputFiles({name:'test-render.png',mimeType:'image/png',buffer:await page.locator('#world').screenshot()});await page.waitForFunction(()=>window.__jasna.reference.calibration.loadedPhotoMatchesEvidence===false);assert.ok((await page.evaluate(()=>window.__jasna.reference.measurements)).every(m=>m.photo===null));report.checks.push('Different image clears source-specific observations');
 report.reference=await page.evaluate(()=>window.__jasna.reference);assert.deepEqual(report.errors,[]);
}finally{await writeFile('docs/calibration/browser-qa.json',JSON.stringify(report,null,2));await browser.close();}
