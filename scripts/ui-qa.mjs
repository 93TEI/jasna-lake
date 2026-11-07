import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--use-angle=metal']});
const errors=[],checks=[];
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://localhost:5173/');await page.locator('#loading.done').waitFor({state:'attached',timeout:120000});
 await mkdir('docs/screenshots/ui',{recursive:true});
 for(const [width,height] of [[390,844],[320,740],[844,390],[1440,900]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(400);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  for(const id of ['cast','greet','show','journal','sound','help']){const r=await page.locator('#'+id).boundingBox();assert.ok(r&&r.x>=0&&r.y>=0&&r.x+r.width<=width+1&&r.y+r.height<=height+1,`${id} within ${width}x${height}`);assert.ok(r.width>=44&&r.height>=44,`${id} touch target`);}
  await page.screenshot({path:`docs/screenshots/ui/${width}x${height}.png`});
  await page.locator('#journal').click();assert.equal(await page.locator('.discovery:visible').count(),30);
  for(const tier of ['common','rare','very-rare']){await page.locator(`[data-filter="${tier}"]`).click();assert.equal(await page.locator('.discovery:visible').count(),10);assert.equal(await page.locator(`[data-filter="${tier}"]`).getAttribute('aria-pressed'),'true');}
  await page.locator('[data-filter="all"]').click();await page.screenshot({path:`docs/screenshots/ui/journal-${width}x${height}.png`});
  assert.ok(await page.locator('#journal-modal').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await page.getByRole('button',{name:'도감 닫기'}).click();checks.push(`${width}x${height}: controls in viewport, 44px targets, journal filters, no horizontal overflow`);
 }
 assert.deepEqual(errors,[]);
}finally{await writeFile('docs/ui-qa.json',JSON.stringify({checks,errors},null,2));await browser.close();}
