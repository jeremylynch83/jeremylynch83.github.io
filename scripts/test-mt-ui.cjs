const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const data=require('../data/mt/evidence.json'),engine=require('../js/mt-evidence-engine.js');
const review=require('../data/mt/passages.json');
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
 const fields=Object.keys(state).map(name=>({name,value:String(state[name]),type:['age','nihss','aspects','hours'].includes(name)?'number':'select',checkValidity:()=>true}));
 form.elements=Object.fromEntries(fields.map(x=>[x.name,x]));
 form.querySelectorAll=selector=>selector==='[data-site]'?[]:fields;
 form.closest=()=>workspace;
 const document={getElementById:id=>({'mt-form':form,'mt-case-results':results,'mt-errors':errors})[id],
   createElement:tag=>new Element(tag),createTextNode:t=>{const e=new Element('#text');e.textContent=t;return e;}};
 const context=vm.createContext({document,window:{MTEvidence:engine},console,fetch:async(url)=>({ok:true,json:async()=>url.includes('/passages.json')?review:data}),setTimeout});
 vm.runInContext(ui,context);
 await form.handlers.submit({preventDefault(){}});
 assert.equal(errors.hidden,true,errors.textContent);
 return results;
}
const find=(tree,id)=>tree.walk().find(el=>el.id===id);
test('case results omit legacy headings and group guideline contexts under their source',async()=>{
 const results=await render({site:'m1',confirmed:'confirmed',age:65,aspects:0,nihss:15,mrs:0});
 assert.ok(find(results,'mt-guidelines'));
 assert.match(find(results,'mt-guidelines').textContent,/ASPECTS 0/);
 assert.match(find(results,'mt-guidelines').textContent,/Class 2a/);
 assert.match(find(results,'mt-guidelines').textContent,/Moderate-quality randomised evidence/);
 assert.ok(find(results,'mt-guidelines').walk().some(el=>el.tagName==='a'&&el.textContent==='Read full guideline recommendation'&&el.href.includes('#page=')));
 assert.doesNotMatch(results.textContent,/Evidence for selected case|Complete evidence library|Edge cases|• A7/);
 assert.equal(find(results,'mt-ongoing'),undefined);
});
test('incomplete basilar search displays source grade meaning without assuming age or confirmed target',async()=>{
 const results=await render({site:'ba',nihss:7,pc:6});
 const guide=find(results,'mt-guidelines');
 assert.match(guide.textContent,/Weak recommendation; benefit less certain \(Class 2b\)/);
 assert.match(guide.textContent,/Moderate-quality randomised evidence \(B-R\)/);
 assert.match(guide.textContent,/future investigation of EVT in patients with an NIHSS stroke severity score of 6 to 9 at presentation is warranted/);
 assert.ok(guide.walk().some(el=>el.tagName==='strong'&&el.textContent.includes('NIHSS stroke severity score of 6 to 9')));
 assert.ok(guide.walk().some(el=>el.tagName==='blockquote' && el.textContent.includes('“Therefore, future investigation') && el.textContent.includes('warranted.”')));
 assert.ok(guide.walk().some(el=>el.tagName==='a'&&el.textContent==='Read full guideline recommendation'&&el.href.endsWith('#page=57')));
 assert.match(results.textContent,/Age not entered/);
 assert.equal(guide.walk().filter(el=>el.dataset.status==='consistent').length,0);
});
test('no persistent target omits the randomised trial and ongoing trial headings',async()=>{
 const results=await render({site:'m3',confirmed:'resolved',age:65});
 assert.equal(find(results,'mt-trials'),undefined);
 assert.equal(find(results,'mt-ongoing'),undefined);
 assert.doesNotMatch(results.textContent,/comparison withheld|No automated treatment decision/);
});

test('complete trial quotations use only source text and emphasise relevant phrases',async()=>{
 const results=await render({site:'m3',confirmed:'confirmed',age:65,nihss:10,aspects:10,mrs:0});
 const trials=find(results,'mt-trials');
 const oriental=trials.walk().find(el=>el.tagName==='details'&&el.querySelector('summary').textContent.startsWith('ORIENTAL-MeVO'));
 assert.ok(oriental);
 const quotes=oriental.walk().filter(el=>el.tagName==='blockquote');
 assert.equal(quotes.length,1);
 const q=review.records['tquote-24'].quotation;
 assert.ok(quotes[0].textContent.includes('“'+q.text+'”'));
 for(const phrase of q.emphasis)assert.ok(quotes[0].walk().some(el=>el.tagName==='strong'&&el.textContent===phrase));
 assert.ok(oriental.walk().some(el=>el.tagName==='a'&&el.textContent==='Read the complete trial paper'));
 assert.doesNotMatch(results.textContent,/Direct excerpt/);
});
