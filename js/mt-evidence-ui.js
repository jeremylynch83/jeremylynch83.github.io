/* No patient data leaves this page. Only the static evidence snapshot is loaded.
 * Complete source records remain available at the separate sources URL. */
(function() {
  'use strict';
  const form=document.getElementById('mt-form');
  if(!form) return;
  const results=document.getElementById('mt-case-results');
  const errors=document.getElementById('mt-errors');
  const controls=[...form.querySelectorAll('input[name],select[name]')];
  const G=window.MTGuidance,plain=G.plain;
  const order={consistent:0,context:1,check:2,different:3};
  const checkLabels={consistent:'Aligns',check:'Check',different:'Differs'};
  const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!==undefined&&text!==null)x.textContent=text;if(cls)x.className=cls;return x;};
  const link=(text,href)=>{const a=el('a',text);a.href=href;return a;};
  const details=(title,open=false)=>{const d=el('details',null,'mt-case-group');d.open=open;d.append(el('summary',title));return d;};
  function updateConditional(){
    const option=document.getElementById('mt-deficit-default');
    if(option){
      const value=form.elements.nihss.value;
      option.textContent=window.MTEvidence.deficitDefaultLabel(value===''?null:Number(value));
    }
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
    // One clinical assessment selector supplies the independent evidence fields.
    // No inferred severe deficit; explicit overrides survive NIHSS edits.
    Object.assign(c,window.MTEvidence.deficitAssessment(c.nihss,c.deficit));
    // A named current confirmed occlusion is an explicit status selection.
    // Keep the existing evidence-engine input contract. Do not infer a
    // previously occluded vessel or a single target in the alternative cases.
    switch(c.site){
      case null: case undefined: c.confirmed=null;break;
      case 'none': c.confirmed=c.flags.includes('recanalised')?'resolved':'absent';break;
      case 'resolved': c.site='none';c.confirmed='resolved';break;
      case 'suspected': c.confirmed='suspected';break;
      case 'multi': c.confirmed='multiple';break;
      default: c.confirmed='confirmed';break;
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
    if(c.site==='ica-e'&&c.tandem==='yes')return 'Isolated cervical ICA and a confirmed tandem intracranial occlusion are different settings. Select the intracranial culprit for a tandem lesion.';
    if(c.isolated==='yes'&&c.tandem==='yes')return 'An isolated culprit and a tandem lesion are different settings. Review the anatomy entries.';
    if(c.flags.includes('recanalised')&&c.confirmed==='confirmed'&&!c.flags.includes('reocclusion'))return 'Documented recanalisation and persistent occlusion both selected. Select documented recanalisation or specify re-occlusion.';
    return null;
  }
  const ARCHIVE='/prediction/mechanical-thrombectomy/sources/';
  const classText={
    '1':'Class 1 · Strong recommendation',
    '2a':'Class 2a · Moderate recommendation',
    '2b':'Class 2b · Weak recommendation',
    '3 No benefit':'Class 3 · No benefit',
    '3':'Class 3 · Not recommended'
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
    if(special[grade])return special[grade].replaceAll('; ',' · ');
    if(grade.startsWith('CEA only • '))return 'Carotid endarterectomy only: '+gradeText(grade.slice('CEA only • '.length))+'; not an MT recommendation';
    if(grade.includes(' and ')&&grade.split(' and ').every(x=>/^(?:II[ab]|III|[123][ab]?) \/ /.test(x)))return grade.split(' and ').map(gradeText).join('; ');
    const match=grade.match(/^(1|2a|2b|3 No benefit|3|IIa|IIb|III)(?: \/ (A|B-R|B-NR|C-LD|C-EO))?$/);
    if(match){
      const normal={IIa:'2a',IIb:'2b',III:'3'}[match[1]]||match[1];
      return classText[normal]+(match[2]?' · '+evidenceText[match[2]]:'');
    }
    return plain(grade);
  }
  function appendGrade(parent,raw){
    const readable=gradeText(raw);
    if(readable)parent.append(el('p',readable,'mt-grade'));
  }
  function auditedCriteria(parent,row){
    const record=eligibilityReview?.records?.[row.id];
    if(!record)return;
    const p=el('p',record.note,'mt-qualifier');
    p.append(document.createTextNode(' '),link('Original selection criteria',record.url));
    parent.append(p);
  }
  function sourceRecord(parent,row,label='Source record'){
    const p=el('p',null,'mt-result-link');
    p.append(link(label,ARCHIVE+'#'+row.id));
    parent.append(p);
  }
  function sourceLink(parent,source,url,location){
    if(!url)return;
    const p=el('p',null,'mt-original-source');
    p.append(link(source||'Original publication',url));
    if(location)p.append(document.createTextNode(' · '+location));
    parent.append(p);
  }
  let passages,eligibilityReview;
  function emphasise(parent,quotation){
    // Emphasis is stored as exact substrings of the verified source text.
    // Construct text nodes, not HTML, so the quotation is never altered.
    const text=quotation.text;
    const spans=quotation.emphasis.flatMap(part=>{
      const i=text.indexOf(part);
      return i<0?[]:[{start:i,end:i+part.length}];
    }).sort((a,b)=>a.start-b.start||b.end-a.end);
    let i=0;
    parent.append(document.createTextNode('“'+(quotation.leadingEllipsis?'… ':'')));
    for(const span of spans){
      if(span.start<i)continue;
      if(span.start>i)parent.append(document.createTextNode(text.slice(i,span.start)));
      parent.append(el('strong',text.slice(span.start,span.end)));
      i=span.end;
    }
    parent.append(document.createTextNode(text.slice(i)+(quotation.trailingEllipsis?' …':'')+'”'));
  }
  function visibleQuotation(parent,id,label){
    const p=passages[id];
    const q=p?.summaryQuotation||p?.quotation;
    if(!q)return;
    const block=el('blockquote',null,'mt-quote');
    block.dataset.quoteRow=id;
    block.append(el('span',q.leadingEllipsis||q.trailingEllipsis?(label.includes('(excerpt)')?label:label+' (excerpt)'):label,'mt-quote-label'));
    const body=el('p',null,'mt-quote-text');
    const original=link(null,q.url);
    original.className='mt-quote-link';
    original.title='Open original source · '+q.location;
    original.target='_blank';
    original.rel='noopener noreferrer';
    emphasise(original,q);
    body.append(original);
    block.append(body);
    const definitions={EVT:'endovascular thrombectomy',BMT:'best medical treatment',MT:'mechanical thrombectomy',IVT:'intravenous thrombolysis',IV:'intravenous',ACA:'anterior cerebral artery',sICH:'symptomatic intracranial haemorrhage'};
    const keys=Object.keys(definitions).filter(key=>q.text.split(/[^A-Za-z]+/).includes(key));
    if(keys.length)block.append(el('small',keys.map(key=>key+' = '+definitions[key]).join(' · ')));
    parent.append(block);
  }
  function passage(parent,row,label='Read full original passage'){
    const p=passages[row.id];
    if(!p)throw Error('Missing original source passage: '+row.id);
    sourceLink(parent,label,p.url,plain(p.location));
    for(const extra of p.additionalLinks||[])sourceLink(parent,extra.label,extra.url);
  }
  const fieldLabels={'N':'Participants','EVT / control':'Thrombectomy / control','95% CI or CrI':'95% confidence or credible interval','P or Pr':'P value or posterior probability','sICH':'Symptomatic intracranial haemorrhage','Target N':'Target enrolment','Hours':'Time window (hours)','Clock':'Time measured from and to','NIHSS or deficit':'NIHSS / deficit','Pre-mRS':'Prestroke mRS','Age (y)':'Age (years)','Other criteria and scope':'Other criteria and qualifications','Indexed criteria and context':'Criteria and context'};
  function fields(row,keys){
    const dl=el('dl',null,'mt-full-criteria');
    for(const key of keys){
      const v=eligibilityReview?.records?.[row.id]?.fields?.[key]??row.values[key];
      if(v===undefined||v===null||v==='·'||v==='')continue;
      const item=el('div'),dd=el('dd');
      item.append(el('dt',fieldLabels[key]||plain(key)),dd);
      const label=key==='Measure'?G.measure(v):plain(v);
      const value=row.links[key]?link(label,row.links[key]):el('strong',label);
      dd.append(value);dl.append(item);
    }
    return dl;
  }
  function record(row,keys,title){
    const card=el('article',null,'mt-record');
    if(title)card.append(el('h3',plain(title)));
    card.append(fields(row,keys));
    sourceRecord(card,row);
    return card;
  }
  function checkItems(match){
    if(!match.checks.length)return null;
    const u=el('ul');
    for(const c of match.checks){
      if(c.notApplicable||['Age not entered; adult source criteria','Persistent occlusion not confirmed'].includes(c.label))continue;
      u.append(el('li',checkLabels[c.status]+' · '+plain(c.label)));
    }
    if(!u.children.length)return null;
    return u;
  }
  function appendChecks(parent,m){
    const checks=checkItems(m);
    if(!checks)return;
    const d=el('details',null,'mt-criteria');
    d.append(el('summary','Compare entered criteria'),checks);parent.append(d);
  }
  function section(title,id){
    const s=el('section',null,'mt-section');s.id=id;s.append(el('h2',title));return s;
  }
  function sorted(rows){return [...rows].sort((a,b)=>
    Number(a.status==='different')-Number(b.status==='different')||
    Number(!!a.cautions?.length)-Number(!!b.cautions?.length)||
    order[a.status]-order[b.status]||a.row.row-b.row.row);}
  // Within each relevance group, group by direction before the existing clinical priority.
  const directionRank=tone=>tone==='support'?0:tone==='against'?2:1;
  const trialTone=info=>info.result===G.favours?'support':info.result===G.neutral?'against':'uncertain';
  function by(rows,key){
    const m=new Map();
    for(const row of rows){const k=row.row.values[key];if(!m.has(k))m.set(k,[]);m.get(k).push(row);}
    return m;
  }
  const trialKeys=['Anatomy','Hours','Clock','NIHSS or deficit','Pre-mRS','Age (y)','ASPECTS','Imaging and scope','Selection source'];
  function sourceTitle(row){
    const v=row.values;
    const source=v.Guideline||v['Original source'];
    const location=passages[row.id].location
      .replace(/^PICO /,'Clinical question ').replace(' • CC 6',' · Clinical consideration 6')
      .replace(' + 8',' and §1.4.8').replace('Abstract • direct admission','Direct admission');
    return source+' · '+location;
  }
  function conditionList(conditions,className='mt-pending'){
    const list=el('ul',null,className);
    for(const condition of conditions)list.append(el('li',condition));
    return list;
  }
  function recommendation(card,m,c,summary,nested=false){
    const different=m.status==='different';
    const pending=G.remaining(m,c);
    const affirmative=G.supportsProcedure(m.row.id);
    if(different)card.append(el('p','Different criteria · '+(affirmative?'Requires ':'Source applies to ')+G.differences(m,c).join(' AND '),'mt-diff'));
    const h=el(nested?'h4':'h3');
    // Keep full stratum wording unless the same distinction is already
    // explicitly present among the outstanding criteria.
    const short=G.conditionalActions[m.row.row];
    const action=affirmative&&pending.length&&short&&
      (m.row.id==='guide-51'||m.row.id==='guide-14'||m.row.id==='guide-15'||
       (m.row.id==='guide-8'&&pending.some(x=>x.includes('ineligible for intravenous thrombolysis')))||
       ([9,10,11,13,24].includes(m.row.row)&&pending.some(x=>x.includes('hours from ')))||
       ([18,19,20,21,41,42].includes(m.row.row)&&pending.some(x=>x.includes('ASPECTS')||([20,21].includes(m.row.row)&&x.includes('prestroke mRS'))))||
       ([29,30].includes(m.row.row)&&pending.some(x=>x.includes('M2'))))?short:summary.action;
    h.append(el('strong',action));
    if(affirmative&&pending.length){
      // Reserve treatment conditions for an explicit recommendation to treat.
      // Every listed condition is still outstanding; OR alternatives stay grouped.
      h.append(el('span',/\bif\b/.test(action)?' · also requires:':' if:','mt-condition'));
    }
    card.append(h);
    if(affirmative&&pending.length)card.append(conditionList(pending));
    // Use the pending list as the criterion summary instead of repeating
    // the population immediately below it. Keep independent advice visible.
    if(!affirmative&&pending.length){
      // A negative recommendation's population is its scope, not a route to MT.
      card.append(el('p','Scope to confirm:','mt-criteria-label'));
      const scope=conditionList(pending);
      scope.dataset.criteria='scope';
      card.append(scope);
    }
    const context=pending.length?G.compactNotes[m.row.id]:summary.scope;
    if(context)card.append(el('p',context,pending.length?'mt-qualifier':'mt-scope'));
  }
  function trialPending(card,matches,c){
    const {common,alternatives}=G.trialConditions(matches,c);
    if(!common.length&&!alternatives.length)return;
    card.append(el('p','Trial population criteria still to confirm:','mt-criteria-label'));
    if(common.length)card.append(conditionList(common));
    if(alternatives.length){
      card.append(el('p',common.length?'And one of these entry pathways:':'One of these entry pathways:','mt-criteria-label'));
      const routes=el('ul',null,'mt-pending mt-trial-routes');
      for(const route of alternatives){
        const item=el('li');item.append(el('strong',route.label+': '),el('span',route.pending.join(' AND ')));
        routes.append(item);
      }
      card.append(routes);
    }
  }
  function guidelineStatement(m,c,nested=false,label=''){
    const row=m.row,v=row.values,p=passages[row.id],summary=G.descriptions[row.id];
    const card=el(nested?'div':'article',null,nested?'mt-guideline-branch':'mt-advice');
    card.dataset.row=row.id;
    card.dataset.tone=G.directions[row.id];
    card.dataset.direction=G.directions[row.id];
    if(m.status==='different')card.dataset.relevance='different';
    else if(m.cautions?.length)card.dataset.relevance='limited';
    else if(m.contextual)card.dataset.relevance='context';
    const header=el('div',null,'mt-citation');
    if(nested)header.append(el('strong',label,'mt-branch-label'));
    header.append(link(nested?sourceTitle(row).split(' · ').slice(1).join(' · '):sourceTitle(row),p.url));
    let grade=v['Class / evidence']||v['Grade or design'];
    if(row.id==='edge-29')grade='Carotid endarterectomy only';
    if(row.id==='guide-28')grade='Imaging clarification';
    if(row.id==='edge-60')grade='2b / B-NR';
    const readable=gradeText(grade);
    if(readable)header.append(el('span',readable,'mt-strength'));
    card.append(header);
    recommendation(card,m,c,summary,nested);
    if(m.status!=='different'&&m.cautions?.length)for(const caution of m.cautions)
      card.append(el('p',caution,'mt-applicability'));
    if(m.broaderAnatomy)card.append(el('p','The source describes a broader occlusion category. Applicability to the selected segment needs confirmation.','mt-qualifier'));
    if(row.id==='guide-19'&&c.aspects===0)card.append(el('p','ASPECTS 0 is grouped with scores 1 and 2. There is no separate recommendation for score 0.','mt-qualifier'));
    if(row.id==='guide-29'&&c.dominance==='exact50')card.append(el('p','This source usually defines dominance as more than 50% of the territory. The American guideline includes exactly 50%.','mt-qualifier'));
    if(row.id==='guide-54'||row.id==='guide-55')card.append(el('p','Expert opinion from 2019, before the MILD-MT trial.','mt-qualifier'));
    if(row.id.startsWith('guide-')&&G.quotedRows.has(row.row))visibleQuotation(card,row.id,'Original recommendation');
    // Both M3/M4 statements come from a single table cell. Show the
    // verbatim cell once, on the main card whether supportive or negative.
    if(!nested&&['guide-35','guide-36'].includes(row.id))visibleQuotation(card,'guide-36','Original recommendation');
    return card;
  }
  function guidelineSource(m,c,statement,seen){
    const row=m.row,p=passages[row.id],summary=G.descriptions[row.id];
    const d=el('article',null,'mt-record');
    d.dataset.sourceRow=row.id;
    sourceRecord(d,row,'Indexed criteria and source record · '+plain(p.location));
    auditedCriteria(d,row);
    // Each statement already contains its guideline citation, action,
    // unresolved criteria (or conflicting criteria), scope and quote.
    // Do not reproduce any of them in the expandable source details.
    const normalize=v=>v.toLowerCase().replace(/\s+/g,' ').trim();
    const shown=normalize(statement.textContent);
    // Additional caveats remain available, including source footnotes. An
    // identical note already in the statement must not be displayed again.
    if(summary.detail){
      const detail=normalize(summary.detail);
      if(!shown.includes(detail)&&!seen.caveats.has(detail))
        d.append(el('p',summary.detail,'mt-qualifier'));
      seen.caveats.add(detail);
    }
    // For a partially entered case, the already matched criteria are new
    // information. For a fully specified or differing case the full scope
    // is already shown. Never echo the unresolved or differing checklist.
    const outstanding=G.remaining(m,c).length;
    const matched=G.matched(m,c).filter(text=>(outstanding||text.includes('inferred from NIHSS'))&&!shown.includes(normalize(text)));
    if(matched.length){
      d.append(el('p',matched.some(text=>text.includes('inferred from NIHSS'))?'Matched criteria:':'Matched entered criteria:','mt-criteria-label'));
      d.append(conditionList(matched,'mt-matched'));
    }
    for(const entry of p.additionalLinks||[]){
      const key=entry.label+' '+entry.url;
      if(seen.links.has(key))continue;
      seen.links.add(key);
      sourceLink(d,entry.label,entry.url);
    }
    for(const entry of m.notes){
      const key=ARCHIVE+'#'+entry.row.id;
      if(seen.links.has(key))continue;
      seen.links.add(key);
      const note=entry.row.values;
      const line=el('p',null,'mt-context');
      line.append(link(plain(note.Topic+' · '+note['Anatomy or setting']),ARCHIVE+'#'+entry.row.id));
      d.append(line);
    }
    return d;
  }
  function guidelineCard(group,c){
    const {key,lead,others,tone,qualificationOnly}=group;
    const card=guidelineStatement(lead,c);
    card.dataset.guideline=key;
    card.dataset.tone=tone;
    if(qualificationOnly)card.prepend(el('p','Qualification only · Not a stand-alone indication for thrombectomy','mt-qualifier'));
    const d=details('Criteria and source details');d.className='mt-review';
    const seen={caveats:new Set(),links:new Set()};
    d.append(guidelineSource(lead,c,card,seen));
    for(const item of others){
      const {match,label,collapsed}=item;
      const statement=guidelineStatement(match,c,true,label);
      if(collapsed){
        // Every recommendation remains available with its own grade and source,
        // including known differences and overlapping summary-table statements.
        d.append(statement,guidelineSource(match,c,statement,seen));
      }else{
        card.append(statement);
        d.append(guidelineSource(match,c,statement,seen));
      }
    }
    card.append(d);
    return card;
  }
  function renderGuidelines(comp,c,edges){
    if(!comp.guide.length&&!edges.length)return null;
    const s=section('Guideline recommendations','mt-guidelines');
    const triaged=G.triage(comp,edges,c);
    const {main,more,different,notes,beyond}=triaged;
    if(!main.length&&!more.length&&!different.length&&!notes.length)return null;
    if(beyond&&comp.guide.length&&c.site!=='ica-e'){
      s.append(el('p','No thrombectomy recommendation in this index specifically addresses treatment beyond 24 hours. The time reference points vary by source.','mt-case-note'));
    }
    // One entry per genuine guideline document; alternative clauses and
    // qualifications belong inside it, not in competing result cards.
    const groups=G.documentGroups(triaged,c);
    const excluded=groups.filter(g=>g.different);
    for(const group of groups.filter(g=>!g.different))s.append(guidelineCard(group,c));
    if(excluded.length){
      const other=details('Guidelines with different criteria ('+excluded.length+')');
      other.className='mt-excluded';
      for(const group of excluded)other.append(guidelineCard(group,c));
      s.append(other);
    }
    if(notes.length){
      const group=details('Related guideline references');
      for(const m of notes){
        const v=m.row.values;
        sourceLink(group,plain(v.Topic+' · '+v['Anatomy or setting'])+' · '+sourceTitle(m.row),passages[m.row.id].url);
      }
      s.append(group);
    }
    return s;
  }
  function renderTrials(comp,data,edges,c){
    if(!comp.trial.length&&!edges.length)return null;
    const s=section('Randomised trial evidence','mt-trials');
    const groups=by(sorted(comp.trial),'Trial paper'),contexts=by(sorted(edges),'Original source');
    const entries=[...new Set([...groups.keys(),...contexts.keys()])].map(trial=>({
      trial, matches:groups.get(trial)||[], contextRows:contexts.get(trial)||[],
      info:G.trials[trial], outcomes:data.result.rows.filter(x=>x.values['Trial paper']===trial)
    }));
    // Entry eligibility and overall trial direction are separate. A trial
    // that excluded the selected population must never appear as a green
    // treatment option, even when the overall randomised result is positive.
    for(const entry of entries){
      entry.outside=entry.matches.every(m=>m.status==='different');
      entry.possible=entry.matches.filter(m=>m.status!=='different');
      entry.limited=!entry.outside&&entry.possible.every(m=>!!m.cautions?.length);
      entry.subgroup=!entry.outside?G.subgroup(entry.trial,c):null;
      entry.tone=entry.outside||entry.limited?'uncertain':entry.subgroup?.tone||trialTone(entry.info);
    }
    entries.sort((a,b)=>Number(a.outside)-Number(b.outside)||
      directionRank(a.tone)-directionRank(b.tone)||
      Number(a.limited)-Number(b.limited));
    const excluded=entries.filter(e=>e.outside);
    const other=excluded.length?details('Trials with different entry criteria ('+excluded.length+')'):null;
    if(other)other.className='mt-excluded';
    for(const {trial,matches,contextRows,info,outcomes,outside,possible,limited,tone,subgroup} of entries){
      const isolated=c.site==='ica-e';
      const card=el('article',null,'mt-advice');
      card.dataset.trial=trial;
      card.dataset.tone=tone;
      if(outside)card.dataset.relevance='different';
      else if(limited)card.dataset.relevance='limited';
      else if(isolated)card.dataset.relevance='isolated';
      const header=el('div',null,'mt-citation');
      header.append(link(trial+' ('+info.year+')',outcomes[0].links['Trial paper']));
      card.append(header);
      if(outside){
        card.append(el('p','Different criteria · No indexed entry pathway matches the entered criteria.','mt-diff'));
      }
      if(limited){
        const cautions=[...new Set(possible.flatMap(m=>m.cautions||[]))];
        for(const caution of cautions)card.append(el('p',caution,'mt-applicability'));
      }
      const h=el('h3');h.append(el('strong',subgroup?.result||info.result));card.append(h);
      if(outside)card.append(el('p','Result in the trial population; not evidence of benefit or no benefit for this excluded case.','mt-qualifier'));
      if(outside){
        const conflicts=matches.map(m=>(matches.length>1?plain(m.row.values.Group)+': ':'')+
          'requires '+G.differences(m,c).join(' AND '));
        card.append(conditionList(conflicts,'mt-differences'));
      }else trialPending(card,matches,c);
      if(subgroup){
        sourceLink(card,subgroup.label,subgroup.source);
        for(const finding of subgroup.findings)card.append(el('p',finding,'mt-estimate'));
      }else{
        if(info.note)card.append(el('p',info.note,'mt-trial-note'));
        for(const outcome of outcomes)card.append(el('p',G.trialEstimate(outcome),'mt-estimate'));
        const safety=G.trialSafety(outcomes[0]);
        if(safety)card.append(el('p',safety,'mt-safety'));
        if(G.trialQuotes[trial])visibleQuotation(card,...G.trialQuotes[trial]);
      }
      const d=details('Trial criteria and full results');d.className='mt-review';
      sourceLink(d,'Original '+(trial==='DISTALS'?'conference abstract':'publication'),outcomes[0].links['Trial paper']);
      if(subgroup){
        d.append(el('p','Overall trial: '+info.result,'mt-trial-note'));
        if(info.note)d.append(el('p',info.note,'mt-qualifier'));
        if(G.trialQuotes[trial])visibleQuotation(d,...G.trialQuotes[trial]);
      }
      if(trial==='DAWN')d.append(el('p','For functional independence, the abstract reports a 95% credible interval of 24 to 44 percentage points. The results text gives 21 to 44.','mt-qualifier'));
      for(const m of matches){
        const row=m.row,v=row.values;
        const card=el('article',null,'mt-record');
        card.append(el('h3',plain(v.Group)));
        if(m.status==='different')card.append(el('p','Different criteria · Requires '+G.differences(m,c).join(' AND '),'mt-diff'));
        card.append(fields(row,trialKeys));
        passage(card,row,'Read full trial selection criteria');
        auditedCriteria(card,row);
        appendChecks(card,m);sourceRecord(card,row);d.append(card);
      }
      for(const result of outcomes){
        const card=record(result,['N','EVT / control','Measure','Estimate','95% CI or CrI','P or Pr','Mortality','sICH','Analysis and safety'],result.values.Outcome);
        d.append(card);
      }
      for(const m of contextRows)d.append(contextCard(m));
      card.append(d);(outside?other:s).append(card);
    }
    if(other)s.append(other);
    return s;
  }
  function contextCard(m){
    const row=m.row,v=row.values;
    const card=el('article',null,'mt-record');
    card.append(el('h3',plain(v['Anatomy or setting']||v['Original source']||v.Trial||v.Topic)));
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
    auditedCriteria(card,row);appendChecks(card,m);sourceRecord(card,row);return card;
  }
  function simpleSection(title,id,matches,groupKey,open=false){
    if(!matches.length)return null;
    const s=section(title,id);
    for(const [group,rows] of by(sorted(matches),groupKey)){
      const d=details(plain(group),open);
      for(const m of rows)d.append(contextCard(m));
      s.append(d);
    }
    return s;
  }
  let dataPromise;
  let revision=0;
  function loadData(){
    if(!dataPromise)dataPromise=Promise.all([
      '/data/mt/evidence.json?v=2','/data/mt/passages.json?v=4'
    ].map(url=>fetch(url,{credentials:'omit'}).then(r=>{if(!r.ok)throw Error('Evidence snapshot unavailable');return r.json();}))).then(([x,review])=>{
      const map=Object.fromEntries(x.sheets.map(s=>[s.id,s]));
      eligibilityReview=x.eligibilityReview;
      if(eligibilityReview?.version!==1)throw Error('Eligibility review unavailable');
      map.guide={...map.guide,rows:[...map.guide.rows,...eligibilityReview.guidelines]};
      map.extra={...map.extra,rows:[...map.extra.rows,...eligibilityReview.additional]};
      if(review.version!==1||!review.records)throw Error('Source passage review unavailable');
      for(const kind of ['guide','trial','edge','tquote','extra','ongoing']){
        for(const row of map[kind].rows){
          const record=review.records[row.id];
          if(!record||typeof record.url!=='string'||!record.url.startsWith('https://'))throw Error('Missing source passage '+row.id);
          if(kind==='guide'&&!G.descriptions[row.id])throw Error('Missing recommendation '+row.id);
        }
      }
      for(const row of map.trial.rows){
        const name=row.values['Trial paper'];
        if(!G.trials[name]||!map.result.rows.some(x=>x.values['Trial paper']===name))throw Error('Missing trial result '+name);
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
        renderGuidelines(comp,c,guideEdges),
        renderTrials(comp,map,trialEdges,c),
        simpleSection('Additional evidence','mt-additional',[...comp.extra,...otherEdges],'Topic',false)
      ].filter(Boolean);
      if(!sections.length){
        results.replaceChildren(el('p','No matching evidence for the selected details.'));
      }else{
        results.replaceChildren(...sections);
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
