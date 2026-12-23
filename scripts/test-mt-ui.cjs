const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const data=require('../data/mt/evidence.json'),engine=require('../js/mt-evidence-engine.js');
const review=require('../data/mt/passages.json'),guidance=require('../js/mt-guidance.js');
const ui=fs.readFileSync(__dirname+'/../js/mt-evidence-ui.js','utf8');
class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.handlers={};this.hidden=false;this._text='';}
 set textContent(v){this._text=String(v);this.children=[];}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
 append(...xs){this.children.push(...xs);}
 prepend(...xs){this.children.unshift(...xs);}
 replaceChildren(...xs){this._text='';this.children=xs;}
 querySelector(tag){return this.walk().find(x=>x.tagName===tag);}
 walk(){return this.children.flatMap(c=>[c,...c.walk()]);}
 addEventListener(event,handler){this.handlers[event]=handler;}
 focus(){}
 scrollIntoView(){}
}
async function render(values,capture=null){
 const form=new Element('form'),results=new Element('section'),errors=new Element('div'),workspace=new Element('section');
 const {confirmed:legacyEngineFixture,...formValues}=values;
 const state={site:'',age:'',nihss:'',mrs:'',aspects:'',hours:'',deficit:'', ...formValues};
 const fields=Object.keys(state).map(name=>({name,value:String(state[name]),type:name==='flags'?'checkbox':['age','nihss','aspects','hours','pc','platelets','mismatch','core','diameter','ratio','territory','tmax4','pmi'].includes(name)?'number':'select',checked:name==='flags',checkValidity:()=>true}));
 form.elements=Object.fromEntries(fields.map(x=>[x.name,x]));
 form.querySelectorAll=selector=>selector==='[data-site]'?[]:fields;
 form.closest=()=>workspace;
 const document={getElementById:id=>({'mt-form':form,'mt-case-results':results,'mt-errors':errors})[id],
   createElement:tag=>new Element(tag),createTextNode:t=>{const e=new Element('#text');e.textContent=t;return e;}};
 const context=vm.createContext({document,window:{MTEvidence:{...engine,compare:(data,c)=>{if(capture)capture.case=c;return engine.compare(data,c);}},MTGuidance:guidance},console,fetch:async(url)=>({ok:true,json:async()=>url.includes('/passages.json')?review:data}),setTimeout});
 vm.runInContext(ui,context);
 await form.handlers.submit({preventDefault(){}});
 if(capture)capture.error=errors.hidden?null:errors.textContent;
 else assert.equal(errors.hidden,true,errors.textContent);
 return results;
}
const find=(tree,id)=>tree.walk().find(el=>el.id===id);
const base={site:'m1',confirmed:'confirmed',age:65,aspects:8,nihss:15,deficit:'unknown',mrs:0,hours:4,startClock:'onset',endClock:'presentation',mass:'no',imaging:'ncct'};
const cards=tree=>find(tree,'mt-guidelines').walk().filter(x=>x.className==='mt-advice');
const rows=tree=>find(tree,'mt-guidelines').walk().filter(x=>x.dataset.row);
const owner=(tree,id)=>cards(tree).find(card=>card.dataset.row===id||card.walk().some(x=>x.dataset.row===id));
const visibleBranch=(tree,id)=>{const card=owner(tree,id);return card&&(card.dataset.row===id||card.children.some(x=>x.dataset.row===id));};
const front=tree=>cards(tree).filter(x=>!x.dataset.relevance||x.dataset.relevance==='limited').map(x=>x.dataset.row);
const trialCards=tree=>find(tree,'mt-trials')?.walk().filter(x=>x.className==='mt-advice')||[];
const rank=tone=>tone==='support'?0:tone==='against'?2:1;
const sameGroup=(tree,id)=>front(tree).filter(x=>rank(owner(tree,x).dataset.tone)===rank(owner(tree,id).dataset.tone));
const pending=card=>card.children.filter(x=>x.className==='mt-pending').flatMap(x=>x.children.map(li=>li.textContent));
const pathways=card=>card.children.find(x=>x.className==='mt-pending mt-trial-routes')?.children.map(x=>x.textContent)||[];
const source=id=>review.records[id].url;
const noQuotes=(tree,closed=false)=>tree.tagName==='blockquote'?'':closed&&tree.tagName==='details'&&!tree.open?tree.querySelector('summary').textContent:tree._text+tree.children.map(x=>noQuotes(x,closed)).join(' ');
const visible=tree=>tree.tagName==='details'&&!tree.open?tree.querySelector('summary').textContent:tree._text+tree.children.map(visible).join(' ');
test('recommendation first, applicable criteria and linked class in the same card',async()=>{
 const results=await render({...base,aspects:0});
 const [first]=cards(results);
 assert.deepEqual(front(results).slice(0,2),['guide-19','guide-41']);
 assert.match(first.querySelector('h3').textContent,/reasonable.*ASPECTS 0–2/);
 assert.match(visible(first),/age <80.*prestroke mRS 0–1.*no significant mass effect/);
 assert.match(visible(first),/Class 2a.*Moderate-quality randomised evidence/);
 assert.equal(first.querySelector('a').href,source('guide-19'));
 assert.doesNotMatch(visible(results),/Full indexed|Compare entered criteria|Further criteria|Direct excerpt|Evidence for selected case|Edge cases|• A7/);
 assert.equal(find(results,'mt-ongoing'),undefined);
 assert.ok(!first.querySelector('details').open);
});
test('basilar severity, imaging thresholds, uncertainty and different guidelines stay distinct',async()=>{
 const c={...base,site:'ba',nihss:7,pc:7,endClock:'treatment'};
 const r=await render(c);
 assert.equal(sameGroup(r,'guide-25')[0],'guide-25');
 assert.equal(sameGroup(r,'guide-47')[0],'guide-47');
 assert.match(visible(byRow(r,'guide-25')),/Class 2b.*benefit of thrombectomy within 24 hours is uncertain/);
 assert.match(visible(byRow(r,'guide-47')),/Best medical treatment alone is suggested/);
 assert.doesNotMatch(r.textContent,/future investigation|lower intravenous thrombolysis rates/);
 const low=await render({...c,pc:6});
 assert.ok(front(low).includes('guide-48'));assert.ok(!front(low).includes('guide-47'));
 assert.equal(sameGroup(await render({...c,pc:5}),'guide-48')[0],'guide-48');
 assert.equal(front(await render({...c,nihss:10}))[0],'guide-24');
 assert.equal(sameGroup(await render({...c,brainstem:'yes'}),'guide-49')[0],'guide-49');
 const partial=await render({site:'ba',nihss:7,pc:6});
 assert.doesNotMatch(visible(partial),/Age not entered|Persistent occlusion not confirmed|Showing adult guideline populations/);
 assert.ok(!front(partial).includes('guide-49'));
 assert.deepEqual(pending(byRow(partial,'guide-25')),['age ≥18','treatment start ≤24 hours from symptom onset','prestroke mRS ≤1']);
 assert.doesNotMatch(partial.textContent,/Further criteria to check|Criteria met/);
});
test('reviewed recommendation and trial outcome quotations are directly visible, verbatim, selectively bolded and linked',async()=>{
 const r=await render({...base,site:'ba',nihss:7,pc:7,endClock:'treatment'});
 const statement=byRow(r,'guide-47');
 const q=review.records['guide-47'].quotation;
 const qb=statement.children.find(x=>x.tagName==='blockquote');
 assert.ok(qb.textContent.includes('“'+q.text+'”'));
 assert.ok(qb.walk().some(el=>el.tagName==='strong'&&el.textContent===q.emphasis[0]));
 assert.equal(qb.querySelector('a').href,q.url);
 assert.equal(qb.querySelector('a').target,'_blank');
 const seen=new Set();
 for(const site of ['m1','m3','ba']){
  const page=await render({...base,site});
  for(const card of trialCards(page)){
   const ref=guidance.trialQuotes[card.dataset.trial];
   const block=card.children.find(x=>x.tagName==='blockquote');
   assert.equal(Boolean(block),Boolean(ref),card.dataset.trial);
   if(!ref)continue;
   const q=review.records[ref[0]].summaryQuotation||review.records[ref[0]].quotation;
   seen.add(card.dataset.trial);
   assert.equal(block.dataset.quoteRow,ref[0]);
   assert.equal(block.querySelector('a').textContent,'“'+(q.leadingEllipsis?'… ':'')+q.text+(q.trailingEllipsis?' …':'')+'”');
   assert.equal(block.querySelector('a').href,q.url);
   assert.equal(block.querySelector('a').target,'_blank');
   assert.match(block.querySelector('a').title,/Open original source/);
   assert.ok(block.walk().some(x=>x.tagName==='strong'));
   assert.equal(card.walk().filter(x=>x.tagName==='blockquote').length,1);
  }
  assert.doesNotMatch(visible(find(page,'mt-trials')),/Overall trial results/);
  const context=find(page,'mt-additional');
  if(context)assert.equal(context.querySelector('blockquote'),undefined);
 }
 assert.deepEqual([...seen].sort(),Object.keys(guidance.trials).sort());
});
test('outstanding criteria are not duplicated in details and every complete indexed source remains linked',async()=>{
 for(const site of ['m1','m2','m3','ba','a1','p2','ica-e']){
  const r=await render({site});
  for(const statement of rows(r)){
   if(!pending(statement).length)continue;
   assert.equal(statement.children.some(x=>x.className==='mt-scope'),false,statement.dataset.row);
   const record=owner(r,statement.dataset.row).walk().find(x=>x.dataset.sourceRow===statement.dataset.row);
   assert.ok(record);
   assert.equal(record.children.some(x=>x.className==='mt-source-scope'),false);
   assert.equal(record.querySelector('a').href,'/prediction/mechanical-thrombectomy/sources/#'+statement.dataset.row);
   assert.doesNotMatch(record.textContent,/Recommendation summarised from|Check ·|Differs ·|Full recommendation, footnotes and exclusions not assessed/);
   for(const text of pending(statement))assert.ok(!(record.children.find(x=>x.className==='mt-matched')?.children||[]).some(x=>x.textContent===text),statement.dataset.row);
  }
 }
 for(const deficit of ['', 'disabling-not-severe']){
  const r=await render({site:'m3',deficit});
  const card=cards(r).find(x=>x.dataset.guideline==='SVIN 2026');
  const q=review.records['guide-36'].summaryQuotation;
  assert.equal(card.children.find(x=>x.tagName==='blockquote').querySelector('a').textContent,'“'+q.text+'”');
  assert.equal(card.children.find(x=>x.tagName==='blockquote').querySelector('a').href,q.url);
  assert.equal(card.walk().filter(x=>x.tagName==='blockquote').length,1);
 }
});
test('M3 routine use, selected cases and discordant general guidance appear together',async()=>{
 const r=await render({...base,site:'m3'});
 assert.deepEqual(front(r),['guide-36','guide-23']);
 assert.deepEqual(cards(r).map(x=>x.dataset.guideline),['SVIN 2026','AHA/ASA 2026']);
 assert.deepEqual(cards(r).map(x=>x.dataset.tone),['support','against']);
 assert.deepEqual(cards(r).map(x=>x.dataset.direction),['support','against']);
 assert.match(heading(cards(r)[0]),/Thrombectomy may be considered.*if:$/);
 assert.match(visible(cards(r)[0]),/Routine use.*Routine thrombectomy is not recommended/);
 assert.match(visible(cards(r)[0]),/Class 2b.*severe deficit.*favourable imaging.*poor response to intravenous thrombolysis/i);
 assert.doesNotMatch(visible(cards(r)[0]),/Selected exception/);
 assert.equal(owner(r,'guide-35'),owner(r,'guide-36'));
 assert.equal(owner(r,'guide-23'),owner(r,'guide-26'));
 assert.match(visible(cards(r)[1]),/Device-specific qualification.*Stent retrievers/);
 assert.equal(cards(r)[0].children.filter(x=>x.className==='mt-review').length,1);
 const excluded=await render({...base,site:'m3',response:'improved'});
 assert.equal(owner(excluded,'guide-36').dataset.row,'guide-35');
 assert.equal(owner(excluded,'guide-36').dataset.tone,'against');
 assert.ok(!visibleBranch(excluded,'guide-36'));
 const selected=await render({...base,site:'m3',deficit:'severe',favourable:'yes',response:'poor'});
 assert.equal(owner(selected,'guide-35').dataset.row,'guide-36');
 assert.equal(owner(selected,'guide-36').dataset.tone,'support');
 assert.match(visible(owner(selected,'guide-36')),/Routine use.*Routine thrombectomy is not recommended/);
 const trials=find(r,'mt-trials');
 for(const name of ['ESCAPE-MeVO','DISTAL','DISCOUNT','ORIENTAL-MeVO','DISTALS'])assert.ok(trials.textContent.includes(name));
 assert.match(trials.textContent,/58.6% \/ 46.6%/);
 assert.doesNotMatch(noQuotes(r),/\b(?:LKW|LSW|lkw|NCCT|CTP|PMI|sICH|ITT)\b/);
});
test('anatomy, severity and time change reading order without losing a source',async()=>{
 for(const [c,lead] of [
  [{},16],[{hours:9},17],[{hours:9,aspects:4},18],[{hours:12,aspects:0},44],
  [{nihss:3,deficit:'disabling'},54],[{mrs:2},20],[{mrs:3},21],
  [{site:'m2',m2position:'proximal',dominance:'dominant'},22],
  [{site:'m2',m2position:'distal',dominance:'nondominant',deficit:'disabling'},30],
  [{site:'m2',m2position:'distal',nihss:3,deficit:'non-disabling'},31],
  [{site:'a1'},23],[{site:'a3'},38],[{site:'p3'},40],[{site:'va'},11]
 ]){
  const state={...base,...c};
  const r=await render(state);
  assert.equal(sameGroup(r,'guide-'+lead)[0],'guide-'+lead,JSON.stringify(c));
  const expected=engine.compare(data,{...state,...engine.deficitAssessment(state.nihss,state.deficit)}).guide.map(m=>m.row.id).sort();
  const actual=rows(r).map(el=>el.dataset.row).filter(id=>id?.startsWith('guide-')).sort();
  assert.deepEqual(actual,expected);
 }
});
test('isolated cervical carotid disease, children and very late presentations do not inherit unrelated advice',async()=>{
 const isolated=await render({...base,site:'ica-e'});
 assert.deepEqual(front(isolated),['edge-29']);
 assert.match(visible(isolated),/No specific thrombectomy recommendation.*emergency carotid endarterectomy/);
 assert.deepEqual(front(await render({...base,age:17.7})),['edge-59','edge-58']);
 const infant=await render({...base,age:0});
 assert.equal(front(infant)[0],'edge-60');
 assert.ok(pending(byRow(infant,'edge-60')).includes('age ≥28 days'));
 assert.equal(owner(infant,'edge-60').dataset.tone,'support');
 assert.match(visible(await render({...base,age:0})),/28 days/);
 const late=await render({...base,hours:32,startClock:'lkw'});
 assert.ok(cards(late).every(x=>x.dataset.tone!=='support'));assert.match(visible(late),/beyond 24 hours/);
 assert.ok(late.textContent.includes('LATE-MT'));
 const resolved=await render({site:'resolved',age:65});
 assert.equal(find(resolved,'mt-trials'),undefined);
 assert.equal(find(resolved,'mt-ongoing'),undefined);
});
test('special circumstances do not replace the stroke recommendation',async()=>{
 for(const [flags,row] of [['pregnancy',62],['thrombocytopenia',57],['surgery',60],['endocarditis',61],['connective',59]]){
  const r=await render({...base,flags});
  assert.equal(front(r)[0],'guide-16');
  assert.ok(front(r).includes('guide-'+row));
 }
});
test('all indexed guideline rows have a summary and a source; only recommendation quotations are enabled',()=>{
 for(const row of data.sheets.find(s=>s.id==='guide').rows){
  const statement=guidance.descriptions[row.id];
  assert.ok(statement.action&&statement.scope,row.id);assert.match(source(row.id),/^https:/);
  if(guidance.quotedRows.has(row.row))assert.ok(review.records[row.id].summaryQuotation||review.records[row.id].quotation);
 }
 assert.deepEqual([...guidance.quotedRows],[13,14,15,16,17,18,19,23,34,37,47,51,57,60,63,64]);
 const html=fs.readFileSync(__dirname+'/../prediction/mechanical-thrombectomy/index.html','utf8');
 assert.doesNotMatch(html,/Evidence reference, not clinically validated|Further criteria to check/);
 assert.ok(html.indexOf('mt-guidance.js')<html.indexOf('mt-evidence-ui.js'));
 assert.equal(guidance.plain('LKW / LSW → IVT · MILD-MT'),'last known well / last seen well → intravenous thrombolysis · MILD-MT');
 assert.equal(guidance.measure('Adj. common OR'),'Adjusted common odds ratio');
});
test('NICE proximal posterior assessment includes the limited infarct criterion',()=>{
 const state={...base,site:'ba',salvage:'yes',clinicalStatus:'yes',endClock:'treatment'};
 assert.equal(engine.review('guide',15,{...state,limited:'no'}).status,'different');
 assert.equal(engine.review('guide',15,{...state,limited:null}).status,'check');
});

const heading=card=>card.children.find(x=>['h3','h4'].includes(x.tagName)).textContent;
const byRow=(tree,id)=>find(tree,'mt-guidelines').walk().find(x=>x.dataset.row===id);
const trialSummary=(tree,name)=>trialCards(tree).find(x=>x.dataset.trial===name);
const trialResult=(tree,name)=>heading(trialSummary(tree,name));
const trialVisible=(tree,name)=>visible(trialSummary(tree,name));
test('missing basilar NIHSS shows distinct conditional directions, each from its own guideline',async()=>{
 const state={...base,site:'ba',pc:7,nihss:'',endClock:'treatment'};
 const r=await render(state);
 assert.equal(owner(r,'guide-24'),owner(r,'guide-25'));
 assert.equal(owner(r,'guide-24').dataset.row,'guide-24');
 assert.ok(visibleBranch(r,'guide-25'));
 assert.ok(cards(r).indexOf(owner(r,'guide-24'))<cards(r).indexOf(owner(r,'guide-47')));
 assert.deepEqual(['guide-24','guide-25','guide-47'].map(id=>byRow(r,id).dataset.direction),['support','uncertain','against']);
 assert.equal(heading(byRow(r,'guide-24')),'Thrombectomy is recommended within 24 hours of symptom onset if:');
 assert.deepEqual(pending(byRow(r,'guide-24')),['NIHSS ≥10']);
 assert.match(heading(byRow(r,'guide-25')),/uncertain$/);
 assert.equal(byRow(r,'guide-25').children.find(x=>x.className==='mt-pending').dataset.criteria,'scope');
 assert.deepEqual(pending(byRow(r,'guide-25')),['NIHSS 6–9']);
 assert.match(heading(byRow(r,'guide-47')),/medical treatment alone.*over adding thrombectomy$/);
 assert.equal(byRow(r,'guide-47').children.find(x=>x.className==='mt-pending').dataset.criteria,'scope');
 assert.equal(owner(r,'guide-47').dataset.tone,'support');
 assert.equal(owner(r,'guide-47').dataset.row,'guide-45');
 assert.ok(pending(byRow(r,'guide-45')).includes('NIHSS ≥10'));
 assert.deepEqual(pending(byRow(r,'guide-47')),['presentation ≤24 hours from last known well or symptom onset','NIHSS ≤9']);
 assert.equal(byRow(r,'guide-47').querySelector('a').href,source('guide-47'));
 const complete=await render({...state,nihss:10});
 assert.doesNotMatch(heading(cards(complete)[0]),/ if /);
 assert.ok(!front(complete).includes('guide-47'));
 assert.ok(!front(await render({...state,pc:6})).includes('guide-47'));
});
test('only pending criteria appear and no negative recommendation is inferred',async()=>{
 const r=await render({...base,aspects:0,mass:''});
 assert.match(heading(byRow(r,'guide-19')),/reasonable.* if:$/);
 assert.deepEqual(pending(byRow(r,'guide-19')),['no significant mass effect']);
 assert.doesNotMatch(heading(byRow(r,'guide-19')),/NIHSS|hours|age/);
 const changed=await render({...base,aspects:0,mass:'yes'});
 assert.ok(!front(changed).includes('guide-19'));
 assert.ok(!cards(changed).some(x=>!x.dataset.relevance&&x.dataset.tone==='against'));
 assert.equal(byRow(changed,'guide-19').dataset.relevance,'different');
 const m3=await render({...base,site:'m3',deficit:'severe'});
 assert.deepEqual(pending(byRow(m3,'guide-36')),['favourable imaging','poor response to intravenous thrombolysis']);
 const m2=await render({...base,site:'m2'});
 assert.deepEqual(pending(byRow(m2,'guide-23')),['(distal M2 OR (proximal M2 AND non-dominant or codominant M2))']);
 const p=await render({...base,site:'p2'});
 assert.deepEqual(pending(byRow(p,'guide-40')),['((severe deficit AND disabling deficit) OR ineligible for intravenous thrombolysis)']);
 const partial=await render({...base,site:'p2',deficit:'disabling-not-severe'});
 assert.deepEqual(pending(byRow(partial,'guide-40')),['ineligible for intravenous thrombolysis']);
 const enough=await render({...base,site:'p2',ivt:'ineligible'});
 assert.doesNotMatch(heading(byRow(enough,'guide-40')),/ if:/);
 assert.deepEqual(pending(byRow(enough,'guide-40')),[]);
});
test('all guideline cards have a direction, no missing or raw conditions across anatomies',async()=>{
 const seen=new Set();
 for(const site of ['m1','ica-e','m2','m3','m4','a1','a2','a3','p1','p2','p3','ba','biva','va']){
  const r=await render({site});
  for(const x of find(r,'mt-guidelines').walk().filter(x=>x.dataset.row)){
   seen.add(x.dataset.row);
   assert.ok(['support','uncertain','against'].includes(x.dataset.tone),x.dataset.row);
   assert.equal(x.dataset.direction,guidance.directions[x.dataset.row],x.dataset.row);
   if(pending(x).length){
    if(guidance.supportsProcedure(x.dataset.row))assert.match(heading(x),/ if:$|also requires:$/);
    else{
     assert.equal(heading(x),guidance.descriptions[x.dataset.row].action);
     assert.equal(x.children.find(y=>y.className==='mt-pending').dataset.criteria,'scope');
    }
   }
   assert.doesNotMatch(heading(x),/undefined|null|\b(?:lkw|LKW|IVT|ctp|mrp|pmiFavourable)\b/);
  }
 }
 assert.deepEqual(Object.keys(guidance.directions).sort(),Object.keys(guidance.descriptions).sort());
 assert.ok(seen.size>=49);
});
test('every RCT has a visible year, conclusion, effect and relevance, with a linked original',async()=>{
 const seen=new Set();
 for(const site of ['m1','m2','m3','ba']){
  const r=await render({...base,site});
  for(const card of trialCards(r)){
   const d=card.querySelector('details'),name=card.dataset.trial;
   assert.equal(d.open,false);
   assert.ok(card.children.includes(card.querySelector('h3')));
   assert.ok(card.children.includes(d));
   seen.add(name);
   assert.match(card.querySelector('a').textContent,/\(20\d\d\)$/);
   assert.ok(heading(card));
   assert.ok(!card.walk().some(x=>x.className==='mt-status'));
   assert.match(visible(card),/95% (?:confidence|credible) interval|86.3% vs 27.7%/);
   assert.doesNotMatch(noQuotes(card,true),/undefined|null|%%|\b(?:sICH|EVT|LKW|IVT|ITT)\b/);
   const rows=data.sheets.find(x=>x.id==='result').rows.filter(x=>x.values['Trial paper']===name);
   assert.equal(card.querySelector('a').href,rows[0].links['Trial paper']);
   assert.equal(card.children.filter(x=>x.className==='mt-estimate').length,rows.length);
  }
 }
 assert.deepEqual([...seen].sort(),Object.keys(guidance.trials).sort());
 assert.equal(seen.size,20);
});
test('functional results, safety and imaging outcomes remain separate when trial details are closed',async()=>{
 const r=await render({...base,site:'m3'});
 for(const trial of ['ESCAPE-MeVO','DISTAL','DISCOUNT'])assert.equal(trialResult(r,trial),'No demonstrated functional benefit');
 assert.match(trialVisible(r,'ORIENTAL-MeVO'),/Favours thrombectomy.*58.6% vs 46.6%.*1.07 to 1.44.*4.7% vs 2.2%/);
 assert.match(trialVisible(r,'DISCOUNT'),/11% vs 3% \(as treated\)/);
 assert.match(trialVisible(r,'ESCAPE-MeVO'),/mortality 13.3% vs 8.4%/);
 assert.match(trialVisible(r,'DISTALS'),/Improved reperfusion.*Functional benefit remains uncertain/);
 const late=await render({...base,hours:35});
 assert.match(trialVisible(late,'LATE-MT'),/Favours thrombectomy.*mortality 6.0% vs 1.8%.*4.8% vs 0%/);
 assert.match(trialVisible(late,'DAWN'),/credible interval 1.1 to 3.0.*credible interval 24 to 44/);
 assert.match(trialVisible(late,'TESLA'),/Inconclusive.*Bayesian/);
 const ba=await render({...base,site:'ba'});
 assert.match(trialVisible(ba,'BAOCHE'),/Revised primary outcome.*1.81.*Original outcome.*1.21/);
 assert.match(trialVisible(ba,'BEST'),/Inconclusive/);
 const isolated=await render({...base,site:'ica-e'});
 assert.match(trialVisible(isolated,'SELECT2'),/not evidence of benefit or no benefit for this excluded case/);
 assert.equal(trialSummary(isolated,'SELECT2').dataset.relevance,'different');
 assert.equal(trialSummary(isolated,'SELECT2').dataset.tone,'uncertain');
});


test('NICE receives a high reading priority while specialised or current guidance remains first',async()=>{
 for(const [input,lead,nice,maxIndex] of [
  [{},16,13,1],
  [{hours:9},17,14,1],
  [{aspects:0},19,13,2],
  [{hours:10,aspects:3},18,14,2],
  [{site:'ba',pc:7,nihss:7,endClock:'treatment'},25,15,2],
  [{site:'ba',pc:7,nihss:15,endClock:'treatment'},24,15,2],
 ]){
  const r=await render({...base,...input}),ids=front(r);
  assert.equal(sameGroup(r,'guide-'+lead)[0],'guide-'+lead,JSON.stringify(input));
  const niceGroup=sameGroup(r,'guide-'+nice);
  assert.ok(niceGroup.includes('guide-'+nice)&&niceGroup.indexOf('guide-'+nice)<=maxIndex,JSON.stringify(ids));
 }
 const partial=front(await render({site:'m1'}));
 assert.equal(partial[0],'guide-16');
 assert.ok(partial.indexOf('guide-13')>=0&&partial.indexOf('guide-13')<=3);
 const distal=await render({...base,site:'m2',m2position:'distal',dominance:'nondominant',deficit:'disabling'});
 assert.equal(sameGroup(distal,'guide-30')[0],'guide-30');
 assert.equal(byRow(distal,'guide-13').dataset.relevance,'limited');
 assert.match(visible(byRow(distal,'guide-13')),/broader occlusion category/);
});
test('all anatomy-related recommendations remain accessible within one card per document, with nonmatching documents last',async()=>{
 for (const input of [
  {site:'m1'}, {site:'m1',aspects:0},{site:'m1',hours:10},{site:'m1',nihss:3},
  {site:'m2'}, {site:'m3'}, {site:'m3',response:'improved'}, {site:'m4'},
  {site:'a1'}, {site:'a3'}, {site:'p2'}, {site:'ba',pc:7}, {site:'va'}, {site:'ba',pc:6,nihss:7}
 ]){
  const c={...base,...input},r=await render(c),shown=cards(r);
  const expected=engine.compare(data,c).guide;
  assert.deepEqual(rows(r).map(x=>x.dataset.row).filter(id=>id.startsWith('guide-')).sort(),expected.map(x=>x.row.id).sort());
  assert.equal(new Set(shown.map(x=>x.dataset.guideline)).size,shown.length);
  for(const m of expected){
   const statement=byRow(r,m.row.id);
   assert.equal(owner(r,m.row.id).dataset.guideline,guidance.documentKey(m.row));
   assert.equal(statement.dataset.relevance==='different',m.status==='different');
   assert.equal(statement.querySelector('a').href,source(m.row.id));
   const records=owner(r,m.row.id).walk().filter(x=>x.dataset.sourceRow===m.row.id);
   assert.equal(records.length,1);
   assert.equal(records[0].querySelector('a').href,'/prediction/mechanical-thrombectomy/sources/#'+m.row.id);
   assert.equal(records[0].querySelector('blockquote'),undefined);
   assert.ok(!records[0].children.some(x=>x.className==='mt-source-scope'));
   assert.doesNotMatch(records[0].textContent,/Recommendation summarised from|Check ·|Differs ·/);
   assert.ok(fs.readFileSync(__dirname+'/../prediction/mechanical-thrombectomy/sources/index.html','utf8').includes('id="'+m.row.id+'"'),m.row.id);
   if(guidance.quotedRows.has(m.row.row)){const p=review.records[m.row.id];assert.ok(statement.children.find(x=>x.tagName==='blockquote').textContent.includes((p.summaryQuotation||p.quotation).text));}
   if(m.status==='different'&&statement!==owner(r,m.row.id))assert.ok(!visibleBranch(r,m.row.id));
  }
  let pastDifferent=false;
  for(const card of shown){
   const row=expected.find(m=>m.row.id===card.dataset.row);
   if(!row)continue;
   assert.equal(card.dataset.relevance==='different',row.status==='different');
   if(row.status==='different'){
    pastDifferent=true;
    assert.match(visible(card),/Different criteria/);
   }else assert.equal(pastDifferent,false,'non-conflicting guidance after different criteria');
   assert.ok(card.children.includes(card.querySelector('h3')));
  }
  assert.equal(find(r,'mt-ongoing'),undefined);
  assert.doesNotMatch(visible(r),/Showing adult guideline populations|Persistent occlusion not confirmed|Age not entered/);
 }
 const incomplete=await render({site:'ba',nihss:7,pc:7});
 assert.doesNotMatch(incomplete.textContent,/Showing adult guideline populations|Persistent occlusion not confirmed|Age not entered/);
 assert.ok(pending(byRow(incomplete,'guide-25')).includes('age ≥18'));
 const m3=await render({...base,site:'m3'});
 assert.equal(find(m3,'mt-ongoing'),undefined);
 assert.ok(engine.compare(data,{...base,site:'m3'}).ongoing.length>0);
});

test('guideline and trial results are direction-grouped without losing evidence or hiding different criteria',async()=>{
 for(const site of ['m1','ica-e','m2','m3','m4','a1','a2','a3','p1','p2','p3','ba','biva','va']){
  for(const input of [{site},{...base,site},{...base,site,hours:25,nihss:3}]){
   const r=await render(input),expected=engine.compare(data,input);
   const guide=find(r,'mt-guidelines');
   for(const shown of [guide?cards(r):[],trialCards(r)]){
    let last=-1,pastDifferent=false;
    for(const card of shown){
     const different=card.dataset.relevance==='different';
     if(different&&!pastDifferent){pastDifferent=true;last=-1;}
     assert.ok(!pastDifferent||different,'Known different criteria after matching/potential evidence');
     const position=rank(card.dataset.tone);
     assert.ok(position>=last,JSON.stringify([input,card.dataset,position,last]));
     last=position;
    }
   }
   const shown=trialCards(r),names=[...new Set(expected.trial.map(m=>m.row.values['Trial paper']))].sort();
   assert.deepEqual(shown.map(x=>x.dataset.trial).sort(),names);
   for(const card of shown){
    const expectedResult=guidance.trials[card.dataset.trial].result;
    assert.equal(heading(card),expectedResult);
    assert.equal(card.dataset.tone,['different','limited'].includes(card.dataset.relevance)?'uncertain':expectedResult===guidance.favours?'support':expectedResult===guidance.neutral?'against':'uncertain');
   }
  }
 }
 const distal=await render({...base,site:'m3'});
 const trials=trialCards(distal),byName=name=>trials.find(x=>x.dataset.trial===name);
 assert.equal(byName('ORIENTAL-MeVO').dataset.tone,'support');
 assert.equal(byName('DISTALS').dataset.tone,'uncertain');
 assert.equal(byName('DISCOUNT').dataset.tone,'against');
});

test('RCT conditions follow the actual source clocks and disappear when satisfied',async()=>{
 const state={site:'m3',age:65,confirmed:'confirmed',nihss:4,mrs:0,isolated:'yes',aspects:8,salvage:'yes',platelets:51};
 const a=await render(state),escape=trialSummary(a,'ESCAPE-MeVO');
 assert.equal(escape.dataset.tone,'against');
 assert.deepEqual(pending(escape),[
  'randomisation <12 hours from last known well or symptom onset',
  'disabling deficit','concordant deficit and no protocol-defined daily care exclusion'
 ]);
 const b=await render({...state,hours:3,startClock:'onset',endClock:'randomisation',deficit:'disabling'});
 assert.deepEqual(pending(trialSummary(b,'ESCAPE-MeVO')),['concordant deficit and no protocol-defined daily care exclusion']);
 assert.equal(trialSummary(b,'ESCAPE-MeVO').dataset.tone,'against');
 const good=await render({...state,nihss:8,hours:4,startClock:'onset',endClock:'randomisation'});
 const oriental=trialSummary(good,'ORIENTAL-MeVO');
 assert.equal(oriental.dataset.tone,'support');
 assert.deepEqual(pending(oriental),[]);
 assert.deepEqual(pathways(oriental),[]);
 const nonmatch=await render({...state,nihss:3,hours:4,startClock:'onset',endClock:'randomisation'});
 const o=trialSummary(nonmatch,'ORIENTAL-MeVO');
 assert.equal(o.dataset.tone,'uncertain');
 assert.equal(o.dataset.relevance,'different');
 assert.match(visible(o),/Different criteria.*NIHSS ≥6/);
 assert.equal(pending(o).length,0);
});
test('multiple trial populations retain alternative branches, not cumulative conditions',async()=>{
 const state={site:'m1',confirmed:'confirmed',hours:10,startClock:'lkw',endClock:'randomisation',mrs:0};
 const a=await render(state),d=trialSummary(a,'DAWN');
 assert.equal(d.dataset.tone,'support');
 assert.deepEqual(pending(d),['CT perfusion or diffusion-weighted MRI','infarction < one third of the MCA territory','platelet count ≥50 ×10⁹/L']);
 assert.equal(pathways(d).length,3);
 assert.ok(pathways(d).some(x=>x.includes('age ≥80')&&x.includes('infarct core volume <21 mL')));
 assert.ok(pathways(d).some(x=>x.includes('age ≥18 and <80')&&x.includes('NIHSS ≥20')&&x.includes('infarct core volume ≥31 and <51 mL')));
 const b=await render({...state,age:65,nihss:13,core:20,imaging:'ctp',territory:30,platelets:50});
 assert.deepEqual(pending(trialSummary(b,'DAWN')),[]);
 assert.deepEqual(pathways(trialSummary(b,'DAWN')),[]);
 const early=await render({site:'m3',confirmed:'confirmed',age:65,nihss:9,mrs:0,isolated:'yes',platelets:50,imaging:'ctp'});
 assert.equal(pathways(trialSummary(early,'ORIENTAL-MeVO')).length,2);
 const late=await render({site:'m3',confirmed:'confirmed',age:65,nihss:9,mrs:0,isolated:'yes',platelets:50,imaging:'ctp',
  hours:12,startClock:'lkw',endClock:'randomisation'});
 assert.deepEqual(pending(trialSummary(late,'ORIENTAL-MeVO')),['(affected target territory <50% OR (perfusion mismatch volume >10 mL AND mismatch ratio >1.4))']);
 const territory=await render({site:'m3',confirmed:'confirmed',age:65,nihss:9,mrs:0,isolated:'yes',platelets:50,imaging:'ctp',
  hours:12,startClock:'lkw',endClock:'randomisation',territory:60});
 assert.deepEqual(pending(trialSummary(territory,'ORIENTAL-MeVO')),['(perfusion mismatch volume >10 mL AND mismatch ratio >1.4)']);
});
test('all indexed guide and trial structured conditions format without unsupported fields or extra palettes',()=>{
 const css=fs.readFileSync(__dirname+'/../css/mt-evidence.css','utf8');
 assert.deepEqual([...new Set([...css.matchAll(/data-tone="([^"]+)"/g)].map(m=>m[1]))].sort(),['against','support','uncertain']);
 assert.deepEqual([...new Set(Object.values(guidance.directions))].sort(),['against','support','uncertain']);
 const covered=new Set();
 for(const site of ['ica-t','ica-i','ica-e','m1','m2','m3','m4','a1','a2','a3','p1','p2','p3','ba','va','biva']){
  const c={site},comp=engine.compare(data,c);
  for(const m of [...comp.guide,...comp.trial]){
   covered.add(m.row.id);
   const conditions=guidance.remaining(m,c);
   assert.ok(conditions.every(x=>!/(undefined|null|source endpoint not indexed.*undefined|\b(?:lkw|ctp|mrp|randomisationtime|ivtDistals|mismatchDistal)\b)/.test(x)),JSON.stringify([m.row.id,conditions]));
   if(m.checks.some(x=>x.status==='check'&&x.rule&&!x.manual&&!x.notApplicable))assert.ok(conditions.length,m.row.id);
  }
 }
 assert.equal([...covered].filter(x=>x.startsWith('trial-')).length,data.sheets.find(s=>s.id==='trial').rows.length);
});

test('distal conditional treatment leads the document even when indexed criteria are outstanding',async()=>{
 for(const [site,general,exception,criteria] of [
  ['m3','guide-35','guide-36',{deficit:'severe',favourable:'yes',response:'poor'}],
  ['a3','guide-37','guide-38',{isolated:'yes',deficit:'disabling',largeTerritory:'yes',favourable:'yes',function:'yes'}],
  ['p3','guide-39','guide-40',{isolated:'yes',ivt:'ineligible'}]
 ]){
  const unknown=await render({site}),selected=await render({...base,site,...criteria});
  assert.equal(owner(unknown,general),owner(unknown,exception));
  assert.equal(owner(unknown,general).dataset.row,exception);
  assert.equal(owner(unknown,general).dataset.tone,'support');
  assert.equal(owner(selected,exception).dataset.row,exception);
  assert.equal(owner(selected,exception).dataset.tone,'support');
  assert.ok(visibleBranch(selected,general));
  assert.match(heading(owner(unknown,general)),/if:$/);
  assert.match(visible(owner(unknown,general)),/Routine use/);
  assert.doesNotMatch(visible(owner(unknown,general)),/Selected exception/);
 }
});
test('separate documents from the same organisation remain independent, corrections and device qualifications are nested',async()=>{
 const large=await render({site:'m1'});
 assert.ok(cards(large).some(c=>c.dataset.guideline==='AHA/ASA 2026'));
 assert.ok(!cards(large).some(c=>c.dataset.guideline==='AHA correction'));
 assert.equal(owner(large,'guide-28'),owner(large,'guide-16'));
 assert.match(visible(owner(large,'guide-28')),/Imaging qualification/);
 const distal=await render({site:'m3'});
 assert.ok(cards(distal).some(x=>x.dataset.guideline==='SVIN 2026'));
 assert.equal(cards(distal).length,2);
 assert.ok(!cards(distal).some(x=>x.dataset.row==='guide-26'));
 const anterior=await render({...base,aspects:0});
 assert.ok(cards(anterior).some(x=>x.dataset.guideline==='SVIN 2025'));
 assert.ok(cards(anterior).some(x=>x.dataset.guideline==='ESO/ESMINT 2019'));
 assert.ok(cards(anterior).some(x=>x.dataset.guideline==='ESO/ESMINT 2022'));
 const multi=await render({...base,flags:'thrombocytopenia'});
 assert.equal(owner(multi,'guide-57'),owner(multi,'guide-58'));
 assert.equal(cards(multi).filter(x=>x.dataset.guideline==='SNIS 2022').length,1);
 const low=await render({...base,nihss:3});
 assert.ok(owner(low,'guide-16').dataset.relevance==='different');
 assert.notEqual(owner(low,'guide-16').dataset.row,'guide-28');
});

test('a summary-table statement with more definite applicability is not hidden as a duplicate',async()=>{
 const r=await render({site:'m2',m2position:'proximal',dominance:'nondominant'});
 assert.equal(owner(r,'guide-31'),owner(r,'guide-34'));
 assert.ok(visibleBranch(r,'guide-34'));
 assert.match(visible(owner(r,'guide-34')),/Routine thrombectomy is not recommended for non-dominant or low-severity M2 occlusions/);
});

test('negative recommendations keep their scope separate from treatment conditions',async()=>{
 const r=await render({site:'m3'});
 for(const id of ['guide-23','guide-26']){
  const m=byRow(r,id);
  assert.equal(heading(m),guidance.descriptions[id].action);
  assert.equal(m.dataset.direction,'against');
  assert.ok(m.children.some(x=>x.className==='mt-criteria-label'&&x.textContent==='Scope to confirm:'));
  assert.equal(m.children.find(x=>x.className==='mt-pending').dataset.criteria,'scope');
 }
 assert.equal(owner(r,'guide-23').dataset.tone,'against');
 assert.equal(heading(byRow(r,'guide-36')),'Thrombectomy may be considered in selected M3 or M4 occlusions if:');
 assert.deepEqual(pending(byRow(r,'guide-36')),['severe deficit','favourable imaging','poor response to intravenous thrombolysis']);
 const excluded=await render({...base,site:'m3',hours:8,device:'stent-retriever'});
 assert.equal(byRow(excluded,'guide-23').dataset.relevance,'different');
 assert.equal(heading(byRow(excluded,'guide-23')),guidance.descriptions['guide-23'].action);
 assert.equal(owner(excluded,'guide-23').dataset.tone,'uncertain');
 assert.equal(owner(excluded,'guide-23').dataset.relevance,'different');
});

test('mixed guideline tone depends on still-possible procedure options, including alternative pathways',async()=>{
 for(const [site,general,exception,rejected] of [
  ['m3','guide-35','guide-36',[{deficit:'disabling-not-severe'},{favourable:'no'},{response:'improved'}]],
  ['m4','guide-35','guide-36',[{deficit:'disabling-not-severe'}]],
  ['a2','guide-37','guide-38',[{deficit:'non-disabling'},{largeTerritory:'no'},{favourable:'no'},{function:'no'}]],
  ['a3','guide-37','guide-38',[{favourable:'no'}]],
  ['p2','guide-39','guide-40',[{deficit:'disabling-not-severe',ivt:'eligible'},{deficit:'non-disabling',ivt:'eligible'}]],
  ['p3','guide-39','guide-40',[{deficit:'disabling-not-severe',ivt:'eligible'}]]
 ]){
  const initial=await render({...base,site});
  assert.equal(owner(initial,general).dataset.tone,'support');
  for(const criteria of rejected){
   const r=await render({...base,site,...criteria});
   assert.equal(byRow(r,exception).dataset.relevance,'different',JSON.stringify({site,criteria}));
   assert.equal(owner(r,general).dataset.tone,'against',JSON.stringify({site,criteria}));
   assert.equal(visibleBranch(r,exception),false);
  }
 }
 const alternative=await render({...base,site:'p2',deficit:'disabling-not-severe'});
 assert.equal(owner(alternative,'guide-39').dataset.tone,'support');
 assert.deepEqual(pending(byRow(alternative,'guide-40')),['ineligible for intravenous thrombolysis']);
 // Unknown M2 anatomy can permit both a favourable and a negative AHA
 // pathway. The document is green, with the positive selection criteria and
 // separate negative scope both visible.
 const m2=await render({...base,site:'m2'});
 assert.equal(owner(m2,'guide-22'),owner(m2,'guide-23'));
 assert.equal(owner(m2,'guide-22').dataset.tone,'support');
 assert.equal(byRow(m2,'guide-22').dataset.direction,'support');
 assert.equal(byRow(m2,'guide-23').dataset.direction,'against');
 const proximal=await render({...base,site:'m2',m2position:'proximal',dominance:'dominant'});
 assert.equal(owner(proximal,'guide-22').dataset.tone,'support');
 for(const device of ['', 'stent-retriever']){
  const distal=await render({...base,site:'m3',device});
  assert.equal(owner(distal,'guide-23').dataset.tone,'against');
 }
});


test('Canadian source details contain only new matched criteria and unique clinical qualifications',async()=>{
 const r=await render({site:'m1',age:65});
 const statement=byRow(r,'guide-51');
 const record=owner(r,'guide-51').walk().find(x=>x.dataset.sourceRow==='guide-51');
 assert.ok(pending(statement).includes('Canadian tissue criteria met'));
 assert.ok(pending(statement).includes('independent baseline function'));
 assert.equal(record.children.find(x=>x.className==='mt-matched').textContent,'age >18');
 assert.equal(owner(r,'guide-51').textContent.match(/The stroke physician and neurointerventionalist should review the brain tissue criteria together\./g).length,1);
 assert.doesNotMatch(record.textContent,/Offer thrombectomy|Canadian tissue criteria|independent baseline function|disabling deficit|accessible target|Check ·|Recommendation summarised/);
 assert.equal(record.querySelector('a').href,'/prediction/mechanical-thrombectomy/sources/#guide-51');
 const complete=await render({...base,endClock:'assessment',deficit:'disabling',function:'yes',accessibility:'yes',canadaTissue:'yes'});
 const completeCard=owner(complete,'guide-51');
 const full=completeCard.walk().find(x=>x.dataset.sourceRow==='guide-51');
 assert.equal(pending(byRow(complete,'guide-51')).length,0);
 assert.equal(full.children.find(x=>x.className==='mt-matched'),undefined);
 assert.equal(completeCard.textContent.match(/The stroke physician and neurointerventionalist should review the brain tissue criteria together\./g).length,1);
 assert.ok(full.textContent.includes(guidance.descriptions['guide-51'].detail));
});

test('additional footnotes and non-duplicated source caveats survive the compact details',async()=>{
 const early=await render({site:'m1',age:65,aspects:0});
 const caveat=owner(early,'guide-19').walk().find(x=>x.dataset.sourceRow==='guide-19');
 assert.ok(caveat.textContent.includes(guidance.descriptions['guide-19'].detail));
 const posterior=await render({site:'ba',age:82});
 const uk=owner(posterior,'guide-11');
 assert.equal(uk.textContent.match(/The guideline advises caution after age 80\./g).length,1);
 const european=owner(posterior,'guide-45');
 assert.equal(european.textContent.split(guidance.descriptions['guide-45'].detail).length-1,1);
});
test('Canadian medium-vessel conditional support retains otherwise-eligible criteria and consultation',async()=>{
 for(const site of ['m2','a2','p2']){
  const r=await render({site});
  const row=byRow(r,'guide-52');
  assert.equal(owner(r,'guide-52').dataset.row,'guide-52');
  assert.equal(owner(r,'guide-52').dataset.tone,'support');
  assert.match(heading(row),/Consider thrombectomy.*if:$/);
  assert.ok(pending(row).includes('disabling deficit'));
  assert.ok(pending(row).includes('independent baseline function'));
  assert.ok(pending(row).includes('accessible target'));
  assert.ok(pending(row).includes('Canadian tissue criteria met'));
  assert.ok(pending(row).includes('consultation between a stroke physician and neurointerventionalist'));
  for(const rejected of [{deficit:'non-disabling'},{function:'no'},{accessibility:'no'},{canadaTissue:'no'},{age:18}]){
   const excluded=await render({...base,site,...rejected});
   assert.equal(byRow(excluded,'guide-52').dataset.relevance,'different');
   assert.equal(owner(excluded,'guide-52').dataset.tone,'uncertain','No applicable explicit recommendation against treatment');
  }
 }
});

test('ESO basilar positive pathways qualify absence of very extensive injury; uncertainty remains yellow',async()=>{
 const state={...base,site:'ba',pc:7,nihss:15,startClock:'lkw',endClock:'presentation'};
 const open=await render(state);
 assert.equal(owner(open,'guide-45').dataset.tone,'support');
 assert.ok(pending(byRow(open,'guide-45')).includes('no very extensive bilateral or brainstem ischaemic injury'));
 const confirmed=await render({...state,brainstem:'no'});
 assert.equal(owner(confirmed,'guide-45').dataset.tone,'support');
 assert.ok(!pending(byRow(confirmed,'guide-45')).includes('no very extensive bilateral or brainstem ischaemic injury'));
 const injured=await render({...state,brainstem:'yes'});
 assert.equal(owner(injured,'guide-49').dataset.row,'guide-49');
 assert.equal(owner(injured,'guide-49').dataset.tone,'against');
 assert.equal(byRow(injured,'guide-45').dataset.relevance,'different');
 assert.equal(byRow(injured,'guide-46').dataset.relevance,'different');
 const low=await render({...state,pc:5,brainstem:'no'});
 assert.equal(owner(low,'guide-48').dataset.tone,'uncertain');
});

test('every conditional recommendation uses the same document-level rule; risk modifiers never turn green',async()=>{
 const expectedSupporting=([7,8,9,10,11,13,14,15,16,17,18,19,20,21,22,24,29,30,32,33,36,38,40,41,42,43,45,46,51,52,54,64,65,66,68].map(n=>'guide-'+n).concat('edge-59','edge-60')).sort();
 assert.deepEqual(Object.keys(guidance.descriptions).filter(guidance.supportsProcedure).sort(),expectedSupporting);
 const flags=['pregnancy','thrombocytopenia','connective','surgery','endocarditis'];
 for(const flag of flags){
  const r=await render({...base,flags:flag});
  const snis=cards(r).find(x=>x.dataset.guideline==='SNIS 2022');
  assert.equal(snis.dataset.tone,'uncertain');
  assert.match(visible(snis),/Qualification only/);
 }
 for(const site of ['ica-t','ica-i','ica-e','m1','m2','m3','m4','a1','a2','a3','p1','p2','p3','ba','va','biva']){
  for(const c of [{site},{...base,site},{...base,site,nihss:3,deficit:'non-disabling'},{...base,site,age:85,aspects:0,hours:32}]){
   const r=await render(c);
   const comp=engine.compare(data,c);
   for(const card of cards(r)){
    const statements=[card,...card.walk().filter(x=>x.dataset.row)];
    const eligible=statements.filter(x=>!['different','limited'].includes(x.dataset.relevance)&&guidance.supportsProcedure(x.dataset.row));
    assert.equal(card.dataset.tone==='support',eligible.length>0,JSON.stringify({c,doc:card.dataset.guideline}));
    if(eligible.length){
     assert.ok(guidance.supportsProcedure(card.dataset.row),'A possible treatment pathway must be the main recommendation');
     assert.ok(card.dataset.relevance!=='different');
    }
    if(card.dataset.tone==='against'){
     const actual=comp.guide.find(m=>m.row.id===card.dataset.row);
     assert.ok(actual&&actual.status!=='different'&&guidance.directions[card.dataset.row]==='against');
     assert.notEqual(card.dataset.row,'guide-26');
    }
   }
  }
 }
});


test('paediatric treatment pathways retain timing, specialist experience and salvage requirements',async()=>{
 const child={...base,age:10,site:'m1',endClock:'treatment'};
 const early=await render(child);
 assert.equal(owner(early,'edge-59').dataset.tone,'support');
 assert.ok(pending(byRow(early,'edge-59')).includes('experienced neurointerventionalist'));
 const late=await render({...child,hours:10});
 assert.equal(owner(late,'edge-59').dataset.tone,'support');
 assert.ok(pending(byRow(late,'edge-59')).includes('salvageable tissue'));
 assert.equal(owner(await render({...child,hours:10,salvage:'no'}),'edge-59').dataset.tone,'uncertain');
 const beyond=await render({...child,hours:30,salvage:'yes'});
 assert.equal(owner(beyond,'edge-59').dataset.relevance,'different');
 assert.equal(owner(beyond,'edge-59').dataset.tone,'uncertain');
 const younger=await render({...child,age:3});
 assert.equal(owner(younger,'edge-60').dataset.tone,'support');
 assert.ok(pending(byRow(younger,'edge-60')).includes('neurointerventionalist with paediatric experience'));
 assert.equal(owner(await render({...child,age:3,salvage:'no'}),'edge-60').dataset.tone,'uncertain');
 const recanalised=await render({...child,site:'resolved'});
 assert.equal(owner(recanalised,'edge-59').dataset.tone,'uncertain');
});

test('single current occlusion selector preserves confirmed, uncertain, absent, multiple and recanalised states',async()=>{
 const html=fs.readFileSync(__dirname+'/../scripts/mt-form.html','utf8');
 assert.match(html,/Current confirmed occlusion location/);
 assert.doesNotMatch(html,/name="confirmed"|Current vascular imaging/);
 const formSites=[...html.match(/<select id="site"[^>]*>([\s\S]*?)<\/select>/)[1].matchAll(/<option value="([^"]+)"/g)].map(x=>x[1]);
 const nonTargets={none:'absent',resolved:'resolved',suspected:'suspected',multi:'multiple'};
 for(const site of formSites){
  const c={};
  const r=await render({site,age:65},c);
  assert.equal(c.error,null,site);
  assert.equal(c.case.confirmed,nonTargets[site]||'confirmed',site);
  assert.equal(c.case.site,site==='resolved'?'none':site);
  if(Object.hasOwn(nonTargets,site)){
   assert.equal(find(r,'mt-trials'),undefined,site);
   const matched=engine.compare(data,c.case);
   assert.equal(matched.activeTarget,false,site);
   assert.equal(matched.guide.length,0,site);
   if(site==='resolved')assert.ok(matched.edge.some(x=>x.row.id==='edge-53'));
   if(site==='none')assert.ok(!matched.edge.some(x=>x.row.id==='edge-53'));
  }else{
   assert.equal(engine.compare(data,c.case).activeTarget,true,site);
   assert.ok(find(r,'mt-trials'),site);
  }
 }
 for(const site of Object.keys(nonTargets)){
  const r=await render({site,age:10});
  const guide=find(r,'mt-guidelines');
  assert.ok(!guide||guide.children.every(x=>x.dataset.tone!=='support'),site);
 }
 const conflict={};await render({site:'m1',flags:'recanalised'},conflict);
 assert.match(conflict.error,/Documented recanalisation and persistent occlusion both selected/);
 const unselected={};await render({},unselected);assert.match(unselected.error,/Select a location/);
 const flagged={};await render({site:'none',flags:'recanalised'},flagged);
 assert.equal(flagged.case.confirmed,'resolved');
});

test('one clinical-deficit input supports inferred disability, explicit override and independent source criteria',async()=>{
 const state={site:'m1',age:65,hours:4,startClock:'onset',endClock:'assessment',function:'yes',accessibility:'yes',canadaTissue:'yes'};
 for(const nihss of [0,5,6,9,10,42]){
  const capture={};
  const r=await render({...state,nihss},capture);
  const card=byRow(r,'guide-51');
  const inferred=nihss>=10;
  assert.equal(capture.case.disabling,inferred?'yes':null);
  assert.equal(capture.case.severe,null);
  assert.equal(capture.case.disablingInferred,inferred);
  assert.equal(pending(card).includes('disabling deficit'),!inferred);
  if(inferred){
   const record=owner(r,'guide-51').walk().find(x=>x.dataset.sourceRow==='guide-51');
   assert.match(record.textContent,/disabling deficit \(inferred from NIHSS ≥10\)/);
  }
 }
 const overridden=await render({...state,nihss:10,deficit:'non-disabling'});
 assert.equal(byRow(overridden,'guide-51').dataset.relevance,'different');
 const unknown=await render({...state,nihss:10,deficit:'unknown'});
 assert.ok(pending(byRow(unknown,'guide-51')).includes('disabling deficit'));
 const low=await render({...state,nihss:2,deficit:'severe'});
 assert.ok(!pending(byRow(low,'guide-51')).includes('disabling deficit'));
 const severe={site:'m3',age:65,nihss:42,favourable:'yes',response:'poor'};
 const m3=await render(severe);
 assert.deepEqual(pending(byRow(m3,'guide-36')),['severe deficit']);
 const clinical=await render({...severe,deficit:'severe'});
 assert.deepEqual(pending(byRow(clinical,'guide-36')),[]);
 const notSevere=await render({...severe,deficit:'disabling-not-severe'});
 assert.equal(owner(notSevere,'guide-36').dataset.tone,'against');
 const trial=await render({...severe,nihss:10});
 assert.ok(visible(trialSummary(trial,'DISTALS')).includes('disabling deficit'));
});

test('very low ASPECTS surfaces subgroup results without presenting excluded trials as applicable evidence',async()=>{
 for(const aspects of [0,1,2]){
  const r=await render({...base,aspects,imaging:'ncct'});
  const trials=find(r,'mt-trials');
  const excluded=trials.children.find(x=>x.className==='mt-excluded');
  assert.ok(excluded&&!excluded.open);
  for(const name of ['SELECT2','TENSION','RESCUE-Japan LIMIT','DEFUSE 3','MILD-MT']){
   const card=trialSummary(r,name);
   assert.ok(excluded.children.includes(card),name);
   assert.equal(card.dataset.relevance,'different');
   assert.equal(card.dataset.tone,'uncertain');
   assert.ok(!visible(trials).includes(name+' ('));
  }
  const laste=trialSummary(r,'LASTE');
  assert.ok(trials.children.includes(laste));
  assert.match(heading(laste),/ASPECTS 0–2 \(post hoc\)/);
  assert.match(visible(laste),/1.81.*1.32–2.47.*12.9% vs 4.5%/);
  assert.ok(laste.walk().some(x=>x.href==='https://doi.org/10.1161/STROKEAHA.125.054161'));
  assert.match(find(r,'mt-additional').textContent,/Winkelmeier.*1.62/);
  assert.equal(owner(r,'guide-19').dataset.tone,'support');
  assert.equal(owner(r,'guide-13').dataset.tone,'uncertain','NICE is not specific to this stratum');
 }
 const late=await render({...base,aspects:0,imaging:'ctp',hours:12,core:80,platelets:150});
 const angel=trialSummary(late,'ANGEL-ASPECT');
 assert.equal(angel.dataset.tone,'uncertain');
 assert.match(heading(angel),/Functional benefit uncertain in ASPECTS 0–2/);
 assert.match(visible(angel),/1.59.*0.89–2.86/);
 assert.equal(owner(late,'guide-43').dataset.tone,'support');
 const missing=await render({...base,aspects:0,imaging:'ctp',hours:12,core:''});
 assert.equal(trialSummary(missing,'ANGEL-ASPECT').dataset.tone,'uncertain');
 assert.equal(owner(missing,'guide-43').dataset.tone,'uncertain');
 assert.match(visible(owner(missing,'guide-43')),/uncertain for ASPECTS 0–2/);
});

test('non-ASPECTS exclusions cannot be displayed as green trial evidence or overwrite current guidance',async()=>{
 const c={...base,site:'m3',aspects:8,isolated:'yes',platelets:49,imaging:'ctp'};
 const r=await render(c),trials=find(r,'mt-trials'),excluded=trials.children.find(x=>x.className==='mt-excluded');
 for(const name of ['ORIENTAL-MeVO','DISTALS']){
  const card=trialSummary(r,name);
  assert.ok(excluded.children.includes(card));assert.equal(card.dataset.tone,'uncertain');
 }
 assert.ok(!visible(trials).includes('ORIENTAL-MeVO (2026)'));
 const a=await render({...base,site:'m3',mrs:4,isolated:'yes'});
 assert.equal(trialSummary(a,'ESCAPE-MeVO').dataset.relevance,'different');
 assert.equal(trialSummary(a,'ORIENTAL-MeVO').dataset.relevance,'different');
 const historical=await render({...base,site:'m1',aspects:0});
 assert.equal(owner(historical,'guide-68').dataset.tone,'uncertain');
});

test('SNIS platelet guidance surfaces automatically, without an independent contraindication or treatment indication',async()=>{
 const r=await render({...base,site:'m1',platelets:40});
 const snis=owner(r,'guide-57');
 assert.equal(snis.dataset.tone,'uncertain');
 assert.match(visible(snis),/Qualification only/);
 assert.match(visible(byRow(r,'guide-58')),/No absolute platelet count excludes thrombectomy/);
 assert.equal(owner(await render({...base,platelets:19}),'guide-57').dataset.tone,'uncertain');
 assert.ok(!owner(await render({...base,platelets:150}),'guide-57'));
});
