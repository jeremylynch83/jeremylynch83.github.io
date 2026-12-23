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
async function render(values){
 const form=new Element('form'),results=new Element('section'),errors=new Element('div'),workspace=new Element('section');
 const state={site:'',confirmed:'',age:'',nihss:'',mrs:'',aspects:'',hours:'', ...values};
 const fields=Object.keys(state).map(name=>({name,value:String(state[name]),type:name==='flags'?'checkbox':['age','nihss','aspects','hours','pc','platelets','mismatch','core','diameter'].includes(name)?'number':'select',checked:name==='flags',checkValidity:()=>true}));
 form.elements=Object.fromEntries(fields.map(x=>[x.name,x]));
 form.querySelectorAll=selector=>selector==='[data-site]'?[]:fields;
 form.closest=()=>workspace;
 const document={getElementById:id=>({'mt-form':form,'mt-case-results':results,'mt-errors':errors})[id],
   createElement:tag=>new Element(tag),createTextNode:t=>{const e=new Element('#text');e.textContent=t;return e;}};
 const context=vm.createContext({document,window:{MTEvidence:engine,MTGuidance:guidance},console,fetch:async(url)=>({ok:true,json:async()=>url.includes('/passages.json')?review:data}),setTimeout});
 vm.runInContext(ui,context);
 await form.handlers.submit({preventDefault(){}});
 assert.equal(errors.hidden,true,errors.textContent);
 return results;
}
const find=(tree,id)=>tree.walk().find(el=>el.id===id);
const base={site:'m1',confirmed:'confirmed',age:65,aspects:8,nihss:15,mrs:0,hours:4,startClock:'onset',endClock:'presentation',mass:'no',imaging:'ncct'};
const cards=tree=>find(tree,'mt-guidelines').children.filter(x=>x.className==='mt-advice');
const front=tree=>cards(tree).map(x=>x.dataset.row);
const source=id=>review.records[id].url;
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
 assert.deepEqual(front(r).slice(0,2),['guide-25','guide-47']);
 assert.match(visible(cards(r)[0]),/Class 2b.*benefit of thrombectomy within 24 hours is uncertain/);
 assert.match(visible(cards(r)[1]),/Best medical treatment alone is suggested/);
 assert.doesNotMatch(r.textContent,/future investigation|lower intravenous thrombolysis rates/);
 const low=await render({...c,pc:6});
 assert.ok(front(low).includes('guide-48'));assert.ok(!front(low).includes('guide-47'));
 assert.equal(front(await render({...c,pc:5}))[0],'guide-48');
 assert.equal(front(await render({...c,nihss:10}))[0],'guide-24');
 assert.equal(front(await render({...c,brainstem:'yes'}))[0],'guide-49');
 const partial=await render({site:'ba',nihss:7,pc:6});
 assert.match(visible(partial),/Age not entered/);
 assert.ok(!front(partial).includes('guide-49'));
 assert.match(visible(cards(partial)[0]),/Unconfirmed .*elapsed time/);
 assert.doesNotMatch(partial.textContent,/Further criteria to check|Criteria met/);
});
test('recommendation quotations are verbatim, selectively bolded and never taken from trial reports',async()=>{
 const r=await render({...base,site:'ba',nihss:7,pc:7,endClock:'treatment'});
 const q=review.records['guide-47'].quotation;
 const qb=cards(r)[1].querySelector('blockquote');
 assert.ok(qb.textContent.includes('“'+q.text+'”'));
 assert.ok(qb.walk().some(el=>el.tagName==='strong'&&el.textContent===q.emphasis[0]));
 assert.equal(find(r,'mt-trials').querySelector('blockquote'),undefined);
 for(const group of ['mt-trials','mt-additional','mt-ongoing']){
  const section=find(await render({...base,site:'m3'}),group);
  assert.equal(section.querySelector('blockquote'),undefined);
  assert.ok(section.children.filter(x=>x.tagName==='details').every(x=>!x.open));
 }
});
test('M3 routine use, selected cases and discordant general guidance appear together',async()=>{
 const r=await render({...base,site:'m3'});
 assert.deepEqual(front(r),['guide-35','guide-36','guide-23']);
 assert.match(visible(cards(r)[0]),/Routine thrombectomy is not recommended/);
 assert.match(visible(cards(r)[1]),/Severe deficit, favourable imaging and poor response to intravenous thrombolysis/);
 assert.match(visible(cards(r)[2]),/Class 3 · No benefit/);
 assert.ok(!front(await render({...base,site:'m3',response:'improved'})).includes('guide-36'));
 const trials=find(r,'mt-trials');
 for(const name of ['ESCAPE-MeVO','DISTAL','DISCOUNT','ORIENTAL-MeVO','DISTALS'])assert.ok(trials.textContent.includes(name));
 assert.match(trials.textContent,/58.6% \/ 46.6%/);
 assert.doesNotMatch(r.textContent,/\b(?:LKW|LSW|lkw|NCCT|CTP|PMI|sICH|ITT)\b/);
});
test('anatomy, severity and time change reading order without losing a source',async()=>{
 for(const [c,lead] of [
  [{},16],[{hours:9},17],[{hours:9,aspects:4},18],[{hours:12,aspects:0},44],
  [{nihss:3,disabling:'yes'},53],[{mrs:2},20],[{mrs:3},21],
  [{site:'m2',m2position:'proximal',dominance:'dominant'},22],
  [{site:'m2',m2position:'distal',dominance:'nondominant',disabling:'yes'},30],
  [{site:'m2',m2position:'distal',nihss:3,disabling:'no'},31],
  [{site:'a1'},23],[{site:'a3'},37],[{site:'p3'},39],[{site:'va'},11]
 ]){
  const state={...base,...c};
  const r=await render(state);
  assert.equal(front(r)[0],'guide-'+lead,JSON.stringify(c));
  const expected=engine.compare(data,state).guide.map(m=>m.row.id).sort();
  const actual=find(r,'mt-guidelines').walk().map(el=>el.dataset.row).filter(id=>id?.startsWith('guide-')).sort();
  assert.deepEqual(actual,expected);
 }
});
test('isolated cervical carotid disease, children and very late presentations do not inherit unrelated advice',async()=>{
 const isolated=await render({...base,site:'ica-e'});
 assert.deepEqual(front(isolated),['edge-29']);
 assert.match(visible(isolated),/No specific thrombectomy recommendation.*emergency carotid endarterectomy/);
 assert.deepEqual(front(await render({...base,age:17.7})),['edge-59','edge-58']);
 assert.equal(front(await render({...base,age:0}))[0],'edge-58');
 assert.match(visible(await render({...base,age:0})),/28 days/);
 const late=await render({...base,hours:32,startClock:'lkw'});
 assert.equal(front(late).length,0);assert.match(visible(late),/beyond 24 hours/);
 assert.ok(late.textContent.includes('LATE-MT'));
 const resolved=await render({site:'m3',confirmed:'resolved',age:65});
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
  if(guidance.quotedRows.has(row.row))assert.ok(review.records[row.id].quotation);
 }
 assert.deepEqual([...guidance.quotedRows],[34,37,47,51,57,60,63]);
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
