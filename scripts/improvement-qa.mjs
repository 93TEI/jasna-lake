import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {writeFile,mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--use-angle=metal']});
const errors=[],checks=[],report={errors,checks};
try{
 const page=await browser.newPage({viewport:{width:1600,height:1000}});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto('http://localhost:5173/?inspect=statue');await page.locator('#loading.done').waitFor({state:'attached',timeout:120000});await page.waitForTimeout(800);
 const reference=await page.evaluate(()=>window.__jasna.reference);assert.equal(reference.view.id,'statue');const point=reference.view.landmarks[0].position;assert.ok(point[0]<-39&&point[2]<-58);checks.push('Statue inspection uses the mapped north-west shoreline location');
 await mkdir('docs/screenshots/improvements',{recursive:true});await page.locator('#world').screenshot({path:'docs/screenshots/improvements/statue.png'});
 report.statue=reference;
 await page.goto('http://localhost:5173/?reference=resort');await page.locator('#loading.done').waitFor({state:'attached',timeout:120000});await page.waitForTimeout(800);await page.locator('#world').screenshot({path:'docs/screenshots/reference/after/resort.png'});checks.push('Resort balcony and bridge shoulder shader/geometry render without console errors');
 assert.deepEqual(errors,[]);
}finally{await writeFile('docs/improvement-browser.json',JSON.stringify(report,null,2));await browser.close();}
