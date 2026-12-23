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
   assert.equal(await page.locator('#mt-library').count(),0);
   assert.equal(await page.locator('.mt-review-notice').count(),0);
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
   assert.match(await page.locator('#mt-guidelines').innerText(),/Class 2a/);
   assert.match(await page.locator('#mt-guidelines').innerText(),/Moderate-quality randomised evidence/);
   assert.equal(await page.locator('#mt-guidelines > .mt-advice').first().getAttribute('data-row'),'guide-19');
   assert.match(await page.locator('#mt-guidelines > .mt-advice').first().innerText(),/reasonable for selected patients with ASPECTS 0–2/);
   assert.doesNotMatch(await page.locator('body').innerText(),/Further criteria to check|Evidence reference, not clinically validated/);
   assert.match(await page.locator('#mt-guidelines').innerText(),/ASPECTS 0/);
   assert.equal(await page.locator('#mt-edges').count(),0);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   // A changed form must invalidate prior results.
   await page.locator('#site').selectOption('m3');
   assert.equal(await page.locator('#mt-case-results').isVisible(),false);
   await button.click();await page.locator('#mt-trials').waitFor();
   assert.match(await page.locator('#mt-trials').innerText(),/ORIENTAL-MeVO/);
   assert.match(await page.locator('#mt-trials').innerText(),/DISTALS/);
   assert.match(await page.locator('#mt-guidelines').innerText(),/Class 3/);
   assert.equal(await page.locator('#mt-guidelines > .mt-advice').first().getAttribute('data-row'),'guide-35');
   assert.equal(await page.locator('#mt-trials blockquote').count(),0);
   assert.equal(await page.locator('#mt-trials details[open]').count(),0);
   await page.locator('#mt-trials details.mt-case-group').filter({hasText:'ORIENTAL-MeVO'}).locator(':scope > summary').first().click();
   assert.match(await page.locator('#mt-trials').innerText(),/58.6% \/ 46.6%/);
   assert.doesNotMatch(await page.locator('#mt-trials').innerText(),/\b(LKW|LSW|lkw)\b/);
   await page.locator('#confirmed').selectOption('resolved');await button.click();
   await page.waitForFunction(()=>!document.querySelector('#mt-case-results').textContent.includes('Loading the evidence snapshot'));
   assert.equal(await page.locator('#mt-trials').count(),0);
   assert.doesNotMatch(await page.locator('#mt-case-results').innerText(),/Evidence for selected case|comparison withheld/);
   await page.getByRole('button',{name:'Reset',exact:true}).click();
   assert.equal(await page.locator('#site').inputValue(),'');
   assert.equal(await page.locator('#mt-case-results').isVisible(),false);
   await page.locator('#site').selectOption('ba');
   await page.locator('#nihss').fill('7');
   await button.click();await page.locator('#mt-guidelines').waitFor();
   assert.match(await page.locator('#mt-guidelines').innerText(),/Class 2b · Weak recommendation/);
   assert.doesNotMatch(await page.locator('#mt-case-results').innerText(),/Age not entered|Persistent occlusion not confirmed|Showing adult guideline populations/);
   assert.ok(await page.locator('#mt-guidelines > .mt-advice[data-row="guide-15"]').isVisible());
   assert.equal(await page.locator('#mt-guidelines > .mt-case-group .mt-advice').count(),0);
   assert.equal(await page.locator('#mt-ongoing').count(),0);
   assert.match(await page.locator('#mt-guidelines').innerText(),/benefit of thrombectomy within 24 hours is uncertain/);
   assert.doesNotMatch(await page.locator('#mt-guidelines').textContent(),/future investigation/);
   await page.locator('[data-row="guide-47"] .mt-review > summary').click();
   assert.equal(await page.locator('[data-row="guide-47"] blockquote strong').isVisible(),true);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   assert.doesNotMatch(await page.locator('#mt-guidelines').innerText(),/2b \/ B-R|• A7/);
   assert.equal(await page.locator('#mt-guidelines .mt-status[data-status="consistent"]').count(),0);
   await page.goto(root+route+'sources/#guide-19');
   assert.equal(await page.locator('[data-row]').count(),291);
   assert.ok(await page.locator('#guide-19').isVisible());
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log('MT browser integration checks passed (mobile and desktop).');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
