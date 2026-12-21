// Optional browser smoke/regression test; requires playwright and Chromium.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const root = process.env.NEUROTOOL_TEST_URL || 'http://127.0.0.1:8047';
const paths = [...fs.readFileSync('sitemap.xml','utf8').matchAll(/<loc>https:\/\/www\.neurotool\.org(\/prediction\/[^<]*)<\/loc>/g)].map(m=>m[1]);
(async () => {
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  for(const route of paths){
   const resp=await page.goto(root+route);
   assert.equal(resp.status(),200,route);
   assert.equal(await page.locator('h1').count(),1);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,route+' horizontal overflow');
   if(route==='/prediction/'||route==='/prediction/mechanical-thrombectomy/')continue;
   await page.waitForFunction(()=>window.predictionApp && !document.getElementById('prediction-app').hasAttribute('v-cloak'));
   await page.getByRole('button',{name:'Calculate',exact:true}).click();
   assert.ok(!(await page.locator('section[aria-label="Calculation results"]').innerText()).includes('NaN'),route+' blank');
   await page.evaluate(()=>{
    const app=window.predictionApp;
    for(const v of app.fields) {
     v.selected=v.options?v.options[0].value:v.name==='normal'?5:v.name==='stenosis'?2:v.name.toLowerCase()==='age'?55:4;
    }
   });
   await page.getByRole('button',{name:'Calculate',exact:true}).click();
   assert.ok(await page.locator('section[aria-label="Calculation results"] article').count(),route+' result');
   await page.getByRole('button',{name:'Reset',exact:true}).click();
   assert.equal(await page.locator('section[aria-label="Calculation results"]').count(),0,route+' reset');
   console.log(route,'passed');
  }
  const legacy={'Unruptured aneurysm':'unruptured-aneurysm','Dural Arteriovenous Fistula':'dural-arteriovenous-fistula','Arteriovenous Malformation':'arteriovenous-malformation','Carotid stenosis':'nascet','Intracranial hypotension':'bern'};
  for (const [old,slug] of Object.entries(legacy)){
   await page.goto(root+'/calc.html?search='+encodeURIComponent(old));
   await page.waitForURL(root+'/prediction/'+slug+'/');
  }
  await page.goto(root+'/calc.html?search=unknown');
  await page.waitForURL(root+'/prediction/');
  // Test real control interaction and a known arithmetic result in NASCET.
  for (const width of [390, 1280]){
   await page.setViewportSize({width,height:900});
   await page.goto(root+'/prediction/nascet/');
   await page.locator('#field-0').fill('2');
   await page.locator('#field-1').fill('5');
   await page.getByRole('button',{name:'Calculate',exact:true}).click();
   assert.match(await page.locator('article').innerText(),/60%/);
   await page.locator('#field-1').fill('0');
   await page.getByRole('button',{name:'Calculate',exact:true}).click();
   assert.equal(await page.locator('article').count(),0);
   await page.goto(root+'/prediction/phases/');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   await page.screenshot({path:'/tmp/prediction-'+width+'.png',fullPage:true});
  }
  assert.deepEqual(errors,[]);
  console.log('Browser checks passed: all routes and redirects, mobile and desktop, input and reset.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
