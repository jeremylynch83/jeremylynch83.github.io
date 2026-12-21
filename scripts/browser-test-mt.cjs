// Optional Playwright integration test. Serve the repository root first.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const root=process.env.NEUROTOOL_TEST_URL||'http://127.0.0.1:8047';
const route='/prediction/mechanical-thrombectomy/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  for(const width of [390,1280]){
   const page=await browser.newPage({viewport:{width,height:844}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const response=await page.goto(root+route);
   assert.equal(response.status(),200);
   assert.equal(await page.locator('#mt-library [data-row]').count(),291);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   const button=page.getByRole('button',{name:'Compare evidence',exact:true});
   await button.click();assert.equal(await page.locator('#mt-errors').isVisible(),true);
   await page.locator('#site').selectOption('m1');
   await page.locator('#confirmed').selectOption('confirmed');
   await page.locator('#age').fill('65');await page.locator('#nihss').fill('15');await page.locator('#mrs').selectOption('0');
   await page.locator('#aspects').fill('0');await page.locator('#hours').fill('4');
   await page.locator('#startClock').selectOption('onset');await page.locator('#endClock').selectOption('presentation');
   await page.locator('#mt-imaging summary').click();await page.locator('#mass').selectOption('no');await page.locator('#imaging').selectOption('ncct');
   await button.click();
   await page.locator('#mt-guidelines').waitFor();
   assert.match(await page.locator('#mt-guidelines').innerText(),/2a \/ B-R/);
   assert.match(await page.locator('#mt-edges').innerText(),/ASPECTS 0/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   // A changed form must invalidate prior results.
   await page.locator('#site').selectOption('m3');
   assert.equal(await page.locator('#mt-case-results').isVisible(),false);
   await button.click();await page.locator('#mt-trials').waitFor();
   assert.match(await page.locator('#mt-trials').innerText(),/ORIENTAL-MeVO/);
   assert.match(await page.locator('#mt-trials').innerText(),/DISTALS/);
   assert.match(await page.locator('#mt-guidelines').innerText(),/III \/ B-R/);
   await page.locator('#confirmed').selectOption('resolved');await button.click();
   await page.locator('#mt-guidelines').waitFor();
   assert.match(await page.locator('#mt-case-results').innerText(),/comparison withheld/);
   assert.equal(await page.locator('#mt-trials .mt-case-group').count(),0);
   await page.getByRole('button',{name:'Reset',exact:true}).click();
   assert.equal(await page.locator('#site').inputValue(),'');
   assert.equal(await page.locator('#mt-case-results').isVisible(),false);
   await page.locator('#mt-search').fill('ORIENTAL-MeVO');
   assert.match(await page.locator('#mt-search-count').innerText(),/\d+ entries/);
   assert.ok(await page.locator('#library-trial').isVisible());
   await page.getByRole('button',{name:'Clear',exact:true}).click();
   assert.equal(await page.locator('#mt-search-count').innerText(),'291 entries');
   const guideRow=page.locator('#guide-19');
   await page.goto(root+route+'#guide-19');
   assert.equal(await guideRow.isVisible(),true);
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log('MT browser integration checks passed (mobile and desktop).');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
