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
    canadaTissue:'Canadian tissue criteria',ctAspects:'Non-contrast CT ASPECTS',coreFraction:'Core as percentage of hypoperfused lesion'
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
  // A source-specific condition that cannot be expressed as a single entered
  // field. Unlike a generic manual caveat, known contradictions are evaluated.
  const ct = (min,max)=>n('ctAspects',min,max);
  const withoutFlag = flag=>({type:'withoutFlag',flag});
  const fraction = (numerator,denominator,max)=>({type:'fraction',numerator,denominator,max});
  const noOtherVessels = withoutFlag('multiple');
  const noPregnancy = withoutFlag('pregnancy');
  const noEndocarditis = withoutFlag('endocarditis');
  const eligibleTrial = (...rows)=>({type:'trialRoutes',rows});
  const imagingTrial = (...rows)=>({type:'trialRoutes',rows,imagingOnly:true});
  const noDailyCare = {type:'baselineCare',definition:'daily'};
  const notBedridden = {type:'baselineCare',definition:'bedridden'};
  const tandemStentReview = {type:'tandemStent'};
  const tandemCervicalReview = {type:'tandemCervical'};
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
  // MCA territory percentages are not interchangeable with ASPECTS or
  // perfusion volumes. A reported territory value is used only as labelled.
  const thirdMCA=n('territory',0,100/3,{display:'infarction ≤ one third of the MCA territory'}), lessThanThird=n('territory',0,100/3,{maxOpen:true,display:'infarction < one third of the MCA territory'}), noMajorBrainstem=is('brainstem','no');
  const platelets50=n('platelets',50,null);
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
  g(33,['m2'],[any(distal,nonCo),nh6,dis]);
  g(34,['m2'],[any(is('dominance','nondominant'),low)]);
  g(35,['m3','m4']);
  g(36,['m3','m4'],[severe,fav,is('response','poor')]);
  g(37,['a2','a3'],[primary]);
  g(38,['a2','a3'],[dis,is('largeTerritory','yes'),fav,is('function','yes')]);
  g(39,PCA,[primary]);
  g(40,PCA,[any(all(severe,dis),is('ivt','ineligible'))]);
  g(41,LVO,[n('age',18,80),pre6,mr01,n('aspects',0,5),tissue]);
  g(42,LVO,[n('age',18,80),time(6,24,on,pres),mr01,big,tissue]);
  g(43,LVO,[n('age',18,80),time(6,24,on,pres),mr01,is('imaging','ctp'),imagingTrial(15,16,17,18,19)]);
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
  // Supplemental, independently sourced recommendations, not workbook rows.
  // SNIS recs 2–7 explicitly depend on rec 1, hence require an actual trial route.
  g(64,LVO,[adult,time(0,24,lkw,pres),any(big,all(coreImaging,n('core',70,149))),eligibleTrial(13,14,15,16,17,18,19,20,21,22,23,24,25)]);
  // ESO 2019 PICO 8: retain the historical status as well as the current
  // large-core evidence. Do not treat expert opinion as a new RCT result.
  g(65,LVO,[adult,time(0,6,on,treat),any(ct(6,10),all(coreImaging,n('core',0,70)))]);
  g(66,LVO,[adult,time(6,24,lkw,treat),eligibleTrial(8,9,10,11)]);
  g(67,LVO,[adult,any(n('aspects',0,5),all(coreImaging,n('core',70,null,{minOpen:true})))]);
  g(68,LVO,[adult,any(n('aspects',0,5),all(coreImaging,n('core',70,null,{minOpen:true}))),manual('Unable to enrol in a trial')]);
  // Trial selection rows (never equivalent to a full eligibility assessment).
  t(7,ANTERIOR,[n('age',18,80),time(0,24,lkw,random),low,n('mrs',0,0),perf,ct(6,10),n('core',0,50),n('mismatch',50,null),n('platelets',100,null),manual('Perfusion-confirmed substantial at-risk tissue')]);
  t(8,LVO,[n('age',80,null),time(6,24,lkw,random),n('nihss',10,null),mr01,coreImaging,n('core',0,21,{maxOpen:true}),lessThanThird,platelets50,noPregnancy,noEndocarditis,tandemStentReview]);
  t(9,LVO,[n('age',18,80,{maxOpen:true}),time(6,24,lkw,random),n('nihss',10,null),mr01,coreImaging,n('core',0,31,{maxOpen:true}),lessThanThird,platelets50,noPregnancy,noEndocarditis,tandemStentReview]);
  t(10,LVO,[n('age',18,80,{maxOpen:true}),time(6,24,lkw,random),n('nihss',20,null),mr01,coreImaging,n('core',31,51,{maxOpen:true}),lessThanThird,platelets50,noPregnancy,noEndocarditis,tandemStentReview]);
  t(11,[...LVO,'ica-e'],[n('age',18,90),time(6,16,lkw,punct),nh6,n('mrs',0,2),noMass,noOtherVessels,platelets50,noPregnancy,noEndocarditis,
    any(all(is('imaging','ctp'),ct(6,10),n('core',0,70,{maxOpen:true}),n('ratio',1.8,null),n('mismatch',15,null)),
        all(is('imaging','mrp'),n('core',0,70,{maxOpen:true}),n('ratio',1.8,null),n('mismatch',15,null)),
        all(is('imaging','mri','mrp'),n('core',0,25,{maxOpen:true}),{type:'mrInadequate'}))]);
  t(12,ANTERIOR,[adult,time(6,24,lkw,punct),n('nihss',2,null),n('mrs',0,2),is('collaterals','yes'),thirdMCA,n('platelets',40,null),
    {type:'dutchStandardCare'}]);
  t(13,[...LVO,'ica-e'],[adult,time(0,6,lkw,random),nh6,mr01,big,tissue,noMass,noPregnancy,n('platelets',40,null),manual('EVT start ≤60 minutes after randomisation'),forSite('ica-e',manual('Isolated cervical occlusion without an intracranial occlusion: full protocol scope not established in the index'))]);
  t(14,[...LVO,'ica-e'],[adult,time(6,24,lkw,random),nh6,mr01,big,is('imaging','mri','mrp'),is('flair','yes'),noMass,noPregnancy,n('platelets',40,null),manual('EVT start ≤60 minutes after randomisation'),forSite('ica-e',manual('Isolated cervical occlusion without an intracranial occlusion: full protocol scope not established in the index'))]);
  t(15,[...LVO,'ica-e'],[n('age',18,85),time(0,24,lkw,punct),nh6,mr01,ct(3,5),ncct,noMass,noOtherVessels]);
  t(16,[...LVO,'ica-e'],[n('age',18,85),time(0,24,lkw,punct),nh6,mr01,coreImaging,ct(3,10),n('core',50,null),noMass,noOtherVessels]);
  t(17,['ica-t','m1'],[n('age',18,80),time(0,24,lkw,random),n('nihss',6,30),mr01,ct(3,5),ncct,noMass,noOtherVessels,noPregnancy,n('platelets',100,null)]);
  t(18,['ica-t','m1'],[n('age',18,80),time(0,24,lkw,random),n('nihss',6,30),mr01,ct(0,2),coreImaging,n('core',70,100),noMass,noOtherVessels,noPregnancy,n('platelets',100,null)]);
  t(19,['ica-t','m1'],[n('age',18,80),time(6,24,lkw,random),n('nihss',6,30),mr01,ct(6,10),coreImaging,n('core',70,100),noMass,noOtherVessels,noPregnancy,n('platelets',100,null)]);
  t(20,LVO,[adult,time(0,11,lkw,random),n('nihss',0,26,{maxOpen:true}),n('mrs',0,2),big,tissue,noMass,noEndocarditis,tandemStentReview,manual('Expected completion within 12 hours')]);
  for (const [i,older,unknown] of [[21,false,false],[22,true,false],[23,false,true],[24,true,true]]) {
    t(i,LVO,[older?n('age',80,null,{minOpen:true}):n('age',18,80,{minOpen:true}),unknown?time(0,24,['lkw'],pres):time(0,6.5,on,random),nh6,mr01,older?n('aspects',4,5):n('aspects',0,5),unknown?is('imaging','mri','mrp'):tissue,...(unknown?[{type:'unknownOnset'},is('flair','yes')]:[]),noMass,noOtherVessels,noPregnancy,platelets50,tandemStentReview]);
  }
  t(25,LVO,[n('age',18,85),time(0,24,lkw,random),nh6,mr01,ct(2,5),ncct,noMass,noOtherVessels,tandemCervicalReview]);
  t(26,['ba','va','biva'],[adult,time(0,8,est,random),n('mrs',0,2),noMass,noMajorBrainstem,manual('V4 absent BA flow and CT/MRI exclusions')]);
  t(27,['ba'],[n('age',18,85,{maxOpen:true}),time(0,6,est,treat),n('nihss',10,null),n('mrs',0,2),noMajorBrainstem]);
  t(28,['ba'],[adult,time(0,6,est,treat),n('mrs',0,2),noMajorBrainstem]);
  t(29,['ba'],[n('age',18,80,{maxOpen:true}),time(0,12,['onset','estimated','lkw'],random),n('nihss',10,null),n('mrs',0,2),pc6]);
  t(30,['ba'],[n('age',80,null),time(0,12,['onset','estimated','lkw'],random),n('nihss',10,null),n('mrs',0,0),n('pc',8,10)]);
  for (const [i,min] of [[31,10],[32,6]]) t(i,['ba','biva'],[n('age',18,80),time(6,24,['lkw-no-vertigo'],treat),n('nihss',min,null),mr01,pc6,n('pmi',0,2),platelets50,any(is('ivt','ineligible'),is('ivt','given'))]);
  t(33,['m2','m3','a2','a3','p2','p3'],[adult,time(0,12,lkw,random,{maxOpen:true}),any(nh6,all(n('nihss',3,5),dis)),{type:'anteriorASPECTS',child:a6},salvage,noDailyCare,noPregnancy,manual('Concordance and daily care exclusions')]);
  for (const [i,window] of [[34,time(0,6,lkw,punct)],[35,time(6,24,lkw,punct)]]) t(i,MEVO,[adult,window,any(n('nihss',4,null),dis),primary,forSite('m2',is('dominance','nondominant','codominant','exact50')),notBedridden,noMass,noPregnancy,...(i===35?[is('imaging','ctp','mri','mrp'),is('mismatchDistal','yes')]:[])]);
  t(36,['m2','m3','a1','a2','a3',...PCA],[adult,time(0,8,on,random),n('nihss',5,null),mr01,primary,is('tandem','no'),forSite('m2',distal)]);
  t(37,['m2','m3','a1','a2','a3',...PCA],[adult,time(0,24,lkw,random),n('nihss',5,null),mr01,primary,is('tandem','no'),is('imaging','mri','mrp'),is('flair','yes'),forSite('m2',distal)]);
  for (const [i,window] of [[38,time(0,6,lkw,random)],[39,time(6,24,lkw,random,{minOpen:true,maxOpen:true})]]) t(i,['m2','m3','a1','a2','a3',...PCA],[adult,window,nh6,n('mrs',0,2),primary,forSite('m2',all(is('dominance','nondominant','codominant','exact50'),n('diameter',0,2))),platelets50,noOtherVessels,noEndocarditis,noPregnancy,
    ...(i===39?[any(all(tissue,n('territory',0,50,{maxOpen:true})),all(perf,n('mismatch',10,null,{minOpen:true}),n('ratio',1.4,null,{minOpen:true})))]:[])]);
  t(40,[...ANTERIOR,'ica-e'],[adult,time(24,72,lkw,pres),nh6,is('imaging','ctp'),n('core',0,50,{maxOpen:true}),n('ratio',1.8,null),n('mismatch',15,null),platelets50,noPregnancy,noEndocarditis,noMass,noOtherVessels,{type:'lateMTDisability'},forSite('ica-e',manual('Isolated cervical occlusion without an intracranial occlusion: full protocol scope not established in the index'))]);
  t(41,['m2','m3','a1','a2','a3',...PCA],[n('age',18,85),time(0,24,lkw,treat),any(n('nihss',4,24),all(n('nihss',2,24),is('aphasiaVision','yes'))),dis,n('mrs',0,2),perf,n('diameter',1.5,null),n('tmax4',10,null),is('ivtDistals','yes'),primary,is('tandem','no'),platelets50,forSite('m2',is('dominance','nondominant','codominant','exact50')),fraction('core','tmax4',50)]);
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
  z(26,LVO,[small]); z(7,LVO,[small]); z(8,LVO,[any(n('core',150,null),all(small,{type:'missing',field:'core'}))]); z(9,LVO,[any(n('core',150,null),is('salvage','no'))]);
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
  // Compare clocks only where chronology establishes a hard bound. The
  // presentation/assessment time cannot be later than a subsequent puncture,
  // but a puncture time cannot prove when presentation occurred.
  const endpointOrder={presentation:0,assessment:1,randomisation:2,puncture:3,treatment:3,completion:4};
  const flagNames={multiple:'simultaneous multivessel occlusions',pregnancy:'pregnancy',endocarditis:'infective endocarditis'};
  const trialNames={8:'DAWN A',9:'DAWN B',10:'DAWN C',11:'DEFUSE 3',13:'RESCUE-Japan LIMIT early',14:'RESCUE-Japan LIMIT late',15:'SELECT2 CT',16:'SELECT2 core',17:'ANGEL-ASPECT 3–5',18:'ANGEL-ASPECT 0–2',19:'ANGEL-ASPECT >5',20:'TENSION',21:'LASTE known onset',22:'LASTE known onset, >80',23:'LASTE unknown onset',24:'LASTE unknown onset, >80',25:'TESLA'};
  function ctScore(c){
    // The form labels the entered ASPECTS as CT unless MRI is selected.
    // MRI ASPECTS cannot satisfy or exclude a protocol's NCCT criterion.
    return ['mri','mrp','none'].includes(c.imaging)?null:c.aspects;
  }
  function normalizeCase(c){
    const result={...c,ctAspects:ctScore(c)};
    // Explicit baseline assessment overrides the mRS-derived interpretation.
    if(!has(c.function)&&Number.isInteger(c.mrs)&&c.mrs>=0&&c.mrs<=5){
      result.function=c.mrs<=2?'yes':'no';result.functionInferred=true;
    }
    if(c.tandem==='yes'||(c.flags||[]).includes('multiple'))result.isolated='no';
    return result;
  }
  function timeCheck(r,c){
    const label='Time '+rangeText(r)+' h ('+r.starts.join('/')+' → '+(r.ends.length?r.ends.join('/'):'source endpoint not indexed')+')';
    const value=has(c.hours)&&Number.isFinite(c.hours);
    const outside=value&&!rangeOK(c.hours,r);
    const sameStart=r.starts.includes(c.startClock);
    const sameEnd=r.ends.includes(c.endClock);
    const comparable=value&&sameStart&&sameEnd;
    // A witnessed onset is no earlier than last known well. A protocol
    // counting from LKW therefore has at least as long an interval.
    const startLower=sameStart||c.startClock==='onset'&&r.starts.includes('lkw');
    const startUpper=sameStart||c.startClock==='lkw'&&r.starts.includes('onset');
    const from=endpointOrder[c.endClock];
    const targets=r.ends.map(e=>endpointOrder[e]);
    const earlier=sameEnd||Number.isFinite(from)&&targets.length&&targets.every(to=>Number.isFinite(to)&&from<to);
    const later=sameEnd||Number.isFinite(from)&&targets.length&&targets.every(to=>Number.isFinite(to)&&from>to);
    const tooLate=value&&startLower&&earlier&&r.max!=null&&(r.maxOpen?c.hours>=r.max:c.hours>r.max);
    const tooEarly=value&&startUpper&&later&&r.min!=null&&(r.minOpen?c.hours<=r.min:c.hours<r.min);
    const bounded=!comparable&&(tooLate||tooEarly);
    return {...state(comparable?(outside?'different':'consistent'):bounded?'different':'check',
      label+(bounded?' · entered time establishes that this window cannot be met':comparable?'':' · time or reference points need confirmation')),
      time:true,outside,bounded,field:'hours',starts:r.starts,ends:r.ends};
  }
  function evaluate(r,c) {
    if (r.type==='manual') return {...state('check',r.label),manual:true};
    if (r.type==='forSite') return c.site===r.site?check(r.child,c):{...state('consistent','Criterion applies only to '+r.site),notApplicable:true};
    if (r.type==='any'||r.type==='all') {
      const children=r.children.map(x=>check(x,c));
      return {...state(statusOf(children,r.type),children.map(x=>x.label).join(r.type==='any'?' OR ':' AND ')),children};
    }
    if(r.type==='time')return timeCheck(r,c);
    if(r.type==='withoutFlag'){
      return state((c.flags||[]).includes(r.flag)?'different':'consistent','No reported '+flagNames[r.flag]);
    }
    if(r.type==='missing')return state(!has(c[r.field])?'consistent':'different',(labels[r.field]||r.field)+' not entered');
    if(r.type==='anteriorASPECTS')return PCA.includes(c.site)&&!has(c.aspects)?{...state('consistent','Anterior ASPECTS not applied to an isolated PCA occlusion'),notApplicable:true}:check(r.child,c);
    if(r.type==='unknownOnset')return state(c.startClock==='onset'?'different':c.startClock==='lkw'?'consistent':'check','Unknown symptom onset (MRI-selected pathway)');
    if(r.type==='fraction'){
      const label='Infarct core ≤'+r.max+'% of Tmax >4 s lesion';
      if(!has(c[r.numerator])||!has(c[r.denominator])||c[r.denominator]<=0)return state('check',label);
      return state(c[r.numerator]*100<=r.max*c[r.denominator]?'consistent':'different',label);
    }
    if(r.type==='baselineCare'){
      const daily=r.definition==='daily';
      const label=daily?'No daily nursing care or assistance with activities of daily living':'Not bedridden or presenting from a nursing home';
      if(has(c.priorCare))return state(c.priorCare==='no'?'consistent':'different',label);
      if(c.mrs===5||daily&&c.mrs===4)return state('different',label+' · incompatible with entered prestroke mRS');
      if(daily&&has(c.mrs)&&c.mrs<=2)return state('consistent',label+' · compatible with prestroke mRS');
      return state('check',label);
    }
    if(r.type==='tandemStent'||r.type==='tandemCervical'){
      const label=r.type==='tandemCervical'?'No complete cervical ICA occlusion':'No cervical ICA lesion requiring acute stenting';
      if(c.tandem==='yes')return state('check',label);
      return {...state('consistent',label),notApplicable:c.tandem!=='yes'};
    }
    if(r.type==='mrInadequate'){
      const label='MR perfusion technically inadequate (MRI diffusion-only exception)';
      return state(c.imaging==='mrp'&&has(c.ratio)&&has(c.mismatch)?'different':'check',label);
    }
    if(r.type==='lateMTDisability'){
      const label='No major prestroke disability (mRS ≥2 cited as an example of unlikely benefit)';
      return state(!has(c.mrs)||c.mrs>=2?'check':'consistent',label);
    }
    if(r.type==='dutchStandardCare'){
      const label='Not already eligible under the then-current Dutch standard-care pathway';
      if(!LVO.includes(c.site))return {...state('consistent',label),notApplicable:true};
      const knownCriteria=[check(n('nihss',10,null),c),check(n('core',0,25),c),check(n('ratio',2,null),c),check(perf,c)];
      const status=statusOf(knownCriteria,'all');
      return state(status==='consistent'?'different':status==='different'?'consistent':'check',label);
    }
    if(r.type==='trialRoutes'){
      const routes=r.rows.map(i=>{
        const m=maps.trial[i];
        if(!m.sites.includes(c.site))return {...state('different',trialNames[i]+' vessel criteria'),route:trialNames[i]};
        const tests=r.imagingOnly?m.checks.filter(x=>['ctAspects','core','imaging','mass'].includes(x.field)):m.checks.filter(x=>x!==trialFull);
        const children=tests.map(x=>check(x,c)).filter(x=>!x.notApplicable&&!x.manual);
        // A missing source-mandated manual criterion remains pending within an
        // alternative; generic full-protocol boilerplate is excluded.
        const manualChecks=tests.filter(x=>x.type==='manual').map(x=>check(x,c));
        const criteria=[...children,...manualChecks];
        return {...state(statusOf(criteria,'all'),trialNames[i]),children:criteria,rule:{type:'all'},route:trialNames[i]};
      });
      return {...state(statusOf(routes,'any'),r.imagingOnly?'SELECT2 or ANGEL-ASPECT CT perfusion imaging criteria':'At least one named trial population'),children:routes,rule:r};
    }
    if (r.type==='range') {
      const label=r.display||(labels[r.field]||r.field)+' '+rangeText(r);
      if (!has(c[r.field])||!Number.isFinite(c[r.field])) return {...state('check',label+' · not entered'),field:r.field};
      return {...state(rangeOK(c[r.field],r)?'consistent':'different',label),field:r.field};
    }
    if (r.type==='set') {
      const label=(labels[r.field]||r.field)+': '+r.values.join(' / ');
      if (!has(c[r.field])) return {...state('check',label+' · not entered'),field:r.field};
      if(r.field==='dominance'&&c[r.field]==='exact50'&&!r.values.includes('exact50'))return {...state('check',label+' · source definition at 50% needs review'),field:r.field};
      if(r.field==='clinicalStatus'&&c[r.field]==='no')return {...state('check',label),field:r.field};
      const consistent=r.values.includes(c[r.field]);
      const inferred=consistent&&r.field==='disabling'&&c.disablingInferred===true;
      const functionalInference=r.field==='function'&&c.functionInferred;
      return {...state(consistent?'consistent':'different',label+(inferred?' · inferred from NIHSS ≥10':functionalInference?' · inferred from prestroke mRS':'')),field:r.field,inferred,functionalInference};
    }
    throw Error('Unsupported condition: '+r.type);
  }
  function flagged(trigger,c) {
    if(!trigger) return true;
    if(trigger==='older') return has(c.age)&&c.age>=80;
    if(trigger==='child') return has(c.age)&&c.age<18;
    if(trigger==='recanalised') return c.confirmed==='resolved'||(c.flags||[]).includes(trigger);
    if(trigger==='multiple') return c.site==='multi'||(c.flags||[]).includes(trigger);
    if(trigger==='thrombocytopenia') return (has(c.platelets)&&c.platelets<150)||(c.flags||[]).includes(trigger);
    return (c.flags||[]).includes(trigger);
  }
  function review(kind,row,c) {
    c=normalizeCase(c);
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
    if(kind==='trial'&&[38,39].includes(row)){
      const deadline=check(time(0,24,lkw,punct,{maxOpen:true}),criteriaCase);
      if(deadline.status==='different')checks.push(deadline);
    }
    if(kind==='edge'&&row===60&&has(c.age)&&c.age<1)checks.push(state('check','Age of at least 28 days'));
    const structured=checks.filter(x=>!x.manual&&!x.notApplicable);
    const status=structured.length?statusOf(structured,'all'):'context';
    // Separate weak applicability from a known protocol exclusion. Unknown
    // values ordinarily stay as conditional criteria, but known red flags
    // cannot be offset by an unrelated missing field or a positive overall RCT.
    const cautions=[];
    const lowAspect=Number.isFinite(c.aspects)&&c.aspects<=2&&!PCA.includes(c.site)&&!POST.includes(c.site);
    const limitedVolume=kind==='trial'&&[8,9,10,11,12,40].includes(row);
    if(lowAspect&&limitedVolume&&
       (([8,9,10,12].includes(row)&&!has(c.territory))||([8,9,10,11,40].includes(row)&&!has(c.core))))
      cautions.push('ASPECTS 0–2 suggests extensive infarction; this source requires a smaller measured core or restricted infarct extent. No volume is inferred.');
    if(kind==='trial'&&[18,19].includes(row)&&lowAspect&&!has(c.core))
      cautions.push('ASPECTS 0–2 alone does not establish the required measured core of 70–100 mL.');
    if(kind==='trial'&&row===33&&has(c.territory)&&c.territory>50&&['ncct','mri'].includes(c.imaging))
      cautions.push('The protocol excluded well-established infarction in most of the occluded vessel territory on CT or diffusion MRI.');
    if(kind==='trial'&&[38,39].includes(row)&&c.platelets===50)cautions.push('The original registry allows a platelet count of 50 ×10⁹/L; the two-year follow-up registry lists ≤50 as excluded. Confirm the final protocol.');
    if(kind==='trial'&&[38,39].includes(row)&&(c.core>50||c.territory>100/3))
      cautions.push('The two-year follow-up registry additionally lists core >50 mL or >one third of the culprit territory as exclusions; the original trial registry did not list these thresholds. Confirm final protocol applicability.');
    if(kind==='trial'&&[7,11,35,38,39,40,41].includes(row)&&c.salvage==='no')
      cautions.push('The entered assessment of no salvageable tissue conflicts with this trial’s tissue-selection strategy.');
    if(kind==='trial'&&row===40&&has(c.mrs)&&c.mrs>=2)cautions.push('The registry identifies prestroke mRS ≥2 as an example of unlikely benefit, subject to investigator assessment.');
    if(kind==='trial'&&c.site==='ica-e')cautions.push('The protocol included cervical ICA occlusions; isolated cervical occlusion outcome evidence is not established by the overall trial.');
    if(kind==='trial'&&row===15&&c.imaging==='ncct')cautions.push('The CT ASPECTS eligibility route had no core-volume threshold, but the SELECT2 protocol specified baseline perfusion imaging.');
    if(kind==='trial'&&[8,9,10,20,21,22,23,24,25].includes(row)&&c.tandem==='yes')cautions.push('Review the source-specific cervical lesion or acute stenting exclusion.');
    if(kind==='trial'&&[15,16,17,18,19,25].includes(row)&&['mri','mrp'].includes(c.imaging))cautions.push('This protocol specified CT ASPECTS; a diffusion-weighted MRI score is not interchangeable.');
    if(kind==='trial'&&[31,32].includes(row)&&Number.isFinite(c.nihss)&&c.nihss>=6&&c.nihss<=9)cautions.push('Only a small NIHSS 6–9 subgroup was randomised in BAOCHE; the overall result is not a precise estimate for this severity.');
    if(kind==='trial'&&row===26&&c.site!=='ba')cautions.push('The vertebral pathway requires absent basilar flow.');
    if(kind==='guide'&&[9,10].includes(row)&&c.age>85)cautions.push('The UK guideline evidence discussion advises more selective DAWN/DEFUSE 3 imaging criteria above age 85 in the late window.');
    if(kind==='guide'&&lowAspect&&[7,8,13,14,51].includes(row)&&
       !(row===51&&c.canadaTissue==='yes'||row===14&&c.limited==='yes'&&c.salvage==='yes'))
      cautions.push('The recommendation does not specifically establish benefit for ASPECTS 0–2. Individual assessment of established infarction is required.');
    if(kind==='guide'&&row===43&&lowAspect&&has(c.nihss)&&(c.nihss<6||c.nihss>30))cautions.push('The selected NIHSS is outside the severity criteria of the relevant low-ASPECTS trial pathway.');
    if(kind==='guide'&&row===43&&lowAspect&&!has(c.core))
      cautions.push('The ASPECTS 0–2 trial-based CT perfusion route requires a measured core of 70–100 mL.');
    if(kind==='guide'&&row===64&&lowAspect&&!has(c.core))cautions.push('ASPECTS 0–2 alone does not meet this guideline’s ASPECTS 3–5 or measured 70–149 mL definition.');
    if(kind==='guide'&&[65,66,68].includes(row))cautions.push('Historical guidance predates the modern large-core trials; give priority to current recommendations.');
    if(kind==='guide'&&c.mass==='yes'&&[7,8,13,14,29,30,32,33,36,38,41,42,43,51,52,64].includes(row))
      cautions.push('Significant mass effect limits applicability of the supporting randomised evidence.');
    if(kind==='guide'&&c.brainstem==='yes'&&[11,15,24,25,51].includes(row))
      cautions.push('Very extensive brainstem injury limits applicability of the supporting randomised evidence.');
    if(kind==='guide'&&c.site==='m2'&&[7,8,13,14,51,53,54,55,63].includes(row)&&
       (c.m2position==='distal'||['nondominant','codominant'].includes(c.dominance)))
      cautions.push('This source describes proximal large vessel occlusion, not specifically the selected distal or non-dominant M2.');
    if(kind==='guide'&&[15].includes(row)&&['p2','p3'].includes(c.site))
      cautions.push('This recommendation specifies proximal posterior circulation occlusion.');
    if(kind==='guide'&&[13,14,15].includes(row)&&c.clinicalStatus==='no')
      cautions.push('Clinical status and infarct extent must be assessed.');
    if(['guide','trial'].includes(kind)&&checks.some(x=>x.time&&x.status==='check'&&x.outside))
      cautions.push('The entered time is outside the quoted window; a different source time reference needs confirmation.');
    // Current case time >24 h cannot be interpreted as established support from
    // a guideline that only studied earlier treatment. It remains a reference.
    if(kind==='guide'&&Number.isFinite(c.hours)&&c.hours>24&&has(c.startClock)&&has(c.endClock))
      cautions.push('The entered time exceeds 24 hours; the linked guideline does not specifically establish benefit at this later time.');
    return {related,status,checks,context:r.sites,cautions:[...new Set(cautions)]};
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
      const rows=s.id==='guide'?[...s.rows,...(data.eligibilityReview?.guidelines||[])]:s.id==='extra'?[...s.rows,...(data.eligibilityReview?.additional||[])]:s.rows;
      result[s.id]=rows.map(row=>({row,...review(s.id,row.row,c)})).filter(r=>{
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
