/* No patient data leaves this page. Only the static evidence snapshot is loaded.
 * All source rows are also readable in the HTML, without JavaScript. */
(function() {
  'use strict';
  const form=document.getElementById('mt-form');
  if(!form) return;
  const results=document.getElementById('mt-case-results');
  const errors=document.getElementById('mt-errors');
  const search=document.getElementById('mt-search');
  const groups=[...document.querySelectorAll('.mt-library-group')];
  const controls=[...form.querySelectorAll('input[name],select[name]')];
  const statusLabel={
    consistent:'Compared fields align; full source checks outstanding',
    check:'Missing / source-specific fields to review',
    different:'Known indexed field differs',
    context:'Anatomy / context only'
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
  function cloneRow(row){
    const original=document.getElementById(row.id);
    if(!original)throw Error('Source row not present: '+row.id);
    const copy=original.cloneNode(true);copy.removeAttribute('id');copy.removeAttribute('data-row');
    copy.hidden=false;
    const p=el('p',null,'mt-result-link');
    p.append(link('Open complete source-index row', '#' + row.id));
    copy.append(p);
    return copy;
  }
  function quote(row,sourceHeader){
    const q=el('div',null,'mt-quote');
    const v=row.values;
    q.append(el('span',v['Direct quotation']||''));
    const name=v[sourceHeader]||v['Original source']||'Original source';
    const url=row.links[sourceHeader]||row.links['Original source']||row.links.DOI||row.links['Quotation source'];
    if(url){q.append(document.createTextNode(' · '),link(name,url));}
    if(v.Location)q.append(document.createTextNode(' · '+v.Location));
    return q;
  }
  function conditionList(match){
    const d=el('details',null,'mt-criteria');d.append(el('summary','Indexed field comparison'));
    const u=el('ul');
    for(const c of match.checks){
      if(c.notApplicable)continue;
      u.append(el('li',checkLabels[c.status]+': '+c.label));
    }
    if(!u.children.length)u.append(el('li','Context entry; no quantitative comparison.'));
    d.append(u);return d;
  }
  function displayStatus(m) {
    const x=el('span',statusLabel[m.status],'mt-status');x.dataset.status=m.status;return x;
  }
  // In this UI a source match never produces a recommendation of its own.
  // Keep different-field rows visible, including negative and historical guidance.
  function makeSection(title,description){
    const s=el('section',null,'mt-section');
    s.append(el('h2',title),el('p',description,'mt-muted'));return s;
  }
  function sorted(rows){return [...rows].sort((a,b)=>order[a.status]-order[b.status]||a.row.row-b.row.row);}
  function by(rows,key){
    const m=new Map();
    for(const row of rows){const k=row.row.values[key];if(!m.has(k))m.set(k,[]);m.get(k).push(row);}
    return m;
  }
  function renderGuidelines(comp,data){
    const s=makeSection('Guideline recommendations','Source-specific grades and excerpts. A row with differing fields, missing criteria or qualification is not a determination that treatment is inappropriate. Read overlapping recommendations together.');
    s.id='mt-guidelines';
    if(!comp.guide.length){s.append(el('p','No adult guideline rows filtered for these details. See the full evidence library.'));return s;}
    const lookup=new Map(data.gquote.rows.map(q=>[q.values['Quote ID'],q]));
    for(const [source,matches] of by(sorted(comp.guide),'Guideline')){
      const d=details(source+' ('+matches.length+')',true);
      for(const m of sorted(matches)){
        const v=m.row.values;
        const row=el('div',null,'mt-record');
        row.append(el('h3',v.Location+' · '+v.Anatomy),el('span',v['Class / evidence']==='·'?'Grade not indexed':v['Class / evidence'],'mt-grade'),document.createTextNode(' '),displayStatus(m));
        for(const id of v['Quote IDs'].split(' + '))row.append(quote(lookup.get(id),'Original guideline'));
        const more=details('Full indexed criteria and qualifiers');
        more.append(cloneRow(m.row),conditionList(m));row.append(more);
        d.append(row);
      }
      s.append(d);
    }
    return s;
  }
  function renderTrials(comp,data){
    const s=makeSection('Randomised trial evidence','Selection routes are compared separately. Results are whole-study outcomes, not individual risk estimates or subgroup effects. Trial results do not override guideline grades.');
    s.id='mt-trials';
    if(!comp.trial.length){s.append(el('p','No adult trial rows filtered for these details.'));return s;}
    for(const [trial,matches] of by(sorted(comp.trial),'Trial paper')){
      const outcomes=data.result.rows.filter(x=>x.values['Trial paper']===trial);
      const extracts=data.tquote.rows.filter(x=>x.values['Trial paper']===trial);
      const d=details(trial+' · '+matches.length+' selection '+(matches.length===1?'route':'routes'),matches.some(m=>m.status==='consistent'));
      if(outcomes.length){const v=outcomes[0].values;d.querySelector('summary').append(el('span',' · '+v.Outcome+' · '+v.Measure+' '+v.Estimate,'mt-muted'));}
      // Always show endpoints and safety, even if selection fields differ.
      for(const m of sorted(matches)){
        const hdr=el('div',null,'mt-record');
        hdr.append(el('h3',m.row.values.Group),displayStatus(m));
        const criteria=details('Selection criteria and field comparison');
        criteria.append(cloneRow(m.row),conditionList(m));hdr.append(criteria);d.append(hdr);
      }
      for(const result of outcomes)d.append(cloneRow(result));
      for(const q of extracts)d.append(quote(q,'Trial paper'));
      s.append(d);
    }
    return s;
  }
  function simpleSection(title,description,matches,groupKey,open=false){
    const s=makeSection(title,description);
    s.id={'Edge cases':'mt-edges','Additional evidence':'mt-additional','Ongoing MeVO trials':'mt-ongoing'}[title];
    if(!matches.length){s.append(el('p','No matching context entries. All entries remain in the evidence library.'));return s;}
    for(const [group,rows] of by(sorted(matches),groupKey)){
      const d=details(group+(rows.length>1?' ('+rows.length+')':''),open);
      for(const m of rows){
        d.append(cloneRow(m.row));
        if(m.checks.length)d.append(conditionList(m));
      }
      s.append(d);
    }
    return s;
  }
  function makeSummary(c,comp){
    const s=el('div',null,'mt-summary');
    if(!comp.activeTarget) {
      let message='Adult primary guideline and trial comparison withheld: ';
      if(c.age!==null&&c.age<18)message+='paediatric stroke is outside the adult decision tables.';
      else if(c.age===null)message+='age is unknown.';
      else if(c.confirmed==='resolved'||c.site==='none')message+='no confirmed persistent target is recorded.';
      else if(c.site==='multi')message+='simultaneous occlusions are not represented by a single-vessel trial pathway; review each identified culprit separately.';
      else message+='select an occlusion location and confirm current target status.';
      s.append(el('p',message));
    }else{
      const site=form.elements.site.selectedOptions[0].textContent;
      s.append(el('p',site+' · '+c.age+' years · NIHSS '+(c.nihss??'unknown')+' · prestroke mRS '+(c.mrs??'unknown')+' · '+(c.hours??'unknown')+' h · ASPECTS '+(c.aspects??'unknown')+' · pc-ASPECTS '+(c.pc??'unknown')));
      s.append(el('p',comp.guide.length+' guideline entries · '+comp.trial.length+' trial-selection entries · '+comp.edge.length+' edge-case entries. Anatomy and source context determine which entries are displayed.'));
    }
    const jumps=el('p',null,'mt-jumps');for(const [title,id] of [['Guidelines','mt-guidelines'],['Edge cases','mt-edges'],['Trial evidence','mt-trials'],['Additional evidence','mt-additional'],['Ongoing trials','mt-ongoing']]){if(jumps.children.length)jumps.append(document.createTextNode(' · '));jumps.append(link(title,'#'+id));}s.append(jumps);
    s.append(el('p','No automated treatment decision. A comparison of entered fields does not establish eligibility. Missing fields and source-specific clocks are not interpreted as exclusions; full source criteria remain unassessed.'));
    if(c.site==='ica-e')s.append(el('p','Isolated cervical ICA: review the dedicated observational evidence and inclusion-only trial entries, not the intracranial ICA recommendations.'));
    if(c.site==='m2')s.append(el('p','M2: proximal/distal position and arterial dominance are separate. The AHA/ASA and SVIN definitions and grades may overlap or differ.'));
    if(c.confirmed==='resolved')s.append(el('p','Review recanalisation and clinical-change evidence without interpreting an earlier occlusion as a current target.'));
    return s;
  }
  let dataPromise;
  let revision=0;
  function loadData(){
    if(!dataPromise)dataPromise=fetch('/data/mt/evidence.json',{credentials:'omit'}).then(r=>{if(!r.ok)throw Error('Evidence snapshot unavailable');return r.json();}).then(x=>{
      const map=Object.fromEntries(x.sheets.map(s=>[s.id,s]));
      return {raw:x,map};
    }).catch(e=>{dataPromise=null;throw e;});
    return dataPromise;
  }
  form.addEventListener('submit',async ev=>{
    ev.preventDefault();const version=++revision;clearResult();
    const c=getCase(),error=validate(c);
    if(error){errors.textContent=error;errors.hidden=false;return;}
    // Blank entry is allowed for optional fields, but does not silently select a case.
    if(!c.site&&!c.flags.length&&c.age===null&&c.confirmed===null){errors.textContent='Select a location or clinical circumstance, then compare evidence. Alternatively browse the complete evidence library.';errors.hidden=false;return;}
    results.hidden=false;results.append(el('p','Loading the evidence snapshot…'));
    try{
      const {raw,map}=await loadData();
      if(version!==revision)return;
      const comp=window.MTEvidence.compare(raw,c);
      const heading=el('h2','Evidence for selected case');heading.tabIndex=-1;
      results.replaceChildren(heading,makeSummary(c,comp),
        renderGuidelines(comp,map),
        simpleSection('Edge cases','Indexed clinical contexts, including unusual anatomy and special patient populations. No new treatment rule is inferred.',comp.edge,'Topic',true),
        renderTrials(comp,map),
        simpleSection('Additional evidence','Observational, subgroup and protocol evidence. These sources can overlap trial populations.',comp.extra,'Topic'),
        simpleSection('Ongoing MeVO trials','Registered or planned research, not efficacy evidence. Recruitment and planned criteria are the snapshot of 21 December 2026.',comp.ongoing,'Trial'));
      heading.focus({preventScroll:true});heading.scrollIntoView({block:'start',behavior:'auto'});
    }catch(err){
      if(version!==revision)return;
      results.hidden=true;errors.textContent='Case comparison unavailable. The complete evidence library below is still accessible. Reload to retry.';errors.hidden=false;
      console.error(err);
    }
  });
  form.addEventListener('input',()=>{++revision;clearResult();updateConditional();});
  form.addEventListener('change',()=>{++revision;clearResult();updateConditional();});
  form.addEventListener('reset',()=>{++revision;clearResult();setTimeout(updateConditional,0);});
  updateConditional();
  // Search the static library, including all columns and all quotation rows.
  function filterLibrary(){
    const q=search.value.toLowerCase().trim();
    let count=0;
    for(const group of groups){
      const list=[...group.querySelectorAll('[data-row]')];
      let visible=0;
      for(const r of list){
        const content=(r.textContent+' '+[...r.querySelectorAll('a')].map(a=>a.getAttribute('href')).join(' ')).toLowerCase();
        r.hidden=!!q && !q.split(/\s+/).every(token=>content.includes(token));
        if(!r.hidden)visible++;
      }
      group.hidden=visible===0;
      group.querySelector('.mt-count').textContent='('+visible+(q?' / '+list.length:'')+')';
      if(q&&visible)group.open=true;
      count+=visible;
    }
    document.getElementById('mt-search-count').textContent=count+' entries';
  }
  document.getElementById('mt-library-search').hidden=false;
  search.addEventListener('input',filterLibrary);
  document.getElementById('mt-clear-search').addEventListener('click',()=>{search.value='';filterLibrary();search.focus();});
  function openLink(id){
    const row=document.getElementById(id);
    if(!row||!row.dataset.row)return;
    if(search.value){search.value='';filterLibrary();}
    const group=row.closest('details');if(group)group.open=true;
    row.scrollIntoView({block:'start'});
  }
  document.addEventListener('click',ev=>{
    const a=ev.target.closest('a[href^="#"]');
    if(a)openLink(a.getAttribute('href').slice(1));
  });
  window.addEventListener('hashchange',()=>openLink(location.hash.slice(1)));
  if(location.hash)openLink(location.hash.slice(1));
  // The form is hidden until event handlers are installed; without JS the
  // static library remains readable and no native GET can leak inputs.
  form.closest('.mt-workspace').hidden=false;
})();
