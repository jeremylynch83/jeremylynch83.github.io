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
  const european='Basilar occlusion, NIHSS ≥10 and posterior circulation ASPECTS 7–10. ';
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
  add('edge-29','No specific thrombectomy recommendation is indexed for isolated cervical carotid occlusion','The linked Class 3 recommendation concerns emergency carotid endarterectomy within 48 hours for high-grade stenosis or occlusion without an intracranial occlusion. It reports no functional benefit from that operation.');
  add('edge-58','Assess children individually for thrombectomy','The expert panel advises against withholding thrombectomy solely on grounds of paediatric age, including in neonates and infants.');
  add('edge-59','Thrombectomy can be effective in children aged 6 years or older','Acute neurological symptoms with large vessel occlusion. Within 6 hours of onset, treatment by an experienced team is specified. At 6–24 hours, potentially salvageable brain tissue is required.');
  add('edge-60','Thrombectomy may be reasonable from 28 days to 6 years of age','Acute symptoms, including a first seizure, with large vessel occlusion within 24 hours of onset, potentially salvageable tissue and an operator experienced in paediatric intervention.');

  // A phrase about research, an outcome, or a trial method is never a recommendation.
  const quotedRows=new Set([34,37,47,51,57,60,63]);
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
      if(core||c.imaging==='ctp')order.push(41,42,44,43);
      order.push(13,14,7,8,9,10,51);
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
      if(m.status==='different')different.push(m);
      else if(relatedIds.has(i)){
        if((i===27&&c.tandem!=='yes')||
           (i===26&&c.device!=='stent-retriever')||(i===63&&c.strokeCentre!=='yes')||
           (i===12&&m.status!=='consistent')||otherWindow||uncertainScope)more.push(m);
        else related.push(m);
      }
      else if(beyond||otherWindow||uncertainScope||(i===49&&c.brainstem!=='yes')||
              (i===48&&!known(c.pc))||(!order.includes(i))||
              ([41,42,44].includes(i)&&!core)||(i===43&&c.imaging!=='ctp')||
              (i===51&&low&&anterior))more.push(m);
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
        if(anterior&&[16,17,18,19,20,21,41,42,43,44].includes(n))return 1;
        return 3;
      };
      return priority(a)-priority(b) || (anterior&&!low?quality(a)-quality(b):0) ||
        pos(aID)-pos(bID)||quality(a)-quality(b)||aID-bID;
    };
    active.sort(compare);
    const frontLimit=3;
    for(const m of active){
      const group=m.row.values.Guideline;
      // Keep repeated versions of the same M2 advice available in the details.
      const repeat={32:29,33:30,34:31}[m.row.row];
      if(main.length>=frontLimit||(repeat&&main.some(x=>x.row.row===repeat))||
        (main.filter(x=>x.row.values.Guideline===group).length>=2&&!low))more.push(m);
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
    more.sort(compare);
    const explicit=related.filter(m=>[27,56,57,58,59,60,61,62,63].includes(m.row.row));
    for(const m of explicit){
      if(c.site!=='ica-e'&&!beyond)main.push(m);
      else more.push(m);
    }
    const other=related.filter(m=>!explicit.includes(m));
    if(!beyond)main.push(...other.filter(m=>m.row.row===12));
    more.push(...other.filter(m=>beyond||m.row.row!==12));
    return {main,more,different,notes,beyond};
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
  return {descriptions,quotedRows,triage,plain,measure,known};
});
