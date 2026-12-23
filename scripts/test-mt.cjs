const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const data=require('../data/mt/evidence.json');
const engine=require('../js/mt-evidence-engine.js');
const sheets=Object.fromEntries(data.sheets.map(s=>[s.id,s]));
const path='/prediction/mechanical-thrombectomy/';
const html=fs.readFileSync(__dirname+'/..'+path+'index.html','utf8');
const archive=fs.readFileSync(__dirname+'/..'+path+'sources/index.html','utf8');
const base={site:'m1',confirmed:'confirmed',age:65,nihss:15,mrs:0,hours:4,startClock:'onset',endClock:'presentation',aspects:8,mass:'no',flags:[]};
const result=c=>engine.compare(data,{...base,...c});
const status=(kind,i,c)=>engine.review(kind,i,{...base,...c}).status;
const has=(r,kind,i)=>r[kind].some(x=>x.row.row===i);
test('all nine workbook sheets, 291 source rows and 342 hyperlinks are preserved',()=>{
 const counts={edge:61,guide:57,gquote:43,trial:35,result:22,tquote:20,extra:19,note:29,ongoing:5};
 assert.equal(data.sheets.length,9);
 assert.equal(data.sha256,engine.evidenceSHA);
 assert.throws(()=>engine.compare({...data,sha256:'changed'},base),/snapshot has changed/);
 let rows=0,links=0;
 const ids=new Set();
 for(const s of data.sheets){
  assert.equal(s.rows.length,counts[s.id]);
  for(const row of s.rows){
   rows++;assert(!ids.has(row.id));ids.add(row.id);
   assert.deepEqual(Object.keys(row.values),s.headers);
   assert.ok(archive.includes('id="'+row.id+'"'));
   assert.ok(archive.includes('workbook row '+row.row));
   for(const key of Object.keys(row.links)){
    links++;assert.ok(row.links[key].startsWith('https://'));
    assert.ok(row.values[key]!==null);
   }
   if(engine.maps[s.id])assert.ok(engine.maps[s.id][row.row],row.id);
  }
 }
 assert.equal(rows,291);assert.equal(links,342);
 assert.equal((archive.match(/data-row="/g)||[]).length,297);
 const quotes=new Set(sheets.gquote.rows.map(r=>r.values['Quote ID']));
 for(const r of sheets.guide.rows)for(const id of r.values['Quote IDs'].split(' + '))assert.ok(quotes.has(id),id);
 for(const r of sheets.trial.rows){
  assert.ok(sheets.result.rows.some(x=>x.values['Trial paper']===r.values['Trial paper']));
  assert.ok(sheets.tquote.rows.some(x=>x.values['Trial paper']===r.values['Trial paper']));
 }
 assert.ok(!html.includes('Draft for independent clinical review'));
 assert.ok(!html.includes('Complete evidence library'));
 assert.equal((html.match(/data-row="/g)||[]).length,0);
 assert.ok(archive.includes('name="robots" content="noindex"'));
 assert.ok(html.includes('href="https://www.neurotool.org'+path+'"'));
 assert.ok(!html.includes('google-analytics'));
});
test('classic early ICA/M1 and large core preserve grade-specific criteria',()=>{
 assert.equal(status('guide',16,{}),'consistent');
 assert.equal(status('guide',19,{aspects:0}),'consistent');
 assert.equal(status('guide',16,{aspects:0}),'different');
 assert.equal(status('guide',19,{aspects:0,age:80}),'different');
 assert.equal(status('guide',19,{aspects:0,mass:null}),'check');
 assert.equal(status('guide',19,{aspects:0,mass:'yes'}),'different');
 assert.equal(status('guide',19,{aspects:0,age:79.99,hours:6}),'consistent');
 assert.equal(status('guide',19,{aspects:0,hours:6.01}),'different');
 const r=result({aspects:0});assert.ok(has(r,'edge',7));assert.ok(has(r,'edge',8));assert.ok(has(r,'extra',7));
 assert.ok(has(r,'guide',16)); // differing grade not hidden
});
test('late low ASPECTS NCCT-only, no advanced imaging required on relevant routes',()=>{
 let c={aspects:3,hours:10,imaging:'ncct',core:null,mismatch:null,startClock:'onset',endClock:'presentation'};
 assert.equal(status('guide',42,c),'consistent');
 assert.equal(status('guide',43,c),'different');
 assert.equal(status('guide',44,{...c,aspects:0}),'consistent');
 assert.equal(status('guide',42,{...c,aspects:0}),'different');
 assert.equal(status('guide',18,c),'consistent');
 assert.equal(status('guide',10,{...c,startClock:'lkw',endClock:'assessment',hours:15,mismatch:null}),'different'); // perf not available
 assert.ok(has(result(c),'extra',10));
});
test('low NIHSS including zero, MILD-MT, and explicit perfusion criteria',()=>{
 let c={nihss:0,aspects:8,hours:6,endClock:'randomisation',mrs:0,imaging:'ctp',core:50,mismatch:50,platelets:100};
 assert.equal(status('trial',7,c),'consistent');
 assert.equal(status('trial',7,{...c,core:50.001}),'different');
 assert.equal(status('trial',7,{...c,mismatch:49.999}),'different');
 assert.equal(status('trial',7,{...c,core:null}),'check');
 assert.equal(status('trial',7,{...c,nihss:6}),'different');
 assert.ok(has(result(c),'edge',12));
 assert.ok(has(result(c),'guide',53));
 assert.equal(status('guide',16,{nihss:0}),'different');
});
test('M2 exact 50% definitions, distal M2, M3/M4, ACA and PCA conflicts',()=>{
 let c={site:'m2',m2position:'proximal',dominance:'exact50',disabling:'yes',salvage:'yes',favourable:'yes'};
 assert.equal(status('guide',22,c),'consistent');
 assert.equal(status('guide',30,c),'check');
 assert.ok(has(result(c),'edge',43));assert.ok(has(result(c),'edge',44));
 const distal={...c,m2position:'distal',dominance:'nondominant'};
 assert.equal(status('guide',22,distal),'different');
 assert.equal(status('guide',23,distal),'consistent');
 assert.equal(status('guide',30,distal),'consistent');
 let m3=result({site:'m3',severe:'yes',favourable:'yes',response:'poor'});
 for(const i of [23,35,36])assert.ok(has(m3,'guide',i));
 for(const i of [33,34,35,36,37,38,39,41])assert.ok(has(m3,'trial',i));
 assert.ok(has(m3,'extra',12));assert.ok(has(m3,'edge',21));
 for(const [site,ids] of [['a2',[37,38]],['p1',[39,40]]])for(const i of ids)assert.ok(has(result({site}),'guide',i));
 assert.ok(has(result({site:'m4'}),'guide',35));
 assert.ok(has(result({site:'m4'}),'guide',36));
});
test('ORIENTAL, DISTALS, DISCOUNT, ongoing trials and time endpoints',()=>{
 let c={site:'m2',dominance:'codominant',diameter:2,isolated:'yes',platelets:50,imaging:'ctp',hours:6,startClock:'lkw',endClock:'randomisation'};
 assert.equal(status('trial',38,c),'consistent');
 assert.equal(status('trial',38,{...c,diameter:2.01}),'different');
 assert.equal(status('trial',39,c),'different');
 assert.equal(status('trial',39,{...c,hours:6.01,territory:49}),'consistent');
 assert.equal(status('trial',39,{...c,hours:24,territory:49}),'different');
 assert.equal(status('trial',38,{...c,startClock:'onset',endClock:'presentation'}),'check');
 let r=result({site:'m3'});
 assert.equal(r.ongoing.length,5);
 for(const name of ['ESCAPE-MeVO','DISTAL','DISCOUNT','ORIENTAL-MeVO','DISTALS'])assert.ok(r.trial.some(x=>x.row.values['Trial paper']===name));
 let d={site:'m3',age:65,nihss:2,aphasiaVision:'yes',disabling:'yes',mrs:2,imaging:'ctp',diameter:1.5,tmax4:10,core:5,platelets:50,isolated:'yes',tandem:'no',ivtDistals:'yes',hours:24,startClock:'lkw',endClock:'treatment'};
 assert.equal(status('trial',41,d),'consistent');
 assert.equal(status('trial',41,{...d,aphasiaVision:'no'}),'different');
});
test('isolated cervical and subterminal ICA remain distinct, tandem and pseudo-occlusion contextual',()=>{
 let r=result({site:'ica-e'});
 assert.ok(!has(r,'guide',16));
 for(const i of [27,28,29])assert.ok(has(r,'edge',i));
 assert.ok(has(r,'trial',15));assert.ok(has(r,'trial',16));assert.ok(has(r,'extra',11));
 r=result({site:'ica-i'});assert.ok(has(r,'edge',41));assert.ok(has(r,'extra',14));
 r=result({tandem:'yes',flags:['pseudo']});assert.ok(has(r,'guide',27));assert.ok(has(r,'edge',30));assert.ok(has(r,'edge',42));assert.ok(has(r,'extra',15));
});
test('posterior thresholds, differing pc-ASPECTS cutoffs and basilar severity',()=>{
 let c={site:'ba',nihss:10,pc:6,hours:12,startClock:'onset',endClock:'treatment'};
 assert.equal(status('guide',24,c),'consistent');
 assert.equal(status('guide',25,c),'different');
 assert.equal(status('guide',45,{...c,pc:6}),'different');
 assert.equal(status('guide',48,{...c,pc:6}),'consistent');
 assert.equal(status('guide',25,{...c,nihss:6}),'consistent');
 assert.equal(status('guide',25,{...c,nihss:5}),'different');
 assert.ok(has(result({...c,nihss:6,pc:6}),'edge',16));
 assert.ok(has(result({...c,pc:6}),'edge',37));
 assert.ok(has(result({...c,baposition:'distal'}),'edge',46));
 assert.equal(status('trial',32,{site:'biva',age:80,mrs:1,nihss:6,pc:6,pmi:2,platelets:50,ivt:'given',hours:24,startClock:'lkw-no-vertigo',endClock:'treatment'}),'consistent');
});
test('late window LATE-MT, very large core, mismatch and age/disability',()=>{
 const c={site:'m1',hours:72,endClock:'presentation',startClock:'lkw',age:65,nihss:6,core:49.9,mismatch:15,ratio:1.8,imaging:'ctp',platelets:50};
 assert.equal(status('trial',40,c),'consistent');
 assert.equal(status('trial',40,{...c,hours:72.1}),'different');
 assert.equal(status('trial',40,{...c,core:50}),'different');
 assert.ok(has(result(c),'edge',39));assert.ok(has(result(c),'extra',23));
 assert.equal(status('guide',21,{mrs:4}),'consistent');assert.equal(status('guide',21,{mrs:5}),'different');
 assert.ok(has(result({mrs:4}),'edge',50));assert.ok(has(result({mrs:4}),'extra',17));
 assert.ok(has(result({age:85}),'guide',56));
 assert.ok(has(result({core:150}),'edge',35));assert.ok(has(result({core:150}),'extra',8));
});
test('recanalised, suspected, unidentified, child do not run adult comparison; incomplete entries browse source criteria',()=>{
 for(const c of [{confirmed:'resolved'},{confirmed:'suspected'},{site:'none'},{site:'multi'},{age:5}]){
  const r=result(c);assert.equal(r.activeTarget,false);assert.equal(r.guide.length,0);assert.equal(r.trial.length,0);
 }
 for(const c of [{age:null},{confirmed:null},{age:null,confirmed:null}]){
   const r=result(c);assert.equal(r.activeTarget,false);assert.equal(r.contextOnly,true);
   assert.ok(r.guide.length>0);assert.ok(r.trial.length>0);
   for(const kind of ['guide','trial','ongoing']) assert.ok(r[kind].every(x=>x.status!=='consistent'));
 }
 const noTarget=result({site:'none',confirmed:'resolved',flags:['improved']});
 assert.ok(has(noTarget,'edge',53));assert.ok(has(noTarget,'extra',19));assert.ok(has(noTarget,'edge',52));
 const child=result({age:6});assert.ok(has(child,'edge',58));assert.ok(has(child,'edge',59));assert.ok(has(child,'edge',60));
 const mult=result({site:'multi'});assert.ok(has(mult,'edge',47));assert.ok(has(mult,'edge',48));
});
test('all non-imaging special edge cases and links surface in their contexts',()=>{
 const c={flags:['pseudo','multiple','improved','deteriorated','reocclusion','repeat','thrombocytopenia','connective','surgery','endocarditis','pregnancy']};
 const r=result(c);
 for(const i of [42,47,48,52,54,55,56,61,62,63,64,65])assert.ok(has(r,'edge',i),'edge '+i);
 for(const i of [57,58,59,60,61,62])assert.ok(has(r,'guide',i),'guide '+i);
 for(const i of [15,16,18,20,21,22])assert.ok(has(r,'extra',i),'extra '+i);
 const p=result({platelets:19});assert.ok(has(p,'edge',61));
});
test('different clock or missing values never become agreement',()=>{
 assert.equal(status('guide',16,{hours:4,startClock:'lkw',endClock:'puncture'}),'check');
 assert.equal(status('guide',16,{nihss:null}),'check');
 assert.equal(status('guide',16,{aspects:0}),'different');
 assert.equal(status('guide',16,{aspects:null}),'check');
 assert.equal(status('trial',8,{age:80,nihss:10,core:21,hours:12,startClock:'lkw',endClock:'randomisation',imaging:'ctp'}),'different');
 assert.equal(status('trial',8,{age:80,nihss:10,core:20.99,platelets:50,territory:30,hours:12,startClock:'lkw',endClock:'randomisation',imaging:'ctp'}),'consistent');
});

test('reviewed original passage links cover all guidelines, trial selectors, trial papers and context records',()=>{
 const passages=require('../data/mt/passages.json');
 assert.equal(passages.version,1);
 let n=0,trialQuotes=0;
 const bySource=new Map();
 for(const id of ['guide','edge','trial','gquote','tquote','extra','ongoing']){
  for(const row of sheets[id].rows){
   const p=passages.records[row.id];
   assert.ok(p,row.id);n++;
   assert.ok(p.url.startsWith('https://'),row.id);
   assert.ok(p.location,row.id);
   for(const extra of p.additionalLinks||[])assert.ok(extra.url.startsWith('https://'));
   const q=p.quotation;
   if(id==='tquote'){assert.ok(q,row.id);trialQuotes++;}
   if(!q)continue;
   assert.ok(q.text.endsWith('.'),row.id);
   assert.ok(q.emphasis.length>0,row.id);
   for(const phrase of q.emphasis)assert.ok(q.text.includes(phrase),row.id);
   assert.ok(q.url.startsWith('https://'),row.id);
   assert.ok(q.location,row.id);
   if(!bySource.has(q.source))bySource.set(q.source,new Set());
   bySource.get(q.source).add(q.text);
  }
 }
 assert.equal(n,240);assert.equal(trialQuotes,20);
 for(const [source,quotes] of bySource){
  assert.ok([...quotes].join(' ').split(/\s+/).length<=25,source);
 }
});

test('summary quotations are short reviewed source passages with valid emphasis and explicit excerpt markers',()=>{
 const {records}=require('../data/mt/passages.json');
 const {trialQuotes,trials}=require('../js/mt-guidance.js');
 assert.deepEqual(Object.keys(trialQuotes).sort(),Object.keys(trials).sort());
 const reviewed=Object.values(records).filter(p=>p.summaryQuotation);
 assert.ok(reviewed.length>=20);
 for(const p of reviewed){
  const q=p.summaryQuotation;
  assert.match(q.url,/^https:\/\//);
  assert.match(q.reviewDate,/^\d{4}-\d{2}-\d{2}$/);
  assert.ok(q.location&&q.text&&q.text.split(/\s+/).length<=25);
  assert.ok(q.emphasis.length&&q.emphasis.every(x=>q.text.includes(x)));
  if(!q.text.endsWith('.'))assert.equal(q.trailingEllipsis,true);
 }
});

test('clinical-deficit defaults apply at NIHSS 10, never infer severity or low-score non-disability',()=>{
 for(const score of [null,undefined,'',0,2,5,6,9,-1,43,10.5,NaN]){
  assert.deepEqual(engine.deficitAssessment(score,null),{disabling:null,severe:null,disablingInferred:false});
 }
 for(const score of [10,15,42]){
  assert.deepEqual(engine.deficitAssessment(score,null),{disabling:'yes',severe:null,disablingInferred:true});
 }
 assert.equal(engine.deficitDefaultLabel(5),'Not assessed');
 assert.equal(engine.deficitDefaultLabel(6),'Not assessed (likely disabling)');
 assert.equal(engine.deficitDefaultLabel(9),'Not assessed (likely disabling)');
 assert.match(engine.deficitDefaultLabel(10),/Disabling \(inferred from NIHSS ≥10\)/);
 assert.equal(engine.deficitDefaultLabel(null),'Not assessed');
 for(const score of [null,2,10,42]){
  for(const [choice,disabling,severe] of [
   ['unknown',null,null],['non-disabling','no','no'],['disabling','yes',null],
   ['disabling-not-severe','yes','no'],['severe','yes','yes']
  ])assert.deepEqual(engine.deficitAssessment(score,choice),{disabling,severe,disablingInferred:false});
 }
});

test('inference is provisional guideline evidence, not a substitute for trial-specific functional assessment',()=>{
 const c={...base,site:'m3',nihss:10,...engine.deficitAssessment(10,null)};
 const m3=engine.review('guide',36,c);
 assert.equal(m3.checks.find(x=>x.field==='severe').status,'check');
 const canada=engine.review('guide',51,{...c,site:'m1'});
 const dis=canada.checks.find(x=>x.field==='disabling');
 assert.equal(dis.status,'consistent');assert.equal(dis.inferred,true);
 assert.match(dis.label,/inferred from NIHSS ≥10/);
 const distals=engine.review('trial',41,c);
 assert.equal(distals.checks.find(x=>x.field==='disabling').status,'check');
 const assessed=engine.review('trial',41,{...c,...engine.deficitAssessment(10,'disabling')});
 assert.equal(assessed.checks.find(x=>x.field==='disabling').status,'consistent');
 const escape=engine.review('trial',33,c);
 assert.equal(escape.checks.find(x=>x.rule?.type==='any').status,'consistent');
 const svin=engine.review('guide',33,{...base,site:'m2',m2position:'distal',nihss:6,...engine.deficitAssessment(6,null)});
 assert.equal(svin.status,'check');
});

test('CT ASPECTS 0–2 excludes SELECT2 irrespective of measured core; ANGEL and LASTE have distinct entry routes',()=>{
 const c={imaging:'ctp',core:80,platelets:150,hours:4,startClock:'onset',endClock:'randomisation',mrs:0,mass:'no'};
 for(const aspects of [0,1,2]){
  for(const i of [7,11,13,14,15,16,17,19,20])assert.equal(status('trial',i,{...c,aspects}),'different',`${i} ASPECTS ${aspects}`);
  assert.equal(status('trial',18,{...c,aspects}),'consistent');
  assert.equal(status('trial',21,{...c,aspects}),'consistent');
  assert.equal(status('trial',22,{...c,aspects,age:81}),'different');
  assert.equal(status('trial',25,{...c,aspects}),(aspects===2?'consistent':'different'));
  assert.equal(status('trial',18,{...c,aspects,core:69.99}),'different');
  assert.equal(status('trial',18,{...c,aspects,core:100}),'consistent');
  assert.equal(status('trial',18,{...c,aspects,core:100.01}),'different');
  assert.equal(status('trial',18,{...c,aspects,core:null}),'check');
  assert.match(engine.review('trial',18,{...base,...c,aspects,core:null}).cautions.join(' '),/70–100/);
  assert.equal(status('trial',18,{...c,aspects,imaging:'ncct'}),'different');
  assert.equal(status('trial',16,{...c,aspects,imaging:'mri'}),'check','MRI is not a CT score');
 }
 for(const aspects of [3,4,5]){
  assert.equal(status('trial',15,{...c,aspects,endClock:'puncture'}),'consistent');
  assert.equal(status('trial',17,{...c,aspects,core:null,imaging:'ncct'}),'consistent');
 }
 assert.equal(status('trial',15,{...c,aspects:6,endClock:'puncture'}),'different');
 assert.equal(status('trial',16,{...c,aspects:6,endClock:'puncture'}),'consistent');
 assert.equal(status('trial',21,{...c,age:80,aspects:0}),'consistent');
 assert.equal(status('trial',22,{...c,age:80.01,aspects:4}),'consistent');
});

test('SVIN late large-core alternatives cannot bypass CT imaging thresholds or mass effect',()=>{
 const c={hours:12,aspects:0,imaging:'ctp',core:80,age:70,nihss:15,mrs:0,mass:'no',endClock:'presentation'};
 assert.equal(status('guide',43,c),'consistent');
 assert.equal(status('guide',43,{...c,core:69.99}),'different');
 assert.equal(status('guide',43,{...c,core:100.01}),'different');
 assert.equal(status('guide',43,{...c,core:null}),'check');
 assert.equal(status('guide',43,{...c,mass:'yes'}),'different');
 assert.equal(status('guide',43,{...c,imaging:'ncct'}),'different');
 assert.equal(status('guide',44,{...c,imaging:'ncct',core:null}),'consistent'); // the explicit uncertainty recommendation applies to CT-only ASPECTS 0–2
 assert.equal(status('guide',43,{...c,aspects:3,core:150}),'consistent');
 assert.equal(status('guide',43,{...c,aspects:6,core:49}),'different');
 assert.equal(status('guide',43,{...c,aspects:6,core:50}),'consistent');
});

test('restricted territory and imaging for DAWN, DEFUSE 3 and MR CLEAN-LATE are separate from approximate ASPECTS',()=>{
 const c={hours:10,aspects:8,age:65,nihss:15,mrs:0,endClock:'randomisation',imaging:'ctp',core:20,territory:30,platelets:150,ratio:1.8,mismatch:15,mass:'no'};
 assert.equal(status('trial',9,c),'consistent');
 assert.equal(status('trial',9,{...c,territory:100/3}),'different');
 assert.equal(status('trial',9,{...c,territory:33.3}),'consistent');
 assert.equal(status('trial',9,{...c,aspects:0,territory:null,core:null}),'check');
 assert.ok(engine.review('trial',9,{...base,...c,aspects:0,territory:null,core:null}).cautions.length);
 const d={...c,endClock:'puncture'};
 assert.equal(status('trial',11,d),'consistent');
 assert.equal(status('trial',11,{...d,aspects:5}),'different');
 assert.equal(status('trial',11,{...d,core:70}),'different');
 assert.equal(status('trial',11,{...d,ratio:1.79}),'different');
 assert.equal(status('trial',11,{...d,imaging:'mrp',aspects:0,ratio:1.8}),'consistent');
 assert.equal(status('trial',11,{...d,imaging:'mrp',ratio:1.6}),'different','measured failed MR perfusion cannot use inadequate-perfusion alternative');
 assert.equal(status('trial',11,{...d,imaging:'mri',core:24.99}),'check','technical inadequacy must be established');
 assert.equal(status('trial',11,{...d,imaging:'mri',core:25}),'different');
 const m={...d,core:40,collaterals:'yes',territory:100/3};
 assert.equal(status('trial',12,m),'consistent');
 assert.equal(status('trial',12,{...m,territory:33.34}),'different');
 assert.equal(status('trial',12,{...m,core:20,nihss:10,ratio:2}),'different','already eligible for Dutch care excluded');
});

test('MeVO alternative routes and baseline exclusions use actual entered measurements, not favourable proxies',()=>{
 const o={site:'m3',hours:12,nihss:8,imaging:'ctp',isolated:'yes',platelets:50,endClock:'randomisation',territory:49.99};
 assert.equal(status('trial',39,o),'consistent');
 assert.equal(status('trial',39,{...o,territory:50,mismatch:10,ratio:1.4}),'different');
 assert.equal(status('trial',39,{...o,territory:50,mismatch:10.01,ratio:1.401}),'consistent');
 assert.equal(status('trial',39,{...o,territory:50,mismatch:10,ratio:1.401}),'different');
 assert.equal(status('trial',39,{...o,territory:50,mismatch:10.01,ratio:1.4}),'different');
 assert.equal(status('trial',39,{...o,territory:50,mismatch:null,ratio:null}),'check');
 assert.equal(status('trial',39,{...o,tandem:'yes'}),'different');
 assert.equal(status('trial',39,{...o,platelets:49.99}),'different');
 const p={site:'m3',hours:4,nihss:8,mrs:0,isolated:'yes',tandem:'no',endClock:'randomisation',salvage:'yes'};
 assert.equal(status('trial',33,p),'consistent');
 assert.equal(status('trial',33,{...p,mrs:4}),'different');
 assert.equal(status('trial',33,{...p,mrs:3}),'check');
 assert.equal(status('trial',36,p),'consistent');
 assert.equal(status('trial',36,{...p,mrs:2}),'different');
 assert.equal(status('trial',36,{...p,tandem:'yes'}),'different');
 assert.equal(status('trial',34,{...p,endClock:'puncture',mrs:5}),'different');
 const d={...p,imaging:'ctp',endClock:'treatment',disabling:'yes',diameter:1.5,tmax4:20,core:10,ivtDistals:'yes',platelets:50};
 assert.equal(status('trial',41,d),'consistent');
 assert.equal(status('trial',41,{...d,core:10.001}),'different');
 assert.equal(status('trial',41,{...d,core:null}),'check');
 assert.equal(status('trial',41,{...d,tandem:'yes'}),'different');
});

test('source-specific contraindications, clock bounds and prestroke function do not get overridden by missing criteria',()=>{
 const c={hours:4,age:65,nihss:4,aspects:8,mrs:0,core:40,mismatch:55,platelets:100,imaging:'ctp',endClock:'randomisation'};
 assert.equal(status('trial',7,c),'consistent');
 assert.equal(status('trial',7,{...c,platelets:99.9}),'different');
 assert.equal(status('trial',7,{...c,platelets:null}),'check');
 const a={...c,nihss:13,aspects:3};
 assert.equal(status('trial',17,a),'consistent');
 for(const extra of [{mass:'yes'},{flags:['multiple']},{flags:['pregnancy']},{platelets:99}])assert.equal(status('trial',17,{...a,...extra}),'different');
 assert.equal(status('trial',21,{...a,platelets:49}),'different');
 assert.equal(status('trial',21,{...a,hours:7,endClock:'presentation'}),'different');
 assert.equal(status('trial',21,{...a,hours:7,endClock:'puncture'}),'check','puncture after deadline does not prove late randomisation');
 assert.equal(status('trial',21,{...a,imaging:'mri',startClock:'lkw',endClock:'presentation'}),'check');
 assert.equal(status('trial',23,{...a,imaging:'mri',startClock:'onset',flair:'yes'}),'different');
 assert.equal(status('trial',23,{...a,imaging:'mri',startClock:'lkw',endClock:'presentation',flair:'yes'}),'consistent');
 assert.equal(status('guide',51,{...a,disabling:'yes',accessibility:'yes',canadaTissue:'yes',endClock:'assessment',mrs:3}),'different');
 assert.equal(status('guide',51,{...a,disabling:'yes',accessibility:'yes',canadaTissue:'yes',endClock:'assessment',mrs:2}),'consistent');
});

test('entered platelet count automatically surfaces SNIS guidance, with specific concern below 20',()=>{
 for(const count of [0,19,20,40,100,149.99]){
  const r=result({platelets:count});
  assert.ok(has(r,'guide',57),String(count));
  assert.ok(has(r,'guide',58)); // no absolute threshold is a qualification at every platelet count
 }
 const normal=result({platelets:150});
 assert.ok(!has(normal,'guide',57));
 assert.ok(has(result({platelets:150,flags:['thrombocytopenia']}),'guide',57));
});
