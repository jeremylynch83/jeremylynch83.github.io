/* Source-index comparison only. These mappings describe indexed fields in
 * NeuroTool_MT_Evidence.xlsx v2; they are NOT clinical eligibility rules.
 * Never derive a treatment decision or individual benefit from a match.
 * Every rule uses the stable workbook row ID. Unknown != false or zero. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MTEvidence = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const evidenceSHA = 'a4667831f0d88d19a7741f956adb22eb9bde845d156bf4123f31acc2f9ab140c';
  const ICA = ['ica-t','ica-i'], LVO = [...ICA,'m1'];
  const MEVO = ['m2','m3','m4','a1','a2','a3','p1','p2','p3'];
  const POST = ['ba','va','biva'], PCA = ['p1','p2','p3'];
  const ALL = [...LVO,'ica-e',...MEVO,...POST];
  const ANTERIOR = [...LVO,'m2'], AHA_DISTAL = ['m2','m3','m4','a1','a2','a3',...PCA];
  const labels = {
    age:'Age',nihss:'NIHSS',mrs:'Prestroke mRS',aspects:'ASPECTS',pc:'pc-ASPECTS',pmi:'Pons-Midbrain Index',
    mass:'Significant mass effect',disabling:'Disabling deficit',severe:'Severe deficit',favourable:'Favourable imaging',
    salvage:'Potentially salvageable tissue',limited:'Limited established core',core:'Core volume (mL)',
    mismatch:'Mismatch volume (mL)',ratio:'Mismatch ratio',m2position:'M2 position',dominance:'M2 arterial dominance',
    ivt:'IVT eligibility/status',response:'Clinical response to IVT',largeTerritory:'Large threatened territory',
    imaging:'Tissue imaging',flair:'No corresponding FLAIR hyperintensity',collaterals:'CTA collaterals present',
    brainstem:'Very extensive bilateral/brainstem injury',territory:'Affected territory (%)',
    diameter:'Vessel diameter (mm)',tmax4:'Tmax >4 s lesion (mL)',aphasiaVision:'Aphasia and/or hemianopia',
    confirmed:'Current occlusion status',anatomy:'Occlusion anatomy',function:'Independent baseline function',
    accessibility:'Accessible target',strokeCentre:'Direct admission to MT centre',
    isolated:'Isolated culprit',clinicalStatus:'Clinical status and extent reviewed',
    pmiFavourable:'Favourable PMI',priorCare:'Daily care / nursing home exclusion',
    mismatchDistal:'DISTAL-specific late mismatch',ivtDistals:'DISTALS-specific IVT eligibility',
    device:'Stent retriever',postIvtNihss:'Post-IVT NIHSS',tandem:'Tandem lesion',platelets:'Platelet count',
    canadaTissue:'Canadian tissue criteria'
  };
  const has = (v) => v !== null && v !== undefined && v !== '' && v !== 'unknown';
  // Editorial convenience, not a guideline-derived NIHSS definition.
  // A high score may provisionally suggest disability, never severe disability.
  // An explicit clinical assessment (including an unknown override) takes priority.
  function deficitAssessment(nihss,deficit) {
    const assessed={
      'non-disabling':{disabling:'no',severe:'no'},
      'disabling':{disabling:'yes',severe:null},
      'disabling-not-severe':{disabling:'yes',severe:'no'},
      'severe':{disabling:'yes',severe:'yes'},
      'unknown':{disabling:null,severe:null}
    };
    if(Object.hasOwn(assessed,deficit))return {...assessed[deficit],disablingInferred:false};
    const valid=Number.isInteger(nihss)&&nihss>=0&&nihss<=42;
    const inferred=!has(deficit)&&valid&&nihss>=10;
    return {disabling:inferred?'yes':null,severe:null,disablingInferred:inferred};
  }
  function deficitDefaultLabel(nihss) {
    if(deficitAssessment(nihss,null).disablingInferred)return 'Disabling (inferred from NIHSS ≥10)';
    return Number.isInteger(nihss)&&nihss>=6&&nihss<10?'Not assessed (likely disabling)':'Not assessed';
  }
  const n = (field,min,max,opts={}) => ({field,type:'range',min,max,...opts});
  const is = (field,...values) => ({field,type:'set',values});
  const manual = label => ({type:'manual',label});
  const forSite = (site,child) => ({type:'forSite',site,child});
  const any = (...children) => ({type:'any',children});
  const all = (...children) => ({type:'all',children});
  const time = (min,max,starts,ends,opts={}) => ({type:'time',min,max,starts,ends,...opts});
  const on = ['onset'], lkw = ['lkw','onset'], est = ['estimated'], onsetOrEstimate = ['onset','estimated'];
  const pres=['presentation'], punct=['puncture'], random=['randomisation'], treat=['treatment'], current=['assessment'], unspecified=[];
  const adult=n('age',18,null), low=n('nihss',0,5), nh6=n('nihss',6,null), mr01=n('mrs',0,1),
        a6=n('aspects',6,10), dis=is('disabling','yes'), severe=is('severe','yes'),
        fav=is('favourable','yes'), limitedCore=is('limited','yes'), salvage=is('salvage','yes'), noMass=is('mass','no'),
        pre6=time(0,6,on,pres), late=time(6,24,lkw,pres), ba24=time(0,24,on,treat),
        small= n('aspects',0,2), big=n('aspects',3,5), pc6=n('pc',6,10), pc7=n('pc',7,10),
        ncct=is('imaging','ncct','ctp'), tissue=is('imaging','ncct','ctp','mri','mrp'),
        perf=is('imaging','ctp','mrp'), coreImaging=is('imaging','ctp','mri','mrp'),
        primary = is('isolated','yes'),
        proximal=is('m2position','proximal'), distal=is('m2position','distal'),
        nonCo=is('dominance','nondominant','codominant'),
        domAHA=is('dominance','dominant','exact50'), domSVIN=is('dominance','dominant'),
        checkFull=manual('Full recommendation, footnotes and exclusions not assessed'),
        trialFull=manual('Full protocol, exclusions, workflow and amendment criteria not assessed');
  const maps={guide:{},trial:{},edge:{},extra:{},ongoing:{}};
  function rule(kind,row,sites,checks=[],trigger=null) {
    if (maps[kind][row]) throw Error('Duplicate mapping '+kind+row);
    maps[kind][row]={sites,checks,trigger};
  }
  const g=(row,sites,checks=[],trigger=null)=>rule('guide',row,sites,[...checks,checkFull],trigger);
  const t=(row,sites,checks=[])=>rule('trial',row,sites,[...checks,trialFull]);
  const e=(row,sites,checks=[],trigger=null)=>rule('edge',row,sites,checks,trigger);
  const z=(row,sites,checks=[],trigger=null)=>rule('extra',row,sites,checks,trigger);
  const o=(row,sites,checks=[])=>rule('ongoing',row,sites,[...checks,manual('Current recruitment and full protocol not verified by this comparison')]);
  // Guidelines, row-by-row. A broader anatomy match is shown for context;
  // qualifiers and differences are retained on the original rows.
  g(7,ANTERIOR,[adult,time(0,6,on,treat),nh6,dis,n('mrs',0,2),is('ivt','eligible','given'),forSite('m2',manual('Confirm proximal anterior LVO definition'))]);
  g(8,ANTERIOR,[adult,time(0,6,on,treat),nh6,dis,n('mrs',0,2),is('ivt','ineligible'),forSite('m2',manual('Confirm proximal anterior LVO definition'))]);
  g(9,LVO,[adult,time(6,12,lkw,current),nh6,dis,mr01,n('aspects',3,10)]);
  g(10,LVO,[adult,time(12,24,lkw,current),nh6,dis,mr01,n('aspects',3,10),perf,n('mismatch',15,null,{minOpen:true})]);
  g(11,POST,[adult,time(0,12,on,current),n('nihss',10,null),fav,is('pmiFavourable','yes')]);
  g(12,POST,[any(time(12,24,on,current),n('age',80,null,{minOpen:true}))]);
  g(13,ANTERIOR,[time(0,6,on,treat),nh6,n('mrs',0,2),is('clinicalStatus','yes'),forSite('m2',manual('Confirm proximal anterior occlusion definition'))]);
  g(14,ANTERIOR,[time(6,24,lkw,treat),nh6,n('mrs',0,2),salvage,limitedCore,is('clinicalStatus','yes'),forSite('m2',manual('Confirm proximal anterior occlusion definition'))]);
  g(15,['ba',...PCA],[time(0,24,lkw,treat),nh6,n('mrs',0,2),salvage,limitedCore,is('clinicalStatus','yes'),manual('Confirm the proximal posterior occlusion definition')]);
  g(16,LVO,[adult,pre6,nh6,mr01,n('aspects',3,10)]);
  g(17,LVO,[adult,time(6,24,on,pres),nh6,mr01,a6]);
  g(18,LVO,[n('age',18,80,{maxOpen:true}),time(6,24,on,pres),nh6,mr01,big,noMass]);
  g(19,LVO,[n('age',18,80,{maxOpen:true}),pre6,nh6,mr01,small,noMass]);
  g(20,LVO,[adult,pre6,nh6,n('mrs',2,2),a6]);
  g(21,LVO,[adult,pre6,nh6,n('mrs',3,4),a6]);
  g(22,['m2'],[adult,pre6,nh6,mr01,a6,proximal,domAHA]);
  g(23,AHA_DISTAL,[adult,pre6,forSite('m2',any(distal,all(proximal,nonCo)))]);
  g(24,['ba'],[adult,ba24,n('nihss',10,null),mr01,pc6]);
  g(25,['ba'],[adult,time(0,24,on,treat),n('nihss',6,9),mr01,pc6]);
  g(26,['m2','m3','a1','a2','a3',...PCA],[adult,is('device','stent-retriever'),forSite('m2',nonCo)]);
  g(27,ANTERIOR,[is('tandem','yes')]);
  g(28,LVO,[late]);
  g(29,['m2'],[any(proximal,domSVIN),dis,salvage]);
  g(30,['m2'],[any(distal,nonCo),nh6,dis]);
  g(31,['m2'],[any(distal,is('dominance','nondominant')),low,is('disabling','no')]);
  g(32,['m2'],[any(proximal,domSVIN),dis,fav]);
  g(33,['m2'],[any(distal,nonCo),nh6]);
  g(34,['m2'],[any(is('dominance','nondominant'),low)]);
  g(35,['m3','m4']);
  g(36,['m3','m4'],[severe,fav,is('response','poor')]);
  g(37,['a2','a3'],[primary]);
  g(38,['a2','a3'],[dis,is('largeTerritory','yes'),fav,is('function','yes')]);
  g(39,PCA,[primary]);
  g(40,PCA,[any(all(severe,dis),is('ivt','ineligible'))]);
  g(41,LVO,[n('age',18,80),pre6,mr01,n('aspects',0,5),tissue]);
  g(42,LVO,[n('age',18,80),time(6,24,on,pres),mr01,big,tissue]);
  g(43,LVO,[n('age',18,80),time(6,24,on,pres),mr01,is('imaging','ctp'),manual('Check SELECT2 and ANGEL-ASPECT selection criteria')]);
  g(44,LVO,[n('age',18,80),time(6,24,on,pres),mr01,small,tissue]);
  for (const [row,window] of [[45,time(0,6,lkw,pres)],[46,late]]) g(row,['ba'],[adult,window,n('nihss',10,null),pc7,is('brainstem','no'),manual('IVT and ICAD caveats')]);
  g(47,['ba'],[adult,time(0,24,lkw,pres),n('nihss',0,9),pc7]);
  g(48,['ba'],[adult,n('pc',0,6)]);
  g(49,['ba'],[adult,is('brainstem','yes')]);
  g(50,['ba'],[adult]);
  // Clinical consideration 6 explicitly requires patients with medium-vessel
  // occlusions to be otherwise eligible under the same non-anatomical criteria
  // as the main recommendation, and to undergo specialist consultation.
  const canadianCriteria=[n('age',18,null,{minOpen:true}),time(0,24,lkw,current),dis,is('function','yes'),is('accessibility','yes'),is('canadaTissue','yes')];
  g(51,[...ANTERIOR,'ba'],canadianCriteria);
  g(52,['m2','a2','p2'],[...canadianCriteria,manual('Consult stroke physician and neurointerventionalist')]);
  g(53,ANTERIOR,[adult,time(0,24,lkw,current),low]);
  g(54,ANTERIOR,[adult,low,any(dis,is('response','worse')),manual('Unable to enrol in a trial')]);
  g(55,ANTERIOR,[adult,low,is('disabling','no'),manual('Unable to enrol in a trial')]);
  g(56,ALL,[n('age',80,99)],'older');
  g(57,ALL,[],'thrombocytopenia');
  g(58,ALL,[],'thrombocytopenia');
  g(59,ALL,[],'connective');
  g(60,ALL,[],'surgery');
  g(61,ALL,[],'endocarditis');
  g(62,ALL,[],'pregnancy');
  g(63,ANTERIOR,[adult,time(0,4.5,on,pres),is('strokeCentre','yes'),is('ivt','eligible','given')]);
  // Trial selection rows (never equivalent to a full eligibility assessment).
  t(7,ANTERIOR,[n('age',18,80),time(0,24,lkw,random),low,n('mrs',0,0),perf,a6,n('core',0,50),n('mismatch',50,null),manual('Perfusion-confirmed substantial at-risk tissue')]);
  t(8,LVO,[n('age',80,null),time(6,24,lkw,random),n('nihss',10,null),mr01,coreImaging,n('core',0,21,{maxOpen:true})]);
  t(9,LVO,[n('age',18,80,{maxOpen:true}),time(6,24,lkw,random),n('nihss',10,null),mr01,coreImaging,n('core',0,31,{maxOpen:true})]);
  t(10,LVO,[n('age',18,80,{maxOpen:true}),time(6,24,lkw,random),n('nihss',20,null),mr01,coreImaging,n('core',31,51,{maxOpen:true})]);
  t(11,[...LVO,'ica-e'],[n('age',18,90),time(6,16,lkw,punct),nh6,n('mrs',0,2),coreImaging,n('core',0,70,{maxOpen:true}),n('ratio',1.8,null),n('mismatch',15,null),manual('ASPECTS ≥6 if CTP; protocol alternatives'),forSite('ica-e',manual('Isolated cervical occlusion without an intracranial occlusion: full protocol scope not established in the index'))]);
  t(12,ANTERIOR,[adult,time(6,24,lkw,punct),n('nihss',2,null),n('mrs',0,2),is('collaterals','yes')]);
  t(13,[...LVO,'ica-e'],[adult,time(0,6,lkw,random),nh6,mr01,big,tissue,manual('EVT start ≤60 minutes after randomisation'),forSite('ica-e',manual('Isolated cervical occlusion without an intracranial occlusion: full protocol scope not established in the index'))]);
  t(14,[...LVO,'ica-e'],[adult,time(6,24,lkw,random),nh6,mr01,big,is('imaging','mri','mrp'),is('flair','yes'),manual('EVT start ≤60 minutes after randomisation'),forSite('ica-e',manual('Isolated cervical occlusion without an intracranial occlusion: full protocol scope not established in the index'))]);
  t(15,[...LVO,'ica-e'],[n('age',18,85),time(0,24,lkw,random),nh6,mr01,big,ncct]);
  t(16,[...LVO,'ica-e'],[n('age',18,85),time(0,24,lkw,random),nh6,mr01,coreImaging,n('core',50,null)]);
  t(17,['ica-t','m1'],[n('age',18,80),time(0,24,lkw,random),n('nihss',6,30),mr01,big,ncct]);
  t(18,['ica-t','m1'],[n('age',18,80),time(0,24,lkw,random),n('nihss',6,30),mr01,small,coreImaging,n('core',70,100)]);
  t(19,['ica-t','m1'],[n('age',18,80),time(6,24,lkw,random),n('nihss',6,30),mr01,a6,coreImaging,n('core',70,100)]);
  t(20,LVO,[adult,time(0,11,lkw,random),n('nihss',0,26,{maxOpen:true}),n('mrs',0,2),big,tissue,manual('Expected completion within 12 hours')]);
  for (const [i,older,unknown] of [[21,false,false],[22,true,false],[23,false,true],[24,true,true]]) {
    t(i,LVO,[older?n('age',80,null,{minOpen:true}):n('age',18,80,{minOpen:true}),unknown?time(0,24,['lkw'],pres):time(0,6.5,on,random),nh6,mr01,older?n('aspects',4,5):n('aspects',0,5),unknown?is('imaging','mri','mrp'):tissue,...(unknown?[is('flair','yes')]:[])]);
  }
  t(25,LVO,[n('age',18,85),time(0,24,lkw,random),nh6,mr01,n('aspects',2,5),ncct]);
  t(26,['ba','va','biva'],[adult,time(0,8,est,random),n('mrs',0,2),manual('V4 absent BA flow and CT/MRI exclusions')]);
  t(27,['ba'],[n('age',18,85,{maxOpen:true}),time(0,6,est,treat),n('nihss',10,null),n('mrs',0,2)]);
  t(28,['ba'],[adult,time(0,6,est,treat),n('mrs',0,2)]);
  t(29,['ba'],[n('age',18,80,{maxOpen:true}),time(0,12,onsetOrEstimate,unspecified),n('nihss',10,null),n('mrs',0,2),pc6]);
  t(30,['ba'],[n('age',80,null),time(0,12,onsetOrEstimate,unspecified),n('nihss',10,null),n('mrs',0,0),n('pc',8,10)]);
  for (const [i,min] of [[31,10],[32,6]]) t(i,['ba','biva'],[n('age',18,80),time(6,24,['lkw-no-vertigo'],treat),n('nihss',min,null),mr01,pc6,n('pmi',0,2)]);
  t(33,['m2','m3','a2','a3','p2','p3'],[adult,time(0,12,lkw,random,{maxOpen:true}),any(nh6,all(n('nihss',3,5),dis)),a6,salvage,manual('Concordance and daily care exclusions')]);
  for (const [i,window] of [[34,time(0,6,lkw,punct)],[35,time(6,24,lkw,punct)]]) t(i,MEVO,[adult,window,any(n('nihss',4,null),dis),primary,forSite('m2',nonCo),...(i===35?[is('mismatchDistal','yes')]:[])]);
  t(36,['m2','m3','a1','a2','a3',...PCA],[adult,time(0,8,on,unspecified),n('nihss',5,null),forSite('m2',distal)]);
  t(37,['m2','m3','a1','a2','a3',...PCA],[adult,time(0,24,lkw,unspecified),n('nihss',5,null),is('flair','yes'),forSite('m2',distal)]);
  for (const [i,window] of [[38,time(0,6,lkw,random)],[39,time(6,24,lkw,random,{minOpen:true,maxOpen:true})]]) t(i,['m2','m3','a1','a2','a3',...PCA],[adult,window,nh6,n('mrs',0,2),primary,forSite('m2',all(nonCo,n('diameter',0,2))),...(i===39?[any(n('territory',0,50,{maxOpen:true}),manual('ORIENTAL target mismatch criteria'))]:[])]);
  t(40,[...ANTERIOR,'ica-e'],[adult,time(24,72,lkw,pres),nh6,is('imaging','ctp'),n('core',0,50,{maxOpen:true}),n('ratio',1.8,null),n('mismatch',15,null),manual('NIHSS at randomisation and prestroke disability exclusion'),forSite('ica-e',manual('Isolated cervical occlusion without an intracranial occlusion: full protocol scope not established in the index'))]);
  t(41,['m2','m3','a1','a2','a3',...PCA],[n('age',18,85),time(0,24,lkw,treat),any(n('nihss',4,24),all(n('nihss',2,24),is('aphasiaVision','yes'))),dis,n('mrs',0,2),perf,n('diameter',1.5,null),n('tmax4',10,null),is('ivtDistals','yes'),forSite('m2',nonCo),manual('Core ≤50% of Tmax >4 s lesion')]);
  // Edge index. Trigger conditions choose which entries to surface, not how to treat.
  for(let i=7;i<=11;i++) e(i,LVO,[n('aspects',0,0)]);
  for (const [i,sites] of [[12,ANTERIOR],[13,ANTERIOR],[14,MEVO],[15,MEVO]]) e(i,sites,[low]);
  e(16,['ba'],[n('nihss',6,9)]); e(17,['ba'],[n('nihss',0,9)]);
  e(18,['m2'],[proximal,domAHA]);e(19,['m2'],[proximal,is('dominance','codominant','exact50')]);
  e(20,['m2'],[nonCo,n('diameter',0,2)]);
  for(let i=21;i<=23;i++)e(i,['m3','m4']);
  e(24,['m3']);e(25,['a2','a3']);e(26,PCA);
  for(let i=27;i<=29;i++)e(i,['ica-e']);
  e(30,ANTERIOR,[is('tandem','yes')]);
  for(let i=31;i<=34;i++) e(i,LVO,[n('aspects',0,5)]);
  e(35,LVO,[n('core',150,null)]);e(36,LVO,[is('salvage','no')]);
  e(37,['ba'],[n('pc',0,6)]);e(38,['ba','biva']);
  for(let i=39;i<=40;i++)e(i,[...ANTERIOR,'ica-e'],[time(24,72,lkw,pres)]);
  e(41,['ica-i']);e(42,ALL,[],'pseudo');
  e(43,['m2'],[is('dominance','exact50')]);e(44,['m2'],[is('dominance','exact50')]);
  e(45,['ba'],[is('baposition','proximal','middle')]);e(46,['ba'],[is('baposition','distal')]);
  e(47,ALL,[],'multiple');e(48,ALL,[],'multiple');
  e(49,LVO,[n('mrs',3,3)]);e(50,LVO,[n('mrs',4,4)]);
  e(51,ANTERIOR,[is('ivt','eligible','given')]);e(52,ALL,[],'improved');
  e(53,ALL,[],'recanalised');e(54,ALL,[],'deteriorated');
  e(55,ALL,[],'reocclusion');e(56,ALL,[],'repeat');
  e(57,ALL,[],'older');e(58,ALL,[],'child');
  // The paediatric source contains two alternative windows for children
  // aged 6 or older and a distinct younger-child recommendation. Preserve
  // the source-specific requirements when showing a conditional green card.
  const paediatricTarget=[is('confirmed','confirmed'),manual('Confirm acute neurological symptoms and paediatric large vessel occlusion')];
  e(59,ALL,[n('age',6,18,{maxOpen:true}),...paediatricTarget,
    any(all(time(0,6,on,treat),manual('Experienced neurointerventionalist')),
        all(time(6,24,on,treat),salvage))],'child');
  e(60,ALL,[n('age',0,6),...paediatricTarget,time(0,24,on,treat),salvage,
    manual('Neurointerventionalist with paediatric experience')],'child');
  e(61,ALL,[],'thrombocytopenia');e(62,ALL,[],'connective');e(63,ALL,[],'surgery');
  e(64,ALL,[],'endocarditis');e(65,ALL,[],'pregnancy');
  e(66,MEVO);e(67,MEVO,[low]);
  // Additional evidence: explicit topic mappings; do not infer subgroup effects.
  z(7,LVO,[small]); z(8,LVO,[n('core',150,null)]); z(9,LVO,[any(n('core',150,null),is('salvage','no'))]);
  z(10,LVO,[is('imaging','ncct')]);z(11,['ica-e']);z(12,['m3']);z(13,ANTERIOR,[low]);
  z(14,[...ICA,'ica-e']);z(15,ALL,[],'pseudo');z(16,ALL,[],'multiple');
  z(17,LVO,[n('mrs',2,4)]);z(18,ALL,[],'improved');z(19,ALL,[],'recanalised');z(20,ALL,[],'deteriorated');
  z(21,ALL,[],'reocclusion');z(22,ALL,[],'repeat');
  z(23,[...ANTERIOR,'ica-e'],[time(24,72,lkw,pres)]);
  z(24,MEVO);z(25,MEVO,[is('ivt','ineligible')]);
  o(7,['m2','m3','a1','a2','a3',...PCA],[adult,time(0,12,lkw,punct),n('mrs',0,2),any(nh6,all(n('nihss',3,5),dis)),n('diameter',1.5,2.5),n('core',0,50,{maxOpen:true}),n('mismatch',10,null,{minOpen:true}),n('ratio',1.4,null,{minOpen:true}),manual('IVT ineligibility or protocol-defined failure; nondominant M2')]);
  o(8,['m2','m3','a1','a2','a3',...PCA],[adult,time(0,24,lkw,unspecified),mr01,n('nihss',8,null),perf,n('core',0,70,{maxOpen:true}),n('ratio',1.2,null,{minOpen:true}),n('mismatch',10,null,{minOpen:true})]);
  o(9,['m2','m3','a2','a3','p2','p3'],[n('age',18,80),time(0,12,['onset','lkw','sleep-midpoint'],random,{maxOpen:true}),mr01,n('nihss',9,17),a6,manual('Post-IVT NIHSS at specified time, optional AI/CTP requirements')]);
  o(10,['m2','m3'],[adult,time(0,24,lkw,pres),n('mrs',0,2),n('nihss',8,null),manual('MeVO recruitment unconfirmed; vessel dominance, scan-to-puncture and core criteria')]);
  o(11,['m2','m3'],[adult,time(0,24,on,pres),n('mrs',0,2),n('nihss',8,null),n('mismatch',10,null),n('ratio',1.2,null),manual('Puncture within 90 minutes; local age rules and recruitment')]);
  const state=(status,label)=>({status,label});
  function statusOf(children,op) {
    let xs=children.map(x=>x.status);
    return op==='any' ? (xs.includes('consistent')?'consistent':xs.includes('check')?'check':'different')
      : xs.includes('different')?'different':xs.includes('check')?'check':'consistent';
  }
  function rangeText(r) {
    if (r.min===r.max) return String(r.min);
    return [r.min==null?'':(r.minOpen?'> ':'≥ ')+r.min, r.max==null?'':(r.maxOpen?'< ':'≤ ')+r.max].filter(Boolean).join(' and ');
  }
  function rangeOK(value,r) {
    return (r.min==null||(r.minOpen?value>r.min:value>=r.min)) && (r.max==null||(r.maxOpen?value<r.max:value<=r.max));
  }
  function check(r,c) {
    const result=evaluate(r,c);
    // Keep the active child rule for site-specific conditional text.
    return result.rule?result:{...result,rule:r};
  }
  function evaluate(r,c) {
    if (r.type==='manual') return {...state('check',r.label),manual:true};
    if (r.type==='forSite') return c.site===r.site?{...check(r.child,c),manual:false}:{...state('consistent','Criterion applies only to '+r.site),notApplicable:true};
    if (r.type==='any'||r.type==='all') {
      const children=r.children.map(x=>check(x,c));
      return {...state(statusOf(children,r.type),children.map(x=>x.label).join(r.type==='any'?' OR ':' AND ')),children};
    }
    if (r.type==='time') {
      const label='Time '+rangeText(r)+' h ('+r.starts.join('/')+' → '+(r.ends.length?r.ends.join('/'):'source endpoint not indexed')+')';
      const outside=has(c.hours)&&!rangeOK(c.hours,r);
      const comparable=has(c.hours)&&r.starts.includes(c.startClock)&&r.ends.includes(c.endClock);
      return {...state(comparable?(outside?'different':'consistent'):'check',label+(comparable?'':' · time or reference points need confirmation')),
        time:true,outside,field:'hours',starts:r.starts,ends:r.ends};
    }
    if (r.type==='range') {
      const label=(labels[r.field]||r.field)+' '+rangeText(r);
      if (!has(c[r.field])||!Number.isFinite(c[r.field])) return {...state('check',label+' · not entered'),field:r.field};
      return {...state(rangeOK(c[r.field],r)?'consistent':'different',label),field:r.field};
    }
    if (r.type==='set') {
      const label=(labels[r.field]||r.field)+': '+r.values.join(' / ');
      if (!has(c[r.field])) return {...state('check',label+' · not entered'),field:r.field};
      if(r.field==='dominance'&&c[r.field]==='exact50'&&!r.values.includes('exact50'))return {...state('check',label+' · source definition at 50% needs review'),field:r.field};
      const consistent=r.values.includes(c[r.field]);
      const inferred=consistent&&r.field==='disabling'&&c.disablingInferred===true;
      return {...state(consistent?'consistent':'different',label+(inferred?' · inferred from NIHSS ≥10':'')),field:r.field,inferred};
    }
    throw Error('Unsupported condition: '+r.type);
  }
  function flagged(trigger,c) {
    if(!trigger) return true;
    if(trigger==='older') return has(c.age)&&c.age>=80;
    if(trigger==='child') return has(c.age)&&c.age<18;
    if(trigger==='recanalised') return c.confirmed==='resolved'||(c.flags||[]).includes(trigger);
    if(trigger==='multiple') return c.site==='multi'||(c.flags||[]).includes(trigger);
    if(trigger==='thrombocytopenia') return (has(c.platelets)&&c.platelets<20)||(c.flags||[]).includes(trigger);
    return (c.flags||[]).includes(trigger);
  }
  function review(kind,row,c) {
    const r=maps[kind][row];
    if(!r) throw Error('Missing mapping '+kind+'-'+row);
    const related=(r.sites.includes(c.site)||((kind==='edge'||kind==='extra')&&r.trigger&&flagged(r.trigger,c))) && flagged(r.trigger,c);
    // Trial protocols retain independent clinical disability assessments.
    // A numeric NIHSS route may already suffice; never replace a required
    // investigator-assessed deficit with the app's editorial inference.
    const criteriaCase=c.disablingInferred&&['trial','ongoing'].includes(kind)
      ?{...c,disabling:null,disablingInferred:false}:c;
    const checks=r.checks.map(x=>check(x,criteriaCase));
    // Age in years cannot reliably establish the lower limit in days for infants.
    if(kind==='edge'&&row===60&&has(c.age)&&c.age<1)checks.push(state('check','Age of at least 28 days'));
    const structured=checks.filter(x=>!x.manual&&!x.notApplicable);
    const status=structured.length?statusOf(structured,'all'):'context';
    return {related,status,checks,context:r.sites};
  }
  function compare(data,c) {
    if(data.sha256!==evidenceSHA) throw Error('Evidence snapshot has changed; review row mappings before use');
    const hasTarget=has(c.site)&&ALL.includes(c.site)&&c.confirmed==='confirmed'&&has(c.age)&&c.age>=18;
    // Incomplete details can be used to browse adult source criteria by anatomy.
    // An unknown age or target status is never treated as adult/confirmed.
    const canBrowse=has(c.site)&&ALL.includes(c.site)&&
      (!has(c.confirmed)||c.confirmed==='confirmed')&&(!has(c.age)||c.age>=18);
    const result={activeTarget:hasTarget,contextOnly:canBrowse&&!hasTarget};
    for(const s of data.sheets) {
      if(!maps[s.id]) continue;
      result[s.id]=s.rows.map(row=>({row,...review(s.id,row.row,c)})).filter(r=>{
        if(!r.related) return false;
        if(['guide','trial','ongoing'].includes(s.id)) return canBrowse;
        if(s.id==='edge'&&[59,60].includes(r.row.row)){
          return has(c.age)&&(r.row.row===59?c.age>=6&&c.age<18:c.age>=0&&c.age<=6);
        }
        return r.status!=='different'; // other scenarios remain browsable in the full library
      });
    }
    if(result.contextOnly) {
      const missing=[!has(c.age)&&'Age not entered; adult source criteria',!has(c.confirmed)&&'Persistent occlusion not confirmed'].filter(Boolean);
      for(const kind of ['guide','trial','ongoing'])for(const entry of result[kind]){
        if(entry.status==='consistent')entry.status='check';
        entry.checks.push(...missing.map(label=>({status:'check',label})));
      }
    }
    // Keep all relevant adult guideline and trial rows even if a known field
    // differs: opposing, historical and overlapping grades must remain visible.
    return result;
  }
  return {maps,check,review,compare,has,labels,evidenceSHA,deficitAssessment,deficitDefaultLabel};
});
