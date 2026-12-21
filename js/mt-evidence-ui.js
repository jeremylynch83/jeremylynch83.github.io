/* No patient data leaves this page. Only the static evidence snapshot is loaded.
 * Complete source records remain available at the separate sources URL. */
(function() {
  'use strict';
  const form=document.getElementById('mt-form');
  if(!form) return;
  const results=document.getElementById('mt-case-results');
  const errors=document.getElementById('mt-errors');
  const controls=[...form.querySelectorAll('input[name],select[name]')];
  const statusLabel={
    consistent:'Entered criteria align; check full source',
    check:'Further criteria to check',
    different:'Entered criteria differ',
    context:'Context only'
  };
  const order={consistent:0,context:1,check:2,different:3};
  const checkLabels={consistent:'Aligns',check:'Check',different:'Differs'};
  const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!==undefined&&text!==null)x.textContent=text;if(cls)x.className=cls;return x;};
  const link=(text,href)=>{const a=el('a',text);a.href=href;return a;};
  const details=(title,open=false)=>{const d=el('details',null,'mt-case-group');d.open=open;d.append(el('summary',title));return d;};
  function updateConditional(){
    for(const field of form.querySelectorAll('[data-site]')){
      const visible=field.dataset.site===form.elements.site.value;
      field.hidden=!visible;
      for(const input of field.querySelectorAll('input,select')) input.disabled=!visible;
    }
  }
  function clearResult(){
    results.hidden=true;
    results.replaceChildren();
    errors.hidden=true;
    errors.textContent='';
  }
  function getCase(){
    const c={flags:[]};
    for(const input of controls){
      if(input.disabled)continue;
      if(input.name==='flags'){if(input.checked)c.flags.push(input.value);continue;}
      if(input.type==='number'||input.name==='mrs') c[input.name]=input.value===''?null:Number(input.value);
      else c[input.name]=input.value||null;
    }
    return c;
  }
  function validate(c){
    for(const input of controls){
      if(!input.disabled&&!input.checkValidity()){
        const ancestor=input.closest('details');if(ancestor)ancestor.open=true;
        input.focus();return 'Review '+(input.labels?.[0]?.textContent.trim()||input.name)+': '+input.validationMessage;
      }
    }
    if(c.site==='none'&&c.confirmed==='confirmed')return 'Select a current target or record recanalisation / an uncertain target.';
    if(c.site==='ica-e'&&c.tandem==='yes')return 'Isolated cervical ICA and a confirmed tandem intracranial occlusion are different settings. Select the intracranial culprit for a tandem lesion.';
    if(c.isolated==='yes'&&c.tandem==='yes')return 'An isolated culprit and a tandem lesion are different settings. Review the anatomy entries.';
    if(c.flags.includes('recanalised')&&c.confirmed==='confirmed'&&!c.flags.includes('reocclusion'))return 'Documented recanalisation and persistent occlusion both selected. Record the current target status or specify re-occlusion.';
    return null;
  }
  const ARCHIVE='/prediction/mechanical-thrombectomy/sources/';
  const classText={
    '1':'Strong recommendation (Class 1)',
    '2a':'Reasonable to consider (Class 2a)',
    '2b':'Weak recommendation; benefit less certain (Class 2b)',
    '3 No benefit':'No benefit (Class 3; not recommended)',
    '3':'Not recommended in the stated setting (Class 3)'
  };
  const evidenceText={
    'A':'High-quality evidence (A)',
    'B-R':'Moderate-quality randomised evidence (B-R)',
    'B-NR':'Moderate-quality non-randomised evidence (B-NR)',
    'C-LD':'Limited data (C-LD)',
    'C-EO':'Expert opinion (C-EO)'
  };
  // Interpret source-specific grades, not workbook excerpt identifiers.
  function gradeText(raw){
    if(!raw||raw==='·')return '';
    const grade=raw.replace(/ • (?:[A-Z]\d+(?:[–-][A-Z]\d+)?)(?:[ ,+]+[A-Z]\d+)*$/,'');
    const special={
      'Weak / very low':'Weak recommendation; very low certainty evidence',
      'Strong / high':'Strong recommendation; high certainty evidence',
      'Strong / moderate':'Strong recommendation; moderate certainty evidence',
      'Very low':'Very low certainty evidence',
      'Consensus 7/10':'Expert consensus (7 of 10)',
      '9/11 each':'Expert consensus (9 of 11 for each statement)',
      '5/11':'Expert vote (5 of 11)',
      'Historical':'Historical guideline',
      'Evidence gap':'Insufficient evidence',
      'Consideration':'Consider in the stated circumstances',
      'IIa and IIb overlap':'Reasonable to consider (Class 2a) or weak recommendation (Class 2b), depending on the setting',
      'III vs IIb':'Not recommended routinely (Class 3); may be considered in selected cases (Class 2b)',
      'IIa-b / B-NR and C-LD':'Class 2a–2b recommendations; moderate-quality non-randomised evidence or limited data, depending on the setting',
      'IIb–III / C-EO':'Weak recommendation or not recommended (Classes 2b–3); expert opinion',
      '2a • both windows':'Reasonable to consider (Class 2a) in both specified time windows',
      'L1 and L2':'Different recommendations according to the selection criteria',
      'U1 and U2':'Different recommendations according to the time window and criteria',
      'E3 and E4':'Evidence gap and separate expert consensus',
      'Z2':'Patient-level meta-analysis',
      'Subgroup • weak / very low':'Subgroup context; weak recommendation, very low certainty evidence',
      'Observational • Class III':'Observational study (Class III study evidence, not a recommendation grade)'
    };
    if(special[grade])return special[grade];
    if(grade.startsWith('CEA only • '))return 'Carotid endarterectomy only: '+gradeText(grade.slice('CEA only • '.length))+'; not an MT recommendation';
    if(grade.includes(' and ')&&grade.split(' and ').every(x=>/^(?:II[ab]|III|[123][ab]?) \/ /.test(x)))return grade.split(' and ').map(gradeText).join('; ');
    const match=grade.match(/^(1|2a|2b|3 No benefit|3|IIa|IIb|III)(?: \/ (A|B-R|B-NR|C-LD|C-EO))?$/);
    if(match){
      const normal={IIa:'2a',IIb:'2b',III:'3'}[match[1]]||match[1];
      return classText[normal]+(match[2]?' · '+evidenceText[match[2]]:'');
    }
    return grade;
  }
  function appendGrade(parent,raw){
    const readable=gradeText(raw);
    if(readable)parent.append(el('p',readable,'mt-grade'));
  }
  function sourceRecord(parent,row){
    const p=el('p',null,'mt-result-link');
    p.append(link('Source record',ARCHIVE+'#'+row.id));
    parent.append(p);
  }
  function sourceLink(parent,source,url,location){
    if(!url)return;
    const p=el('p',null,'mt-original-source');
    p.append(link(source||'Original publication',url));
    if(location)p.append(document.createTextNode(' · '+location));
    parent.append(p);
  }
  let passages;
  function emphasise(parent,quotation){
    // Emphasis is stored as exact substrings of the verified source text.
    // Construct text nodes, not HTML, so the quotation is never altered.
    const text=quotation.text;
    const spans=quotation.emphasis.flatMap(part=>{
      const i=text.indexOf(part);
      return i<0?[]:[{start:i,end:i+part.length}];
    }).sort((a,b)=>a.start-b.start||b.end-a.end);
    let i=0;
    parent.append(document.createTextNode('“'));
    for(const span of spans){
      if(span.start<i)continue;
      if(span.start>i)parent.append(document.createTextNode(text.slice(i,span.start)));
      parent.append(el('strong',text.slice(span.start,span.end)));
      i=span.end;
    }
    parent.append(document.createTextNode(text.slice(i)+'”'));
  }
  function passage(parent,row,label='Read full original passage'){
    const p=passages[row.id];
    if(!p)throw Error('Missing original source passage: '+row.id);
    if(p.quotation){
      const q=el('blockquote',null,'mt-quote');
      q.append(el('span','Direct quotation · '+p.quotation.location,'mt-quote-label'));
      const body=el('p',null,'mt-quote-text');
      emphasise(body,p.quotation);q.append(body);
      sourceLink(q,'Quotation source',p.quotation.url);
      parent.append(q);
    }
    sourceLink(parent,label,p.url,p.location);
    for(const extra of p.additionalLinks||[])sourceLink(parent,extra.label,extra.url);
  }
  const fieldLabels={'Hours':'Time window (hours)','Clock':'Time measured from and to','NIHSS or deficit':'NIHSS / deficit','Pre-mRS':'Prestroke mRS','Age (y)':'Age (years)','Other criteria and scope':'Other criteria and qualifications','Indexed criteria and context':'Criteria and context'};
  function fields(row,keys){
    const dl=el('dl',null,'mt-full-criteria');
    for(const key of keys){
      const v=row.values[key];
      if(v===undefined||v===null||v==='·'||v==='')continue;
      const item=el('div'),dd=el('dd');
      item.append(el('dt',fieldLabels[key]||key),dd);
      const value=row.links[key]?link(String(v),row.links[key]):el('strong',String(v));
      dd.append(value);dl.append(item);
    }
    return dl;
  }
  function record(row,keys,title){
    const card=el('article',null,'mt-record');
    if(title)card.append(el('h3',title));
    card.append(fields(row,keys));
    sourceRecord(card,row);
    return card;
  }
  function conditionList(match){
    if(!match.checks.length)return null;
    const d=el('details',null,'mt-criteria');d.append(el('summary','Compare entered criteria'));
    const u=el('ul');
    for(const c of match.checks){
      if(c.notApplicable)continue;
      u.append(el('li',checkLabels[c.status]+': '+c.label));
    }
    if(!u.children.length)return null;
    d.append(u);return d;
  }
  function appendChecks(parent,m){const checks=conditionList(m);if(checks)parent.append(checks);}
  function displayStatus(m) {
    const x=el('span',statusLabel[m.status],'mt-status');x.dataset.status=m.status;return x;
  }
  function section(title,id){
    const s=el('section',null,'mt-section');s.id=id;s.append(el('h2',title));return s;
  }
  function sorted(rows){return [...rows].sort((a,b)=>order[a.status]-order[b.status]||a.row.row-b.row.row);}
  function by(rows,key){
    const m=new Map();
    for(const row of rows){const k=row.row.values[key];if(!m.has(k))m.set(k,[]);m.get(k).push(row);}
    return m;
  }
  const guideKeys=['Hours','Clock','NIHSS or deficit','Pre-mRS','Age (y)','ASPECTS','Other criteria and scope'];
  const trialKeys=['Anatomy','Hours','Clock','NIHSS or deficit','Pre-mRS','Age (y)','ASPECTS','Imaging and scope','Selection source'];
  function guidelineEdge(m){
    const row=m.row,v=row.values;
    const card=el('article',null,'mt-record');
    card.append(el('h3',v.Topic+' · '+v['Anatomy or setting']));
    appendGrade(card,v['Grade or design']);
    card.append(el('span','Guideline context','mt-status'),fields(row,['Indexed criteria and context']));
    passage(card,row,'Read full guideline passage');
    appendChecks(card,m);sourceRecord(card,row);return card;
  }
  function renderGuidelines(comp,data,edges){
    if(!comp.guide.length&&!edges.length)return null;
    const s=section('Guideline recommendations','mt-guidelines');
    const guides=by(sorted(comp.guide),'Guideline'),contexts=by(sorted(edges),'Original source');
    for(const source of new Set([...guides.keys(),...contexts.keys()])){
      const d=details(source,true);
      for(const m of guides.get(source)||[]){
        const row=m.row,v=row.values;
        const card=el('article',null,'mt-record');
        card.append(el('h3',v.Anatomy+' · '+v.Location));
        appendGrade(card,v['Class / evidence']);
        card.append(displayStatus(m),el('h4','Full indexed recommendation criteria','mt-subheading'),fields(row,guideKeys));
        passage(card,row,'Read full guideline recommendation');
        appendChecks(card,m);sourceRecord(card,row);d.append(card);
      }
      for(const m of contexts.get(source)||[])d.append(guidelineEdge(m));
      s.append(d);
    }
    return s;
  }
  function renderTrials(comp,data,edges){
    if(!comp.trial.length&&!edges.length)return null;
    const s=section('Randomised trial evidence','mt-trials');
    const groups=by(sorted(comp.trial),'Trial paper'),contexts=by(sorted(edges),'Original source');
    for(const trial of new Set([...groups.keys(),...contexts.keys()])){
      const matches=groups.get(trial)||[],contextRows=contexts.get(trial)||[];
      const outcomes=data.result.rows.filter(x=>x.values['Trial paper']===trial);
      const extracts=data.tquote.rows.filter(x=>x.values['Trial paper']===trial);
      const d=details(trial,matches.some(m=>m.status!=='different')||contextRows.length>0);
      if(outcomes.length){const v=outcomes[0].values;d.querySelector('summary').append(el('span',' · '+v.Outcome+' · '+v.Measure+' '+v.Estimate,'mt-muted'));}
      for(const m of matches){
        const row=m.row,v=row.values;
        const card=el('article',null,'mt-record');
        card.append(el('h3',v.Group),displayStatus(m),fields(row,trialKeys));
        passage(card,row,'Read full trial selection criteria');
        appendChecks(card,m);sourceRecord(card,row);d.append(card);
      }
      for(const result of outcomes){
        const card=record(result,['N','EVT / control','Measure','Estimate','95% CI or CrI','P or Pr','Mortality','sICH','Analysis and safety'],result.values.Outcome);
        sourceLink(card,'Original trial results',result.links['Trial paper']);d.append(card);
      }
      for(const q of extracts){const card=el('article',null,'mt-record');passage(card,q,'Read the complete trial paper');d.append(card);}
      for(const m of contextRows)d.append(contextCard(m));
      s.append(d);
    }
    return s;
  }
  function contextCard(m){
    const row=m.row,v=row.values;
    const card=el('article',null,'mt-record');
    card.append(el('h3',v['Anatomy or setting']||v['Original source']||v.Trial||v.Topic));
    appendGrade(card,v['Grade or design']||v.Design);
    if(v['Indexed criteria and context']){
      card.append(fields(row,['Indexed criteria and context']));
      passage(card,row);
    }else if(row.id.startsWith('extra-')){
      card.append(fields(row,['Population','Effect or location']));
      passage(card,row,'Read full original study');
    }else{
      card.append(fields(row,['Registration','Recruitment status','Target N','Territory','Time window','Age and prestroke mRS','NIHSS','Other selected criteria','Primary efficacy endpoint']));
      passage(card,row,'Read protocol or registry entry');
    }
    appendChecks(card,m);sourceRecord(card,row);return card;
  }
  function simpleSection(title,id,matches,groupKey,open=false){
    if(!matches.length)return null;
    const s=section(title,id);
    for(const [group,rows] of by(sorted(matches),groupKey)){
      const d=details(group,open);
      for(const m of rows)d.append(contextCard(m));
      s.append(d);
    }
    return s;
  }
  let dataPromise;
  let revision=0;
  function loadData(){
    if(!dataPromise)dataPromise=Promise.all([
      '/data/mt/evidence.json','/data/mt/passages.json?v=1'
    ].map(url=>fetch(url,{credentials:'omit'}).then(r=>{if(!r.ok)throw Error('Evidence snapshot unavailable');return r.json();}))).then(([x,review])=>{
      const map=Object.fromEntries(x.sheets.map(s=>[s.id,s]));
      if(review.version!==1||!review.records)throw Error('Source passage review unavailable');
      for(const kind of ['guide','trial','edge','tquote','extra','ongoing']){
        for(const row of map[kind].rows){
          const record=review.records[row.id];
          if(!record||typeof record.url!=='string'||!record.url.startsWith('https://'))throw Error('Missing source passage '+row.id);
        }
      }
      passages=review.records;
      return {raw:x,map};
    }).catch(e=>{dataPromise=null;throw e;});
    return dataPromise;
  }
  form.addEventListener('submit',async ev=>{
    ev.preventDefault();const version=++revision;clearResult();
    const c=getCase(),error=validate(c);
    if(error){errors.textContent=error;errors.hidden=false;return;}
    // Blank entry is allowed for optional fields, but does not silently select a case.
    if(!c.site&&!c.flags.length&&c.age===null&&c.confirmed===null){errors.textContent='Select a location or clinical circumstance, then compare evidence.';errors.hidden=false;return;}
    results.hidden=false;results.append(el('p','Loading the evidence snapshot…'));
    try{
      const {raw,map}=await loadData();
      if(version!==revision)return;
      const comp=window.MTEvidence.compare(raw,c);
      const guidelineSources=new Set(map.guide.rows.map(r=>r.values.Guideline));
      const trialSources=new Set(comp.trial.map(m=>m.row.values['Trial paper']));
      const guideEdges=comp.edge.filter(m=>guidelineSources.has(m.row.values['Original source']));
      const trialEdges=comp.edge.filter(m=>trialSources.has(m.row.values['Original source']));
      const otherEdges=comp.edge.filter(m=>!guideEdges.includes(m)&&!trialEdges.includes(m));
      // Omit empty sections. Guideline context stays alongside the originating guideline;
      // non-guideline contexts retain their actual study type.
      const sections=[
        renderGuidelines(comp,map,guideEdges),
        renderTrials(comp,map,trialEdges),
        simpleSection('Additional evidence','mt-additional',[...comp.extra,...otherEdges],'Topic',true),
        simpleSection('Ongoing MeVO trials','mt-ongoing',comp.ongoing,'Trial')
      ].filter(Boolean);
      if(!sections.length){
        results.replaceChildren(el('p','No matching evidence for the selected details.'));
      }else{
        results.replaceChildren(...sections);
        if(comp.contextOnly){
          const missing=[c.age===null?'Age not entered; adult evidence shown':null,c.confirmed===null?'Persistent occlusion not confirmed':null].filter(Boolean);
          results.prepend(el('p',missing.join(' · '),'mt-muted'));
        }
        const heading=sections[0].querySelector('h2');heading.tabIndex=-1;
        heading.focus({preventScroll:true});heading.scrollIntoView({block:'start',behavior:'auto'});
      }
    }catch(err){
      if(version!==revision)return;
      results.hidden=true;errors.textContent='Case comparison unavailable. Reload to retry. Original source records remain accessible.';errors.hidden=false;
      console.error(err);
    }
  });
  form.addEventListener('input',()=>{++revision;clearResult();updateConditional();});
  form.addEventListener('change',()=>{++revision;clearResult();updateConditional();});
  form.addEventListener('reset',()=>{++revision;clearResult();setTimeout(updateConditional,0);});
  updateConditional();
  // The form remains disabled until filtering is installed.
  form.closest('.mt-workspace').hidden=false;
})();
