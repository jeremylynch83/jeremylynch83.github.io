/* Display summaries of the linked recommendations. These are editorial text, never quotations.
 * Keys identify the original workbook rows. Sorting does not change clinical comparisons. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.MTGuidance=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const known=value=>value!==null&&value!==undefined&&value!=='';
  const descriptions={};
  function add(id,action,scope,detail=''){
    descriptions[typeof id==='number'?'guide-'+id:id]={action,scope,detail};
  }
  const earlyUK='Proximal anterior intracranial large vessel occlusion, disabling deficit, NIHSS ≥6 and prestroke mRS 0–2. Start within 6 hours of known onset.';
  const lateUK='Internal carotid or M1 occlusion, disabling deficit, NIHSS ≥6, prestroke mRS 0–1 and ASPECTS ≥3. Includes wake-up stroke. Add intravenous thrombolysis if eligible.';
  add(7,'Consider intravenous thrombolysis and thrombectomy together',earlyUK);
  add(8,'Consider thrombectomy if intravenous thrombolysis is contraindicated',earlyUK+' Thrombectomy must remain an option.');
  add(9,'Consider thrombectomy at 6–12 hours regardless of core volume',lateUK);
  add(10,'Consider thrombectomy at 12–24 hours with perfusion mismatch >15 mL',lateUK+' CT or MRI perfusion is required regardless of core volume.');
  add(11,'Consider thrombectomy within 12 hours of onset','Intracranial vertebral or basilar occlusion, NIHSS ≥10 and favourable posterior circulation ASPECTS and Pons-Midbrain Index. Add intravenous thrombolysis if eligible.','The guideline advises caution after age 80.');
  add(12,'Use caution when considering posterior circulation thrombectomy','Presentation at 12–24 hours or age over 80 years. Evidence in these groups is limited.');
  const nice='NIHSS >5 and prestroke mRS <3. Review clinical status and the extent of established infarction.';
  add(13,'Offer thrombectomy as soon as possible within 6 hours of symptom onset','Proximal anterior occlusion confirmed by CT or MR angiography. '+nice+' Add intravenous thrombolysis if eligible within its licensed window.');
  add(14,'Offer thrombectomy as soon as possible if tissue can be salvaged','6–24 hours since last known well, including wake-up stroke. Proximal anterior occlusion on CT or MR angiography and imaging evidence of limited infarction and salvageable tissue. '+nice);
  add(15,'Consider thrombectomy as soon as possible if tissue can be salvaged','Within 24 hours of last known well, including wake-up stroke. Proximal posterior occlusion (basilar or posterior cerebral artery) on CT or MR angiography and imaging evidence of limited infarction and salvageable tissue. '+nice+' Add intravenous thrombolysis if eligible within its licensed window.');
  const anterior='Intracranial internal carotid or M1 occlusion, NIHSS ≥6, ';
  const early='Presentation within 6 hours of symptom onset. ';
  const late='Presentation 6–24 hours after symptom onset. ';
  add(16,'Thrombectomy is recommended',early+anterior+'prestroke mRS 0–1 and ASPECTS 3–10.');
  add(17,'Thrombectomy is recommended',late+anterior+'prestroke mRS 0–1 and ASPECTS ≥6.');
  add(18,'Thrombectomy is recommended for selected patients with ASPECTS 3–5',late+anterior+'age <80, prestroke mRS 0–1 and no significant mass effect.','The source footnote describes limited evidence in renal failure, refractory hypertension, confounding illness and short life expectancy.');
  add(19,'Thrombectomy is reasonable for selected patients with ASPECTS 0–2',early+anterior+'age <80, prestroke mRS 0–1 and no significant mass effect.','See the source footnote on tortuosity, unreliable clinical assessment, suspected intracranial stenosis and life expectancy.');
  add(20,'Thrombectomy is reasonable with prestroke mRS 2',early+anterior+'ASPECTS ≥6 and prestroke mRS 2.');
  add(21,'Thrombectomy may be reasonable with prestroke mRS 3–4',early+anterior+'ASPECTS ≥6 and prestroke mRS 3–4.');
  add(22,'Thrombectomy is reasonable, although benefit is uncertain',early+'Dominant proximal M2 occlusion, NIHSS ≥6, prestroke mRS 0–1 and ASPECTS ≥6. Dominance means supply to at least half of the middle cerebral artery territory.');
  add(23,'Thrombectomy is not recommended to improve functional outcome','Within 6 hours of onset. Non-dominant or codominant proximal M2, distal middle cerebral, anterior cerebral or posterior cerebral artery occlusion.');
  const basilar='Basilar occlusion, prestroke mRS 0–1 and posterior circulation ASPECTS ≥6. ';
  add(24,'Thrombectomy is recommended within 24 hours of symptom onset',basilar+'NIHSS ≥10 at presentation.');
  add(25,'The benefit of thrombectomy within 24 hours is uncertain',basilar+'NIHSS 6–9 at presentation. Functional benefit and reduction in mortality are unproven for this group.');
  add(26,'Stent retrievers have no demonstrated functional benefit in this group','Device-specific guidance for non-dominant or codominant M2, M3 and medium or distal anterior or posterior cerebral artery occlusions.');
  add(27,'Acute treatment of both occlusions may be reasonable','Tandem extracranial and intracranial anterior circulation occlusions during thrombectomy. This can include emergency extracranial stenting.');
  add(28,'Perfusion imaging can help if immediately available','This correction concerns CT or MR perfusion in late-window assessment. It gives no separate thrombectomy indication.');
  add(29,'Thrombectomy is reasonable for a disabling proximal or dominant M2 occlusion','Either feature can apply. The guideline places particular weight on moderate or severe deficits and salvageable tissue.');
  add(30,'Thrombectomy may be considered for disabling distal, codominant or non-dominant M2 occlusion','NIHSS ≥6 with a disabling deficit.');
  add(31,'Routine thrombectomy is not recommended for mild, non-disabling deficits','Distal or non-dominant M2 occlusion with low stroke severity and non-disabling symptoms.');
  add(32,'The summary table advises thrombectomy for disabling proximal or dominant M2 occlusion','Favourable CT, CT perfusion or MRI findings. The table assigns Class 2a and the main text describes treatment as reasonable.');
  add(33,'The summary table describes thrombectomy as reasonable in severe presentations','Non-dominant, codominant or distal M2 occlusion with NIHSS ≥6. The table assigns Class 2b. The main text specifies a disabling deficit.');
  add(34,'Routine thrombectomy is not recommended for non-dominant or low-severity M2 occlusions','The summary table is broader than the main text. It also discusses selected severe presentations separately.');
  add(35,'Routine thrombectomy is not recommended for M3 or M4 occlusion','Distal middle cerebral artery occlusion. The guideline gives separate advice for selected severe presentations.');
  add(36,'Thrombectomy may be considered in selected M3 or M4 occlusions','Severe deficit, favourable imaging and poor response to intravenous thrombolysis are all specified.');
  add(37,'Routine thrombectomy is not recommended for isolated A2 or A3 occlusion','Isolated distal anterior cerebral artery occlusion.');
  add(38,'Consider thrombectomy in selected A2 or A3 occlusions','Disabling deficit, a large territory at risk, favourable imaging and good baseline function.');
  add(39,'Routine thrombectomy is not recommended for isolated posterior cerebral artery occlusion','An isolated P1, P2 or P3 occlusion.');
  add(40,'Thrombectomy may be considered for selected P1, P2 or P3 occlusions','Severe disabling deficit or inability to receive intravenous thrombolysis.');
  const core='Internal carotid or M1 occlusion, age 18–80 and prestroke mRS 0–1. ';
  add(41,'Thrombectomy is recommended for ASPECTS 0–5 on non-contrast CT or MRI',early+core);
  add(42,'Thrombectomy is recommended for ASPECTS 3–5 on non-contrast CT or MRI',late+core);
  add(43,'Thrombectomy is recommended when the specified CT perfusion criteria are met',late+core+'Review the SELECT2 and ANGEL-ASPECT imaging criteria in the source.');
  add(44,'The benefit of thrombectomy is uncertain for ASPECTS 0–2',late+core+'Assessment by non-contrast CT or MRI.');
  const european='Basilar occlusion, NIHSS ≥10 and posterior circulation ASPECTS 7–10, without very extensive bilateral or brainstem ischaemic injury. ';
  const caveats='The trials varied in use of intravenous thrombolysis and prevalence of intracranial atherosclerosis. Benefit appeared greater for proximal and middle than distal occlusions.';
  add(45,'Thrombectomy plus best medical treatment is suggested',european+'Presentation within 6 hours of last seen well.',caveats);
  add(46,'Thrombectomy plus best medical treatment is suggested',european+'Presentation 6–24 hours after last known well.',caveats);
  add(47,'Best medical treatment alone is suggested over adding thrombectomy','Basilar occlusion, NIHSS <10 and posterior circulation ASPECTS 7–10, presenting within 24 hours of last known well.','The guideline found no clear efficacy advantage with thrombectomy in this subgroup and noted a safety concern.');
  add(48,'Evidence is insufficient to recommend for or against reperfusion','Basilar occlusion with posterior circulation ASPECTS 0–6. Expert consensus favours weighing age, frailty and prestroke disability.');
  add(49,'A majority of the expert panel suggested avoiding reperfusion','Basilar occlusion with very extensive bilateral or brainstem ischaemic injury. This applies to reperfusion generally and reflects a 7 of 10 expert vote.');
  add(50,'Evidence is insufficient to select patients by advanced imaging alone','Basilar occlusion. This statement concerns the use of perfusion, core or collateral imaging for reperfusion selection.');
  add(51,'Offer thrombectomy if all four eligibility criteria are met','Age >18 with independent baseline function, disabling stroke within 24 hours of last known well, an accessible anterior large vessel or basilar occlusion, and imaging assessment of the infarct.','The stroke physician and neurointerventionalist should review the brain tissue criteria together.');
  add(52,'Consider thrombectomy individually after specialist discussion','Routine use for M2, A2 or P2 occlusion is unsupported. Other eligibility criteria must be satisfied. The stroke physician and neurointerventionalist should discuss the case.');
  add(53,'The guideline recommends enrolment in a randomised thrombectomy trial','Large vessel occlusion with NIHSS 0–5 within 24 hours of last known well. This 2019 guidance predates MILD-MT.');
  add(54,'Experts considered thrombectomy reasonable in selected patients unable to enter a trial','Large vessel occlusion with NIHSS 0–5 and either a disabling deficit or deterioration despite intravenous thrombolysis. Each scenario received 9 of 11 votes.');
  add(55,'There was no majority in favour of thrombectomy for non-disabling deficits','Large vessel occlusion with NIHSS 0–5 when trial enrolment is unavailable. Five of 11 experts supported treatment.');
  add(56,'Age alone should not preclude thrombectomy','Assess patients aged 80–99 individually when thrombectomy is otherwise indicated.');
  add(57,'Thrombocytopenia alone should not preclude thrombectomy','Assess the underlying cause and bleeding risk in an otherwise appropriate candidate.');
  add(58,'No absolute platelet count excludes thrombectomy','The panel identified particular concern below 20 × 10⁹/L. It considered haematology advice reasonable in severe thrombocytopenia.');
  add(59,'Weigh thrombectomy risks and benefits for the specific connective tissue disorder','Individual assessment is advised for collagen vascular disease.');
  add(60,'Recent surgery alone should not preclude thrombectomy','This guidance concerns thrombectomy. Assess intravenous thrombolysis separately.');
  add(61,'Endocarditis alone should not preclude thrombectomy','This guidance concerns thrombectomy. Assess intravenous thrombolysis separately.');
  add(62,'Consider thrombectomy in pregnancy using the usual indications','Acute ischaemic stroke due to large vessel occlusion. Use radiation precautions and involve obstetrics and anaesthesia early.');
  add(63,'Intravenous thrombolysis plus thrombectomy is recommended over thrombectomy alone','Direct admission to a thrombectomy centre within 4.5 hours of onset, anterior large vessel occlusion and eligibility for both treatments. Neither treatment should delay the other.');
  add(64,'Thrombectomy is indicated for selected large-core stroke','Anterior circulation large vessel occlusion within 24 hours of last known well, with core volume 70–149 mL or ASPECTS 3–5, and the other selection criteria of a named large-core randomised trial.','Recommendations 2–7 flow from recommendation 1; age, severity and disability recommendations do not override the imaging and trial-selection scope.');
  add(65,'Historical recommendation for thrombectomy without extensive infarction','Within 6 hours; the guideline gives CT ASPECTS ≥6 or measured core ≤70 mL as examples of selection without extensive infarction.','Published before the modern large-core RCTs.');
  add(66,'Historical recommendation for thrombectomy meeting DAWN or DEFUSE 3 criteria','6–24 hours from last known well; one of the trial selection pathways must apply.','Published before the modern large-core RCTs.');
  add(67,'Historical guideline recommends randomised trial enrolment for extensive infarction','ASPECTS <6 or core volume >70 mL. Modern large-core RCTs were not available in 2019.');
  add(68,'Historical expert opinion: thrombectomy may be reasonable individually','Selected extensive infarction cases unable to enter a randomised trial. All 11 experts agreed. This predates the modern large-core RCTs.');
  add('edge-29','No specific thrombectomy recommendation is indexed for isolated cervical carotid occlusion','The linked Class 3 recommendation concerns emergency carotid endarterectomy within 48 hours for high-grade stenosis or occlusion without an intracranial occlusion. It reports no functional benefit from that operation.');
  add('edge-58','Assess children individually for thrombectomy','The expert panel advises against withholding thrombectomy solely on grounds of paediatric age, including in neonates and infants.');
  add('edge-59','Thrombectomy can be effective in children aged 6 years or older','Acute neurological symptoms with large vessel occlusion. Within 6 hours of onset, treatment by an experienced team is specified. At 6–24 hours, potentially salvageable brain tissue is required.');
  add('edge-60','Thrombectomy may be reasonable from 28 days to 6 years of age','Acute symptoms, including a first seizure, with large vessel occlusion within 24 hours of onset, potentially salvageable tissue and an operator experienced in paediatric intervention.');

  // A phrase about research, an outcome, or a trial method is never a recommendation.
  const quotedRows=new Set([13,14,15,16,17,18,19,23,34,37,47,51,57,60,63,64]);
  // Show only reviewed result/conclusion passages that directly describe
  // efficacy, clinical outcome or safety, not methods, recruitment or IVT use.
  // The conference primary outcome is a reperfusion outcome, not disability.
  const trialQuotes={
    'MILD-MT':['tquote-7','Original conclusion (excerpt)'],
    'DAWN':['tquote-8','Original conclusion (excerpt)'],
    'DEFUSE 3':['tquote-9','Original outcome'],
    'MR CLEAN-LATE':['tquote-10','Original interpretation (excerpt)'],
    'RESCUE-Japan LIMIT':['tquote-11','Original secondary outcome'],
    'SELECT2':['tquote-12','Original conclusion'],
    'ANGEL-ASPECT':['tquote-13','Original conclusion (excerpt)'],
    'TENSION':['tquote-14','Original interpretation (excerpt)'],
    'LASTE':['tquote-15','Original conclusion (excerpt)'],
    'TESLA':['tquote-16','Original conclusion'],
    'BEST':['tquote-17','Original conclusion'],
    'BASICS':['tquote-18','Original conclusion (excerpt)'],
    'ATTENTION':['tquote-19','Original conclusion (excerpt)'],
    'BAOCHE':['tquote-20','Original conclusion (excerpt)'],
    'ESCAPE-MeVO':['tquote-21','Original conclusion'],
    'DISTAL':['tquote-22','Original conclusion (excerpt)'],
    'DISCOUNT':['tquote-23','Original conclusion (excerpt)'],
    'ORIENTAL-MeVO':['tquote-24','Original conclusion (excerpt)'],
    'LATE-MT':['tquote-25','Original conclusion (excerpt)'],
    'DISTALS':['extra-24','Original conference primary outcome']
  };
  // Outstanding criteria are listed once. Retain clinically relevant
  // advice which is not represented by those structured conditions; the
  // full source population remains available via the linked source record.
  const compactNotes={
    'guide-9':'Includes wake-up stroke. Add intravenous thrombolysis if eligible.',
    'guide-10':'Includes wake-up stroke. Add intravenous thrombolysis if eligible.',
    'guide-11':'Add intravenous thrombolysis if eligible. The guideline advises caution after age 80.',
    'guide-12':'Evidence in these late-window or older patients is limited.',
    'guide-13':'Confirm proximal anterior occlusion by CT or MR angiography. Add intravenous thrombolysis if eligible within its licensed window.',
    'guide-14':'Confirm proximal anterior occlusion by CT or MR angiography. Includes wake-up stroke.',
    'guide-15':'Confirm proximal posterior occlusion by CT or MR angiography. Includes wake-up stroke. Add intravenous thrombolysis if eligible within its licensed window.',
    'guide-25':'Functional benefit and reduction in mortality are unproven for this group.',
    'guide-27':'During thrombectomy, this can include emergency extracranial stenting.',
    'guide-28':'CT or MR perfusion in late-window assessment; no separate thrombectomy indication.',
    'guide-29':'The guideline places particular weight on moderate or severe deficits and salvageable tissue.',
    'guide-32':'The summary table considers CT, CT perfusion or MRI findings.',
    'guide-33':'The main text also specifies a disabling deficit.',
    'guide-34':'The summary table is broader than the main text and discusses selected severe presentations separately.',
    'guide-48':'Expert consensus favours weighing age, frailty and prestroke disability.',
    'guide-49':'The expert consensus applies to reperfusion generally.',
    'guide-50':'This concerns perfusion, core or collateral imaging for reperfusion selection.',
    'guide-51':descriptions['guide-51'].detail,
    'guide-52':'Routine use for M2, A2 or P2 occlusion is unsupported.',
    'guide-53':'This 2019 guidance predates MILD-MT.',
    'guide-56':'Individual assessment when thrombectomy is otherwise indicated.',
    'guide-57':'Assess the underlying cause and bleeding risk in an otherwise appropriate candidate.',
    'guide-58':'Particular concern below 20 × 10⁹/L; consider haematology advice in severe thrombocytopenia.',
    'guide-59':'Individual assessment is advised for collagen vascular disease.',
    'guide-60':'Assess intravenous thrombolysis separately.',
    'guide-61':'Assess intravenous thrombolysis separately.',
    'guide-62':'Use radiation precautions and involve obstetrics and anaesthesia early.',
    'guide-63':'Neither treatment should delay the other.',
    'guide-64':'Recommendations 2–7 share this selection scope.',
    'edge-60':'Acute symptoms may include a first seizure.'
  };

  // Cross references remain accessible in the source details without duplicate cards.
  const crosswalk={
    7:[19],8:[41],9:[44],13:[53,54,55],16:[25],17:[47],18:[22],19:[29,30],
    21:[23],22:[35],23:[36],25:[37,38],26:[39,40],30:[27],33:[41,42,44],
    34:[9,10],37:[48,49],43:[22],44:[29,30],45:[45,46,47],46:[45,46,47],
    51:[63],57:[56],61:[57,58],62:[59],63:[60],64:[61],65:[62]
  };
  const relatedIds=new Set([12,26,27,28,50,56,57,58,59,60,61,62,63]);
  function triage(comp,edges,c){
    const main=[],more=[],different=[],related=[],notes=[];
    const low=known(c.nihss)&&c.nihss<6;
    const core=known(c.aspects)&&c.aspects<=5;
    const beyond=known(c.hours)&&c.hours>24;
    const anterior=['ica-t','ica-i','m1'].includes(c.site);
    const order=[];
    // Prefer statements addressing the exact vessel, deficit and imaging stratum.
    // This is reading order, never a combined strength score or a treatment decision.
    if(c.site==='ba'){
      if(c.brainstem==='yes')order.push(49);
      if(known(c.pc)&&c.pc<6)order.push(48);
      order.push(24,25,47,45,46,48,11,15,51);
    }else if(c.site==='va'||c.site==='biva')order.push(11,12);
    else if(c.site==='m2'){
      const dominant=c.m2position==='proximal'&&['dominant','exact50'].includes(c.dominance);
      const nonDom=['nondominant','codominant'].includes(c.dominance);
      if(dominant)order.push(22);
      if(low&&c.disabling==='no')order.push(31,34);
      if(c.m2position==='distal'||nonDom)order.push(31,30,23,34);
      order.push(29,32,22,23,31,30,34,33,52);
    }else if(['m3','m4'].includes(c.site))order.push(35,36,23);
    else if(['a2','a3'].includes(c.site))order.push(37,38,23,52);
    else if(['p1','p2','p3'].includes(c.site))order.push(39,40,23,15,52);
    else if(c.site==='a1')order.push(23);
    else if(anterior){
      if(low)order.push(53,54,55);
      order.push(16,17,18,19,20,21);
      if(core||!known(c.aspects)||c.imaging==='ctp')order.push(41,42,44,43);
      order.push(64,13,14,7,8,9,10,51,65,66,67,68);
    }
    const pos=i=>order.includes(i)?order.indexOf(i):100+i;
    const active=[];
    const models=comp.guide.map(m=>({...m,notes:[]}));
    for(const m of models){
      const i=m.row.row;
      const timeRule=m.checks.find(x=>x.time);
      // Different clocks cannot establish a match or exclusion. Don't headline a
      // different window solely because its endpoint could not be compared.
      const otherWindow=timeRule?.status==='check'&&timeRule.outside;
      const uncertainScope=(c.site==='m2'&&[7,8,13,14,51,53,54,55,63].includes(i))||
        (['p2','p3'].includes(c.site)&&i===15);
      // Lower confidence in relevance is separate from the source's direction.
      const broader={...m,contextual:true,
        broaderAnatomy:uncertainScope};
      if(m.status==='different')different.push(m);
      else if(relatedIds.has(i)){
        if((i===27&&c.tandem!=='yes')||
           (i===26&&c.device!=='stent-retriever')||(i===63&&c.strokeCentre!=='yes')||
           (i===12&&m.status!=='consistent')||otherWindow||uncertainScope)more.push(broader);
        else related.push(m);
      }
      else if(beyond||otherWindow||uncertainScope||(i===49&&c.brainstem!=='yes')||
              (i===48&&!known(c.pc))||(!order.includes(i))||
              ([41,42,44].includes(i)&&known(c.aspects)&&!core)||(i===43&&c.imaging!=='ctp')||
              (i===51&&low&&anterior))more.push(broader);
      else active.push(m);
    }
    // Show the clinically important alternatives together. A different grade is
    // never discarded, even when another guideline makes a stronger statement.
    const compare=(a,b)=>{
      const aID=a.row.row,bID=b.row.row;
      const quality=x=>x.status==='consistent'?0:1;
      const priority=x=>{
        const n=x.row.row;
        if(anterior&&low&&[53,54,55].includes(n))return 0;
        if(c.site==='ba'&&n===49)return 0;
        if(c.site==='ba'&&[24,25,45,46,47,48].includes(n))return 1;
        if(c.site==='m2'&&[22,23,29,30,31,32,33,34].includes(n))return 1;
        if([35,36,37,38,39,40].includes(n))return 1;
        if(!anterior&&n===23)return 2;
        if([13,14,15].includes(n))return 2; // NICE: UK relevance after pathology-specific statements.
        if(anterior&&[16,17,18,19,20,21,41,42,43,44].includes(n))return 1;
        if(n>=65)return 5;
        return 3;
      };
      return priority(a)-priority(b) || (anterior&&!low?quality(a)-quality(b):0) ||
        pos(aID)-pos(bID)||quality(a)-quality(b)||aID-bID;
    };
    active.sort(compare);
    // When few inputs are entered many disease-specific alternatives may remain.
    // Keep the UK recommendation within the first four cards if its scope and
    // time window have not been set aside for qualification.
    const isNice=m=>[13,14,15].includes(m.row.row);
    if(active.findIndex(isNice)>3){
      const rest=active.filter(m=>!isNice(m));
      active.splice(0,active.length,...rest.slice(0,3),...active.filter(isNice),...rest.slice(3));
    }
    for(const m of active){
      // Table restatements remain visible, after the main-text recommendations.
      const repeat={32:29,33:30,34:31}[m.row.row];
      if(repeat&&active.some(x=>x.row.row===repeat))more.push({...m,contextual:false});
      else main.push(m);
    }
    for(const m of edges){
      const id=m.row.row;
      if(descriptions[m.row.id]){
        main.push({...m,notes:[]});
        continue;
      }
      const target=[...main,...related,...more,...different].find(g=>g.row.id.startsWith('guide-')&&crosswalk[id]?.includes(g.row.row));
      if(target)target.notes.push(m);
      else if(comp.guide.length)notes.push(m);
    }
    if(known(c.age)&&c.age<18){
      const ageOrder=c.age<1?[58,60]:c.age>=6?[59,60,58]:[60,58];
      main.sort((a,b)=>ageOrder.indexOf(a.row.row)-ageOrder.indexOf(b.row.row));
    }
    const explicit=related.filter(m=>[27,56,57,58,59,60,61,62,63].includes(m.row.row));
    for(const m of explicit){
      if(c.site!=='ica-e'&&!beyond)main.push(m);
      else more.push({...m,contextual:true});
    }
    const other=related.filter(m=>!explicit.includes(m));
    if(!beyond)main.push(...other.filter(m=>m.row.row===12));
    more.push(...other.filter(m=>beyond||m.row.row!==12).map(m=>({...m,contextual:true})));
    more.sort(compare);
    different.sort(compare);
    return {main,more,different,notes,beyond};
  }

  // Group by guideline document rather than by individual recommendation or
  // organisation. The AHA correction belongs to its 2026 guideline; documents
  // from the same organisation in different years remain independent sources.
  function documentKey(row){
    const key=row.values.Guideline||row.values['Original source'];
    return key==='AHA correction'?'AHA/ASA 2026':key;
  }
  // These statements qualify treatment or address a specific risk, rather
  // than supplying independent grounds to perform thrombectomy.
  const qualificationRows=new Set([12,26,27,28,50,56,57,58,59,60,61,62,63].map(n=>'guide-'+n).concat('edge-58'));
  const tableRestatement={'guide-32':'guide-29','guide-33':'guide-30','guide-34':'guide-31'};
  function documentGroups(triaged,c){
    const docs=new Map();
    for(const m of [...triaged.main,...triaged.more,...triaged.different]){
      const key=documentKey(m.row);
      if(!docs.has(key))docs.set(key,[]);
      docs.get(key).push(m);
    }
    const groups=[];
    for(const [key,members] of docs){
      const applicable=members.filter(m=>m.status!=='different');
      const byId=id=>members.find(m=>m.row.id===id);
      const repeat=m=>{
        const original=byId(tableRestatement[m.row.id]);
        return !!original&&original.status!=='different'&&
          (original.status===m.status||original.status==='consistent')&&
          !(m.status!=='different'&&remaining(m,c).length===0&&remaining(original,c).length>0);
      };
      const procedural=m=>!qualificationRows.has(m.row.id)&&!repeat(m);
      const primary=applicable.filter(procedural);
      const sourcePrimary=members.filter(procedural);
      // The document's direction depends on whether an explicit procedural
      // treatment option is still possible. Missing fields leave its source
      // conditions outstanding; known differences exclude that route only.
      // Do not promote a research, device or risk-factor qualification.
      const positive=primary.filter(m=>supportsProcedure(m.row.id));
      const directlyApplicable=m=>!(m.cautions||[]).length;
      const directPositive=positive.filter(directlyApplicable);
      const limitedPositive=positive.filter(m=>!directlyApplicable(m));
      const negative=primary.filter(m=>directions[m.row.id]==='against');
      // Do not promote a contextual negative with missing scope (e.g. an
      // unreported extensive brainstem lesion) above a relevant statement
      // of uncertainty. A known or directly relevant negative remains red.
      const directNegative=negative.find(m=>directlyApplicable(m)&&(!m.contextual||m.status==='consistent'));
      const uncertainty=primary.find(m=>directions[m.row.id]==='uncertain');
      const lead=directPositive[0]||uncertainty||limitedPositive[0]||directNegative||negative[0]||sourcePrimary[0]||applicable[0]||members[0];
      const tone=directPositive.length?'support':directNegative===lead&&!limitedPositive.length?'against':'uncertain';
      const others=[];
      for(const m of members){
        if(m===lead)continue;
        const id=m.row.id;
        const label=qualificationRows.has(id)?
          (id==='guide-26'?'Device-specific qualification':id==='guide-28'||id==='guide-50'?'Imaging qualification':'Qualification'):
          directions[id]==='against'?
            (descriptions[id].action.startsWith('Routine thrombectomy')?'Routine use':'Recommendation against treatment'):
          tableRestatement[id]?'Summary table qualification':
          supportsProcedure(id)?'Alternative treatment criteria':'Additional guidance';
        others.push({match:m,label,collapsed:m.status==='different'||repeat(m)||!!(m.cautions||[]).length&&lead!==m});
      }
      // Keep the possible treatment pathways together and the countervailing
      // or qualifying guidance subordinate. No recommendation is discarded.
      const branchRank=item=>qualificationRows.has(item.match.row.id)?3:
        supportsProcedure(item.match.row.id)?0:directions[item.match.row.id]==='against'?2:1;
      others.sort((a,b)=>Number(a.collapsed)-Number(b.collapsed)||branchRank(a)-branchRank(b));
      groups.push({key,lead,others,tone,qualificationOnly:!sourcePrimary.length,different:lead.status==='different'});
    }
    const rank=tone=>tone==='support'?0:tone==='against'?2:1;
    return groups.sort((a,b)=>Number(a.different)-Number(b.different)||
      rank(a.tone)-rank(b.tone));
  }

  // Expand shorthand in display fields only. Source text, names and URLs are immutable.
  const terms={
    LKW:'last known well',LSW:'last seen well',LVO:'large vessel occlusion',LVOs:'large vessel occlusions',
    ELVO:'emergency large vessel occlusion',MeVO:'medium vessel occlusion',MVO:'multiple vessel occlusion',
    DMVO:'distal or medium vessel occlusion',MDVO:'medium or distal vessel occlusion',
    BMT:'best medical treatment',EVT:'endovascular thrombectomy',IVT:'intravenous thrombolysis',
    MT:'mechanical thrombectomy',ICAD:'intracranial atherosclerotic disease',
    PMI:'Pons-Midbrain Index',BAO:'basilar artery occlusion',BA:'basilar artery',VA:'vertebral artery',
    NCCT:'non-contrast CT',CTP:'CT perfusion',DWI:'diffusion-weighted MRI',PWI:'perfusion-weighted imaging',
    FLAIR:'fluid-attenuated inversion recovery',DSA:'digital subtraction angiography',CTA:'CT angiography',MRA:'MR angiography',
    CEA:'carotid endarterectomy',INR:'interventional neuroradiologist',RCT:'randomised controlled trial',
    sICH:'symptomatic intracranial haemorrhage',ITT:'intention-to-treat',mITT:'modified intention-to-treat',
    CI:'confidence interval',CrI:'credible interval',Pr:'posterior probability',RR:'risk ratio',HR:'hazard ratio',
    GenOR:'generalised odds ratio',aGenOR:'adjusted generalised odds ratio',aOR:'adjusted odds ratio',
    'ICA-T':'internal carotid terminus','ICA-I':'intracranial internal carotid with patent terminus','ICA-E':'extracranial internal carotid',
    exact50:'exactly 50%',lkw:'last known well',ncct:'non-contrast CT',ctp:'CT perfusion',mri:'MRI',mrp:'MRI with perfusion',
    'UW-mRS':'utility-weighted modified Rankin Scale','lkw-no-vertigo':'last symptom-free except isolated vertigo',
    'sleep-midpoint':'midpoint of sleep','stent-retriever':'stent retriever',pc:'posterior circulation ASPECTS'
  };
  function plain(value){
    return String(value)
      .replace(/UK U4/g,'UK posterior circulation evidence discussion').replace(/UK evidence text U4/g,'UK evidence discussion')
      .replace(/\b(?:MILD-MT|LATE-MT|ORIENTAL-MeVO|ESCAPE-MeVO|SAIL-MeVO|pc-ASPECTS)\b|\b(?:lkw-no-vertigo|UW-mRS|sleep-midpoint|stent-retriever|ICA-[TIE])\b|\b\w+\b/g,x=>Object.hasOwn(terms,x)?terms[x]:x)
      .replace(/\bAdj\. /g,'Adjusted ').replace(/\bOR(?= for better)/g,'odds ratio')
      .replace(/\b(\d+) d\b/g,'$1 days').replace(/\b(\d+) mo\b/g,'$1 months')
      .replace(/Δ \(pp\)/g,'difference (percentage points)')
      .replace(/Δ/g,'difference').replace(/\b(?:see |and )?(?:U4|Z17|Z19)\b/g,'').replace(/\s*[•·]\s*$/,'').trim();
  }
  const measure=value=>plain(value).replace(/\bOR\b/g,'odds ratio');

  // Direction is specific to the recommendation, not implied by its grade.
  // A Class 2b statement may describe uncertainty rather than support treatment.
  const directions={};
  function direction(tone,ids){
    for(const id of ids)directions[typeof id==='number'?'guide-'+id:id]=tone;
  }
  // Green denotes a recommendation that permits treatment under stated
  // criteria. It does NOT imply a strong recommendation or proven benefit.
  direction('support',[7,8,9,10,11,13,14,15,16,17,18,19,20,21,22,24,29,30,32,33,36,38,40,41,42,43,45,46,51,52,54,64,65,66,68,'edge-59','edge-60']);
  direction('against',[23,26,31,34,35,37,39,47,49]);
  // Uncertainty, trial enrolment and qualifications are not positive
  // procedural recommendations, including risk modifiers with Class 2a/2b.
  direction('uncertain',[12,25,27,28,44,48,50,53,55,56,57,58,59,60,61,62,63,67,'edge-29','edge-58']);

  const supportsProcedure=id=>!qualificationRows.has(id)&&directions[id]==='support';

  // Derive the remaining conditions from the very same comparison tree as the
  // detailed checks. Drop rejected alternatives and whole satisfied branches.
  const conditionTerms={
    mass:'no significant mass effect',severe:'severe deficit',favourable:'favourable imaging',
    salvage:'salvageable tissue',limited:'limited established infarction',largeTerritory:'large territory at risk',
    function:'independent baseline function',isolated:'isolated culprit occlusion',
    clinicalStatus:'clinical status and infarct extent reviewed',pmiFavourable:'favourable Pons-Midbrain Index',
    canadaTissue:'Canadian tissue criteria met',accessibility:'accessible target',strokeCentre:'direct admission to a thrombectomy centre',
    tandem:'tandem occlusion',brainstem:'very extensive bilateral or brainstem injury',device:'stent retriever planned',
    flair:'no corresponding hyperintensity on fluid-attenuated inversion recovery MRI',
    collaterals:'collaterals present on CT angiography',aphasiaVision:'aphasia and/or hemianopia',
    mismatchDistal:'DISTAL protocol-specific late mismatch criteria met',
    ivtDistals:'ineligible for intravenous thrombolysis under the DISTALS protocol'
  };
  const rangeTerms={
    age:'age',mrs:'prestroke mRS',aspects:'ASPECTS',nihss:'NIHSS',pc:'posterior circulation ASPECTS',
    mismatch:'perfusion mismatch volume',core:'infarct core volume',ratio:'mismatch ratio',ctAspects:'CT ASPECTS',platelets:'platelet count',
    pmi:'Pons-Midbrain Index',territory:'affected target territory',diameter:'target vessel diameter',
    tmax4:'Tmax >4 s lesion volume'
  };
  const rangeUnits={core:' mL',mismatch:' mL',territory:'%',diameter:' mm',tmax4:' mL',platelets:' ×10⁹/L'};
  const timeStarts={onset:'symptom onset',lkw:'last known well',estimated:'estimated occlusion onset',
    'lkw-no-vertigo':'last symptom-free except isolated vertigo','sleep-midpoint':'midpoint of sleep'};
  const timeEnds={presentation:'presentation',assessment:'assessment',treatment:'treatment start',
    randomisation:'randomisation',puncture:'arterial puncture',completion:'treatment completion'};
  // Surface concrete requirements that need clinical/protocol review, not the
  // generic indexed full-source notices. Do not make caveats into exclusions.
  const manualTerms={
    'Confirm proximal anterior LVO definition':'confirm proximal anterior large vessel occlusion definition',
    'Confirm proximal anterior occlusion definition':'confirm proximal anterior occlusion definition',
    'Confirm the proximal posterior occlusion definition':'confirm proximal posterior occlusion definition',
    'Check SELECT2 and ANGEL-ASPECT selection criteria':'confirm source-specific CT perfusion selection criteria (SELECT2 and ANGEL-ASPECT)',
    'Unable to enrol in a trial':'unable to enrol in a randomised trial',
    'Consult stroke physician and neurointerventionalist':'consultation between a stroke physician and neurointerventionalist',
    'Confirm acute neurological symptoms and paediatric large vessel occlusion':'acute neurological symptoms and paediatric large vessel occlusion confirmed',
    'Experienced neurointerventionalist':'experienced neurointerventionalist',
    'Neurointerventionalist with paediatric experience':'neurointerventionalist with paediatric experience',
    'Perfusion-confirmed substantial at-risk tissue':'perfusion-confirmed substantial tissue at risk',
    'ASPECTS ≥6 if CTP; protocol alternatives':'if using CT perfusion, review ASPECTS ≥6 and protocol alternatives',
    'EVT start ≤60 minutes after randomisation':'thrombectomy start ≤60 minutes after randomisation',
    'Expected completion within 12 hours':'expected treatment completion within 12 hours',
    'V4 absent BA flow and CT/MRI exclusions':'confirm vessel-specific criteria (V4 occlusion with absent basilar flow, if applicable) and CT/MRI exclusions',
    'Concordance and daily care exclusions':'concordant deficit and no protocol-defined daily care exclusion',
    'ORIENTAL target mismatch criteria':'ORIENTAL-MeVO protocol target mismatch criteria met',
    'NIHSS at randomisation and prestroke disability exclusion':'confirm NIHSS at randomisation and absence of the protocol-defined prestroke disability exclusion',
    'Core ≤50% of Tmax >4 s lesion':'core volume ≤50% of the Tmax >4 s lesion'
  };
  function setCondition(r,c){
    const first=r.values[0];
    switch(r.field){
      case 'confirmed':return 'current target occlusion confirmed';
      case 'disabling':return first==='yes'?'disabling deficit':'non-disabling deficit';
      case 'ivt':return first==='ineligible'?'ineligible for intravenous thrombolysis':'eligible for or given intravenous thrombolysis';
      case 'response':return first==='poor'?'poor response to intravenous thrombolysis':'deterioration despite intravenous thrombolysis';
      case 'brainstem':return first==='no'?'no very extensive bilateral or brainstem ischaemic injury':'very extensive bilateral or brainstem injury';
      case 'imaging':{
        if(r.values.length===4)return 'non-contrast CT or diffusion-weighted MRI';
        if(r.values.length===3)return 'CT perfusion or diffusion-weighted MRI';
        if(r.values.includes('ncct'))return 'non-contrast CT';
        if(r.values.length===1&&first==='ctp')return 'CT perfusion';
        if(r.values.includes('ctp'))return 'CT or MR perfusion';
        if(r.values.includes('mri'))return 'diffusion-weighted MRI';
        break;
      }
      case 'm2position':return first+' M2';
      case 'dominance':
        if(c.dominance==='exact50')return 'the source’s definition of '+(first==='dominant'?'dominance':'non-dominance'+(r.values.length>1?' or codominance':''))+' is met at 50%';
        if(first==='dominant')return 'M2 supplies '+(r.values.includes('exact50')?'≥50%':'>50%')+' of the middle cerebral artery territory';
        return r.values.length>1?'non-dominant or codominant M2':'non-dominant M2';
    }
    return conditionTerms[r.field];
  }
  function interval(r){
    const {min,max,minOpen,maxOpen}=r;
    if(min===max)return String(min);
    if(max==null)return (minOpen?'>':'≥')+min;
    if(min===0&&!minOpen)return (maxOpen?'<':'≤')+max;
    if(!minOpen&&!maxOpen)return min+'–'+max;
    return (minOpen?'>':'≥')+min+' and '+(maxOpen?'<':'≤')+max;
  }
  function condition(item,c,id,state='check'){
    if(item.status!==state||item.notApplicable)return '';
    const r=item.rule;
    // The synthetic adult/current-target browse notices are not source criteria.
    if(!r)return item.route?item.label:item.label==='Age of at least 28 days'?'age ≥28 days':'';
    if(r.type==='manual'){
      if(state!=='check')return '';
      if(r.label==='ASPECTS ≥6 if CTP; protocol alternatives'&&
        ((known(c.imaging)&&c.imaging!=='ctp')||(c.imaging==='ctp'&&known(c.aspects)&&c.aspects>=6)))return '';
      return manualTerms[r.label]||'';
    }
    if(item.children){
      const parts=item.children.map(x=>{
        const detail=condition(x,c,id,state);
        return detail&&x.route?x.route+': '+detail:detail;
      }).filter(Boolean);
      return parts.length<2?(parts[0]||''):'('+parts.join(r.type==='any'||r.type==='trialRoutes'?' OR ':' AND ')+')';
    }
    if(['fraction','baselineCare','tandemStent','tandemCervical','lateMTDisability','dutchStandardCare','unknownOnset','mrInadequate'].includes(r.type))return plain(item.label);
    if(r.type==='withoutFlag')return state==='different'?plain(item.label):'';
    if(item.route)return plain(item.label);
    if(item.time){
      const start=r.starts.map(x=>timeStarts[x]).join(' or ');
      const end=r.ends.map(x=>timeEnds[x]).join(' or ');
      return (end?end+' ':'')+interval(r)+' hours from '+start+(end?'':' (source time endpoint not indexed)');
    }
    if(r.type==='range'){
      if(['guide-31','guide-34'].includes(id)&&r.field==='nihss')return 'low stroke severity';
      return r.display||(rangeTerms[r.field]||r.field)+' '+interval(r)+(rangeUnits[r.field]||'');
    }
    if(r.type!=='set')return '';
    // SVIN stresses tissue salvageability without making it a prerequisite.
    if(id==='guide-29'&&r.field==='salvage'&&state==='check')return '';
    if(id==='guide-11'&&r.field==='favourable')return 'favourable posterior circulation ASPECTS';
    const term=setCondition(r,c);
    return item.inferred&&state==='consistent'?term+' (inferred from NIHSS ≥10)':item.functionalInference&&state==='consistent'?term+' (inferred from prestroke mRS)':term;
  }
  function remaining(m,c){
    if(m.status==='different')return [];
    return [...new Set(m.checks.map(x=>condition(x,c,m.row.id)).filter(Boolean))];
  }
  function differences(m,c){
    return [...new Set(m.checks.filter(x=>x.status==='different')
      .map(x=>condition(x,c,m.row.id,'different')||plain(x.label)))];
  }
  // Show only genuinely matched, structured criteria in the optional detail
  // view. Unknown conditions and conflicts already appear in the statement.
  function matched(m,c){
    return [...new Set(m.checks.filter(x=>x.status==='consistent'&&x.rule&&!x.notApplicable&&!x.manual)
      .map(x=>condition(x,c,m.row.id,'consistent')||plain(x.label)).filter(Boolean))];
  }
  // Multiple trial strata are alternative routes into the same overall study,
  // not cumulative requirements. Factor out their common remaining conditions.
  function trialConditions(matches,c){
    const routes=matches.filter(m=>m.status!=='different').map(m=>({
      label:plain(m.row.values.Group),pending:remaining(m,c)
    }));
    if(!routes.length)return {common:[],alternatives:[]};
    if(routes.length===1)return {common:routes[0].pending,alternatives:[]};
    const common=routes[0].pending.filter(x=>routes.every(r=>r.pending.includes(x)));
    const alternatives=routes.map(r=>({label:r.label,pending:r.pending.filter(x=>!common.includes(x))}));
    // A route with no further unique checks suffices for the indexed comparison.
    if(alternatives.some(r=>!r.pending.length))return {common,alternatives:[]};
    return {common,alternatives};
  }
  // Use shorter leads when the unresolved criteria immediately follow.
  // The full population remains available via the linked source record.
  const conditionalActions={
    8:'Consider thrombectomy',9:'Consider thrombectomy regardless of core volume',
    10:'Consider thrombectomy',11:'Consider thrombectomy',13:'Offer thrombectomy as soon as possible',
    14:'Offer thrombectomy as soon as possible',15:'Consider thrombectomy as soon as possible',
    18:'Thrombectomy is recommended for selected patients',19:'Thrombectomy is reasonable for selected patients',
    20:'Thrombectomy is reasonable',21:'Thrombectomy may be reasonable',
    22:'Thrombectomy is reasonable despite uncertain benefit',
    24:'Thrombectomy is recommended',29:'Thrombectomy is reasonable',30:'Thrombectomy may be considered',
    41:'Thrombectomy is recommended',42:'Thrombectomy is recommended',
    51:'Offer thrombectomy'
  };
  // Retain the source population when a shortened lead omits a qualifier.
  const population={
    8:'When intravenous thrombolysis is contraindicated. ',
    9:'6–12 hours since last known well. ',
    10:'12–24 hours since last known well with perfusion mismatch >15 mL. ',
    11:'Within 12 hours of onset. ',13:'Within 6 hours of onset. ',
    18:'ASPECTS 3–5. ',19:'ASPECTS 0–2. ',24:'Within 24 hours of symptom onset. ',
    29:'Disabling proximal or dominant M2 occlusion. ',
    30:'Distal, codominant or non-dominant M2 occlusion. ',
    41:'ASPECTS 0–5 on non-contrast CT or MRI. ',
    42:'ASPECTS 3–5 on non-contrast CT or MRI. '
  };
  // Publication years and conclusions refer to the randomised comparison.
  // Preserve co-primary outcomes, endpoint changes and separate safety findings.
  const trials={};
  function trial(name,year,result,note='',safety=''){
    trials[name]={year,result,note,safety};
  }
  const favours='Favours thrombectomy',neutral='No demonstrated functional benefit';
  trial('MILD-MT',2026,favours,'Mild stroke with substantial tissue at risk on perfusion imaging.','Serious procedure-related complications in 19 of 144 assigned to thrombectomy.');
  trial('DAWN',2018,favours,'Both co-primary outcomes favoured thrombectomy.');
  trial('DEFUSE 3',2018,favours);
  trial('MR CLEAN-LATE',2023,favours);
  trial('RESCUE-Japan LIMIT',2022,favours);
  trial('SELECT2',2023,favours);
  trial('ANGEL-ASPECT',2023,favours);
  trial('TENSION',2023,favours);
  trial('LASTE',2024,favours);
  trial('TESLA',2024,'Inconclusive','The prespecified Bayesian threshold for superiority was not reached.');
  trial('BEST',2020,'Inconclusive','No clear benefit by intention to treat. Early termination and crossover limited interpretation.');
  trial('BASICS',2021,neutral);
  trial('ATTENTION',2022,favours);
  trial('BAOCHE',2022,favours,'Benefit on the revised primary outcome. The original outcome showed no clear difference.');
  trial('ESCAPE-MeVO',2025,neutral);
  trial('DISTAL',2025,neutral);
  trial('DISCOUNT',2026,neutral,'Stopped early for futility and safety concerns.');
  trial('ORIENTAL-MeVO',2026,favours,'Prespecified alternative endpoint in moderate to severe stroke.');
  trial('LATE-MT',2026,favours,'Selected patients at 24–72 hours with salvageable tissue.');
  trial('DISTALS',2026,'Improved reperfusion','Conference abstract. Functional benefit remains uncertain. Disability at 90 days was a secondary outcome.');

  function subgroup(trial,c){
    if(!Number.isFinite(c.aspects)||c.aspects>2)return null;
    if(trial==='LASTE')return {
      result:'Favours thrombectomy in ASPECTS 0–2 (post hoc)',tone:'support',
      source:'https://doi.org/10.1161/STROKEAHA.125.054161',label:'LASTE ASPECTS 0–2 ancillary analysis (2026)',
      findings:['181 patients; median infarct core 156 mL (interquartile range 121–204 mL).',
        '90-day disability shift: generalised odds ratio 1.81 (95% CI 1.32–2.47).',
        'mRS 0–3: 31.4% vs 8.5%; mortality: 38.4% vs 59.6%.',
        'Symptomatic intracranial haemorrhage: 12.9% vs 4.5% (risk ratio 2.85, 95% CI 0.94–8.60).']
    };
    if(trial==='ANGEL-ASPECT')return {
      result:'Functional benefit uncertain in ASPECTS 0–2',tone:'uncertain',
      source:'https://jamanetwork.com/journals/jamaneurology/fullarticle/2812353',label:'ANGEL-ASPECT secondary analysis (2023)',
      findings:['62 patients; median infarct core 82 mL (interquartile range 76–94 mL).',
        '90-day disability shift: generalised odds ratio 1.59 (95% CI 0.89–2.86; P=0.09).',
        'mRS 0–2: 21.9% vs 3.3% (risk ratio 6.56, 95% CI 0.86–50.23).',
        'The interaction between imaging subgroups was not significant (P=0.95).']
    };
    return null;
  }
  function trialEstimate(row){
    const v=row.values,ci=v['95% CI or CrI'];
    const prefix={21:'Revised primary outcome · ',22:'Original outcome · '}[row.row]||'';
    const endpoint=plain(v.Outcome).replace(' • ',' at ');
    const values=v['EVT / control'];
    const arms=values.includes('%')?' · '+values.replace(' / ',' vs '):'';
    if(v.Estimate==='·')return endpoint+arms+' · P'+v['P or Pr'];
    const credible=ci.endsWith(' CrI');
    const units=row.row===9?' percentage points':'';
    const effect=measure(v.Measure).replace(' (percentage points)','')+' '+v.Estimate+units;
    const bounds=ci==='·'?'':' (95% '+(credible?'credible':'confidence')+' interval '+ci.replace(' CrI','')+')';
    return prefix+endpoint+arms+' · '+effect+bounds+(row.row===9?' in the abstract':'');
  }
  function trialSafety(row){
    const v=row.values,info=trials[v['Trial paper']];
    const percentages=value=>value.split(' / ').map(x=>x+'%').join(' vs ');
    const findings=[];
    if(info.safety)findings.push(info.safety);
    if([23,27].includes(row.row))findings.push('90-day mortality '+percentages(v.Mortality));
    // The source uses counts for MILD-MT, as-treated rates for DISCOUNT and
    // intention-to-treat rates for DISTALS. BEST has no indexed bleeding rate.
    if(v.sICH!=='·'){
      const bleeding=row.row===7?'3 cases in each arm':percentages(v.sICH.replace(/ as treated| • ITT/,''));
      findings.push('Symptomatic intracranial haemorrhage '+bleeding+(row.row===25?' (as treated)':''));
    }
    return findings.join(' · ').replace('. · ','. ');
  }
  return {descriptions,quotedRows,trialQuotes,compactNotes,triage,documentKey,documentGroups,plain,measure,known,directions,supportsProcedure,conditionalActions,population,remaining,differences,matched,trialConditions,trials,subgroup,trialEstimate,trialSafety,favours,neutral};
});
