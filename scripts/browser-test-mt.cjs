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
   assert.equal(await page.locator('#confirmed').count(),0);
   assert.ok(await page.getByLabel('Current confirmed occlusion location').isVisible());
   assert.equal(await page.locator('#disabling,#severe').count(),0);
   const deficit=page.getByLabel('Clinical deficit');
   assert.equal(await deficit.count(),1);
   const defaultLabel=()=>page.locator('#mt-deficit-default').textContent();
   assert.equal(await defaultLabel(),'Not assessed');
   for(const [score,label] of [['2','Not assessed'],['6','Not assessed (likely disabling)'],['9','Not assessed (likely disabling)'],['10','Disabling (inferred from NIHSS ≥10)'],['42','Disabling (inferred from NIHSS ≥10)']]){
    await page.locator('#nihss').fill(score);
    assert.equal(await defaultLabel(),label);assert.equal(await deficit.inputValue(),'');
   }
   await deficit.selectOption('non-disabling');await page.locator('#nihss').fill('15');
   assert.equal(await deficit.inputValue(),'non-disabling');
   await deficit.selectOption('unknown');await page.locator('#nihss').fill('10');
   assert.equal(await deficit.inputValue(),'unknown');
   await deficit.selectOption('');
   await page.locator('#nihss').fill('');
   assert.equal(await defaultLabel(),'Not assessed');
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
   assert.equal(await page.locator('#mt-guidelines > .mt-advice').first().getAttribute('data-row'),'guide-36');
   assert.ok(await page.locator('#mt-trials > .mt-advice > blockquote').count()>0);
   assert.doesNotMatch(await page.locator('#mt-trials').innerText(),/Overall trial results/);
   assert.equal(await page.locator('#mt-trials details[open]').count(),0);
   const trial=page.locator('#mt-trials > .mt-advice[data-trial="ORIENTAL-MeVO"]');
   const device=page.locator('#mt-guidelines .mt-guideline-branch[data-row="guide-26"]');
   assert.equal(await page.locator('#mt-guidelines > .mt-advice').count(),2);
   assert.ok(await page.locator('#mt-guidelines > .mt-advice[data-row="guide-36"] .mt-guideline-branch[data-row="guide-35"]').isVisible());
   assert.ok(await device.isVisible());
   const svin=page.locator('#mt-guidelines > .mt-advice[data-guideline="SVIN 2026"]');
   const aha=page.locator('#mt-guidelines > .mt-advice[data-row="guide-23"]');
   assert.equal(await svin.getAttribute('data-tone'),'support');
   assert.equal(await svin.locator(':scope > .mt-scope').count(),0);
   assert.ok(await svin.locator(':scope > blockquote .mt-quote-link').isVisible());
   assert.match(await svin.locator(':scope > blockquote .mt-quote-link').getAttribute('href'),/10.1161\/SVIN.125.002314/);
   assert.ok(await trial.locator(':scope > blockquote .mt-quote-link').isVisible());
   assert.match(await trial.locator(':scope > blockquote .mt-quote-link').getAttribute('href'),/10.1056\/NEJMoa2514120/);
   assert.equal(await svin.getAttribute('data-direction'),'support');
   assert.equal(await aha.getAttribute('data-tone'),'against');
   assert.doesNotMatch(await aha.locator(':scope > h3').innerText(),/ if:$/);
   assert.doesNotMatch(await device.locator('h4').innerText(),/ if:$/);
   assert.match(await device.innerText(),/Scope to confirm:/);
   assert.match(await svin.locator(':scope > h3').innerText(),/ if:$/);
   assert.match(await svin.innerText(),/Routine use/);
   assert.equal(await svin.evaluate(el=>getComputedStyle(el).borderLeftColor),'rgb(18, 101, 70)');
   assert.equal(await svin.locator(':scope > h3').evaluate(el=>getComputedStyle(el).color),'rgb(18, 101, 70)');

   assert.equal(await device.getAttribute('data-tone'),'against');
   assert.equal(await trial.getAttribute('data-tone'),'support');
   assert.equal(await page.locator('#mt-guidelines > .mt-advice[data-row="guide-23"]').evaluate(el=>getComputedStyle(el).borderLeftWidth),await trial.evaluate(el=>getComputedStyle(el).borderLeftWidth));
   assert.equal(await page.locator('#mt-guidelines > .mt-advice[data-row="guide-23"] > h3').evaluate(el=>getComputedStyle(el).fontSize),await trial.locator('h3').evaluate(el=>getComputedStyle(el).fontSize));
   assert.match(await trial.innerText(),/58.6% vs 46.6%/);
   assert.ok(await trial.locator('.mt-pending').count()>0);
   assert.doesNotMatch(await page.locator('#mt-case-results').innerText(),/Incomplete comparison/);
   await trial.locator('.mt-review > summary').click();
   assert.match(await page.locator('#mt-trials').innerText(),/58.6% \/ 46.6%/);
   assert.doesNotMatch(await page.locator('#mt-trials').innerText(),/\b(LKW|LSW|lkw)\b/);
   await page.locator('#deficit').selectOption('disabling-not-severe');await button.click();
   await svin.waitFor();
   assert.equal(await svin.getAttribute('data-tone'),'against');
   assert.match(await svin.locator(':scope > h3').innerText(),/Routine thrombectomy is not recommended/);
   assert.equal(await svin.evaluate(el=>getComputedStyle(el).borderLeftColor),'rgb(146, 46, 53)');
   await page.locator('#site').selectOption('resolved');await button.click();
   await page.waitForFunction(()=>!document.querySelector('#mt-case-results').textContent.includes('Loading the evidence snapshot'));
   assert.equal(await page.locator('#mt-trials').count(),0);
   for(const site of ['none','suspected','multi']){
    await page.locator('#site').selectOption(site);await button.click();
    await page.waitForFunction(()=>!document.querySelector('#mt-case-results').textContent.includes('Loading the evidence snapshot'));
    assert.equal(await page.locator('#mt-trials').count(),0);
   }
   assert.doesNotMatch(await page.locator('#mt-case-results').innerText(),/Evidence for selected case|comparison withheld/);
   await page.getByRole('button',{name:'Reset',exact:true}).click();
   assert.equal(await page.locator('#site').inputValue(),'');
   await page.waitForFunction(()=>document.querySelector('#mt-deficit-default').textContent==='Not assessed');
   assert.equal(await deficit.inputValue(),'');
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
   
   assert.ok(await page.locator('[data-guideline="ESO/ESMINT 2024"] blockquote strong').first().isVisible());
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
