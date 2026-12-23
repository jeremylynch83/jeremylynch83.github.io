const assert = require('node:assert/strict');
const test = require('node:test');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {gzipSync} = require('node:zlib');
const {parseLengths, compareLengths, fitStatus} = require('../js/neurotool-checks.js');

test('the compact catalogue preserves every fit field and recovers every original device detail', () => {
    const read = file => readFileSync(join(__dirname, '..', file), 'utf8');
    const source = read('deviceList.js');
    const compact = read('js/device-fit.js');
    const original = JSON.parse(source.match(/^\s*deviceList\s*=\s*(\[[\s\S]*\])\s*;?\s*$/)[1]);
    const fit = JSON.parse(compact.match(/window\.NeuroToolCatalogue=(.*);/)[1]).devices;
    const required = ['name', 'manufacturer', 'type', 'minid', 'minid_empirical', 'maxod', 'maxod_cat',
        'length', 'recommendedParentId', 'recommended', 'incompatibility', 'dmso'];
    const detailGroups = new Map();
    assert.equal(fit.length, original.length);
    for (const [i, {detailKey, ...record}] of fit.entries()) {
        const entry = original[i];
        assert.deepEqual(record, Object.fromEntries(required.filter(key => Object.hasOwn(entry, key))
            .map(key => [key, entry[key]])), entry.name);
        let details = {};
        if (detailKey) {
            assert.match(detailKey, /^[0-9a-f]{16}$/);
            const prefix = detailKey[0];
            if (!detailGroups.has(prefix)) detailGroups.set(prefix, JSON.parse(read(`data/device-details/${prefix}.json`)));
            details = detailGroups.get(prefix)[detailKey];
            assert.ok(details, entry.name);
        }
        assert.deepEqual({...details, ...record}, entry, entry.name);
    }
    assert.ok(gzipSync(compact).length < gzipSync(source).length / 3);
    assert.doesNotMatch(read('index.html'), /src="deviceList\.js"/);
});

test('the sizer registers its BootstrapVue controls and leaves the calculator bundle unchanged', () => {
    const read = file => readFileSync(join(__dirname, '..', file), 'utf8');
    const page = read('index.html');
    const entry = read('scripts/bootstrap-vue-sizer/entry.mjs');
    assert.match(page, /src="js\/bootstrap-vue-sizer\.min\.js"/);
    assert.doesNotMatch(page, /src="js\/bootstrap-vue\.min\.js"/);
    assert.match(read('prediction/phases/index.html'), /src="\/js\/bootstrap-vue\.min\.js"/);
    for (const tag of new Set(Array.from(page.matchAll(/<(b-[a-z][\w-]*)\b/g), m => m[1]))) {
        if (tag === 'b-modal') assert.match(entry, /Vue\.use\(ModalPlugin\)/);
        else assert.ok(entry.includes(`"${tag}":`), `Missing ${tag} in the sizer bundle`);
    }
    assert.doesNotMatch(page, /<script[^>]*src=["'][^"']*googletagmanager/);
    assert.ok(gzipSync(read('js/bootstrap-vue-sizer.min.js')).length <
        gzipSync(read('js/bootstrap-vue.min.js')).length * 0.6);
});

test('parse numeric, decimal and slash-separated lengths without inventing missing values', () => {
    assert.deepEqual(parseLengths(150), [150]);
    assert.deepEqual(parseLengths(' 105 / 95 / 105 / 90.5 '), [90.5, 95, 105]);
    for (const invalid of [null, undefined, '', '?', 0, -1, NaN, '100 / ?', '100 // 120', '100x']) {
        assert.deepEqual(parseLengths(invalid), []);
    }
});

test('shorter or equal length fails in number and string forms', () => {
    for (const [outer, inner] of [[150, 100], ['150', '100'], [100, '100']]) {
        assert.equal(compareLengths(outer, inner).status, 'too-short');
    }
    assert.equal(compareLengths(100, '110 / 120').status, 'pass');
});

test('variant-dependent result contains only pairs that actually pass', () => {
    assert.deepEqual(compareLengths('120 / 130 / 140 / 150', '125 / 135'), {
        status: 'conditional',
        allowed: [{outer: 120, inner: 125}, {outer: 120, inner: 135}, {outer: 130, inner: 135}]
    });
});

test('missing data never counts as a confirmed fit', () => {
    assert.deepEqual(compareLengths(100, null), {status: 'missing', parentMissing: false, childMissing: true});
    assert.equal(fitStatus({pairs: 2, blocked: true, missing: true, conditional: true}), 'fail');
    assert.equal(fitStatus({pairs: 2, missing: true, conditional: true}), 'missing');
    assert.equal(fitStatus({pairs: 2, conditional: true}), 'conditional');
    assert.equal(fitStatus({pairs: 0}), 'incomplete');
    assert.equal(fitStatus({pairs: 1, incomplete: true}), 'incomplete');
    assert.equal(fitStatus({pairs: 2}), 'pass');
});

const {rankDeviceMatches, findDeviceIndex} = require('../js/neurotool-checks.js');

test('search ignores punctuation and ranks exact model matches first', () => {
    const names = ['Excelsior SL 10 Straight', 'Excelsior SL 10', 'Headway-17', 'SL 10'];
    const entries = names.map(name => ({data: {name}, text: name + ' (Microcatheter, Stryker)'}));
    for (const query of ['SL-10', 'sl 10', 'SL10', 'SL–10']) {
        assert.deepEqual(rankDeviceMatches(entries, query).map(item => item.data.name), [names[3], names[0], names[1]]);
    }
    assert.equal(rankDeviceMatches(entries, 'Headway 17')[0].data.name, 'Headway-17');
    assert.equal(rankDeviceMatches(entries, 'Stryker Headway 17')[0].data.name, 'Headway-17');
    assert.equal(rankDeviceMatches(entries, '-').length, 0);
    assert.equal(rankDeviceMatches(entries, 'SL10', 2, 1).length, 1);
});

test('old device links take precedence and normalised links must be unambiguous', () => {
    const devices = ['Excelsior SL 10', 'X-Pedion', 'X-pedion'].map(name => ({name}));
    assert.equal(findDeviceIndex(devices, ' Excelsior SL 10 '), 0);
    assert.equal(findDeviceIndex(devices, 'Excelsior SL-10'), 0);
    assert.equal(findDeviceIndex(devices, 'X-pedion'), 2);
    assert.equal(findDeviceIndex(devices, 'x pedion'), -1);
    assert.equal(findDeviceIndex(devices, 'missing'), -1);
});

const {similarDevices} = require('../js/neurotool-checks.js');

test('similar devices exclude the selected model and equivalent copies, but retain different models', () => {
    const selected = {name: 'Aristotle 24', manufacturer: 'Medtronic', type: 'Wire', maxod: 0.024, minid: 0};
    const duplicate = {...selected, name: ' ARISTOTLE-24 ', manufacturer: 'MEDTRONIC'};
    const alternative = {...selected, name: 'Other wire', maxod: 0.025};
    const outside = {...selected, name: 'Aristotle 18', maxod: 0.018};
    const differentType = {...selected, name: 'Other device', type: 'Catheter'};
    assert.deepEqual(similarDevices([selected, duplicate, alternative, outside, differentType], {...selected}), [alternative]);
    assert.deepEqual(similarDevices([selected, duplicate, outside], selected), []);
    assert.deepEqual(similarDevices([alternative], null), []);
});

test('similar devices preserve the existing diameter and category rules for all supported device types', () => {
    const inner = ['Microcatheter', 'Guide Catheter', 'Long Sheath', 'Catheter',
        'Intermediate Catheter', 'Balloon', 'Sheath'];
    const outer = ['Stent', 'Coil', 'Select Catheter', 'Wire', 'Stent Retriever', 'Protection Device'];
    for (const type of [...inner, ...outer, 'Liquid Embolic', 'Intrasaccular Device']) {
        const selected = {name:'Selected', manufacturer:'Maker', type, minid:0.05, maxod:0.06};
        const alternative = {...selected, name:'Alternative'};
        const differentType = {...alternative, type:'Other'};
        const outside = {...selected, name:'Outside diameter range', minid:0.09, maxod:0.09};
        const expected = inner.includes(type) || outer.includes(type) ? [alternative] : [alternative, outside];
        assert.deepEqual(similarDevices([selected, alternative, differentType, outside], {...selected}), expected, type);
        assert.deepEqual(similarDevices([selected], selected), [], type);
    }
});

test('Aristotle 24 returns no similar devices in the actual catalogue', () => {
    const compact = readFileSync(join(__dirname, '../js/device-fit.js'), 'utf8');
    const devices = JSON.parse(compact.match(/window\.NeuroToolCatalogue=(.*);/)[1]).devices;
    const selected = devices.find(device => device.name.trim() === 'Aristotle 24');
    assert.ok(selected);
    assert.deepEqual(similarDevices(devices, {...selected}), []);
    for (const device of devices) assert.ok(!similarDevices(devices, {...device}).includes(device), device.name);
});

const {listedIncompatibility, dmsoStatus, aneurysmInputIssue} = require('../js/neurotool-checks.js');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('named exclusions are symmetric and a shared third-device exclusion does not match', () => {
    const outer = {name: 'Outer-1'};
    const inner = {name: 'Inner 2'};
    assert.equal(listedIncompatibility(outer, {...inner, incompatibility: 'Other / Outer 1 / '}), true);
    assert.equal(listedIncompatibility({...outer, incompatibility: 'Inner-2'}, inner), true);
    assert.equal(listedIncompatibility({...outer, incompatibility: 'Third model'}, {...inner, incompatibility: 'Third model'}), false);
    assert.equal(listedIncompatibility(outer, {...inner, incompatibility: '/ /'}), false);
});

test('recorded incompatible and undocumented DMSO entries are distinct', () => {
    assert.equal(dmsoStatus('No'), 'no');
    assert.equal(dmsoStatus('Y'), 'yes');
    assert.equal(dmsoStatus(null), 'unknown');
    assert.equal(dmsoStatus('?'), 'unknown');
});

function newAneurysmScores() {
    const checks = require('../js/neurotool-checks.js');
    const ctx = {NeuroToolChecks: checks, NeuroToolAneurysmProjection: require("../js/aneurysm-projection.js"), get_var: (name, fields) => fields.find(field => field.name === name)};
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../scores.js'), 'utf8'), ctx);
    const score = ctx.aneurysm_risk;
    const set = values => {
        for (const [key, value] of Object.entries(values)) score.variables.find(v => v.name === key).selected = value;
    };
    const calculate = () => {
        score.calculate();
        return Object.fromEntries(score.results.map(result => [result.name, result.summary]));
    };
    return {score, set, calculate};
}

test('blank and partially answered aneurysm forms withhold each score independently', () => {
    const {score, set, calculate} = newAneurysmScores();
    score.selected = ['PHASES', 'ISUIA', 'UIATS'];
    const blank = calculate();
    for (const result of Object.values(blank)) assert.match(result, /^Complete these fields/);
    set({size: '5.5', site: 'ica', other_sah: 0});
    const partial = calculate();
    assert.match(partial.ISUIA, /^0%.*5-year risk/);
    assert.match(partial.PHASES, /^Complete these fields/);
    assert.match(partial.UIATS, /^Complete these fields/);
    set({Age: '55', ethnicity: 'american', hypertension: 0});
    const complete = calculate();
    assert.match(complete.PHASES, /^PHASES score 0.*5-year risk/);
    const phases = score.results.find(result => result.name === 'PHASES');
    assert.equal(phases.projection.length, 2);
    assert.ok(phases.projection.every(row => row.lifetime > row.tenYear));
    assert.equal(score.results.find(result => result.name === 'ISUIA').projection, undefined);
    assert.equal(aneurysmInputIssue('PHASES', score.variables), '');
});

test('invalid sizes and ages and unsupported PHASES sites or populations give no estimate', () => {
    const {set, calculate} = newAneurysmScores();
    set({size: '0', site: 'ica', other_sah: 0, Age: '55.5', ethnicity: 'american', hypertension: 0});
    assert.match(calculate().PHASES, /Aneurysm size.*Patient age/);
    assert.match(calculate().ISUIA, /^Complete these fields/);
    set({size: 6, Age: 55, ethnicity: 'other'});
    assert.match(calculate().PHASES, /^No PHASES estimate/);
    set({site: 'cavernous', ethnicity: 'american'});
    assert.match(calculate().PHASES, /not calculated/);
});

test('a fully answered UIATS form still calculates', () => {
    const {score, set, calculate} = newAneurysmScores();
    score.selected = ['UIATS'];
    const input = Object.fromEntries(score.variables.filter(field => field.score.split('/').includes('UIATS'))
        .map(field => [field.name, field.type === 'number' ? (field.name === 'Age' ? 55 : 6) : field.options.filter(Boolean).at(-1).value]));
    set(input);
    assert.match(calculate().UIATS, /intervention \d+ vs non-intervention \d+/);
});

const {rankOpenLumens} = require('../js/neurotool-checks.js');
const mm2Factor = Math.PI / 4 * 25.4 ** 2;
const pass = {pairs: 1};
const acceptsPacking = () => true;
const lumen = (name, minid, children, containerName = null, type = 'Catheter') => ({
    device: {name, type, minid}, containerName, children
});

test('open area subtracts individual areas, uses recorded shaft OD and does not use delivery clearance', () => {
    const children = [
        {type: 'Catheter', maxod: 0.04, maxod_cat: 0.042, recommendedParentId: 0.05},
        {type: 'Wire', maxod: 0.02}
    ];
    const [entry] = rankOpenLumens(pass, [lumen('Outer', 0.08, children)], (id, ods) => {
        assert.equal(id, 0.08);
        assert.deepEqual(ods, [0.042, 0.02]);
        return true;
    });
    const expected = mm2Factor * (0.08 ** 2 - 0.042 ** 2 - 0.02 ** 2);
    assert.ok(Math.abs(entry.areaMm2 - expected) < 1e-12);
    assert.ok(Math.abs(entry.openFraction - (0.08 ** 2 - 0.042 ** 2 - 0.02 ** 2) / 0.08 ** 2) < 1e-12);
});

test('nested lumens rank independently by area and do not double-count a nested wire', () => {
    const rows = [
        lumen('Outer', 0.08, [{type:'Catheter', maxod: 0.072}]),
        lumen('Inner', 0.068, [{type:'Wire', maxod: 0.02}], 'Outer')
    ];
    const result = rankOpenLumens(pass, rows, acceptsPacking);
    assert.deepEqual(result.map(x => x.name), ['Inner', 'Outer']);
    assert.equal(result[0].containerName, 'Outer');
    assert.ok(Math.abs(result[1].areaMm2 - mm2Factor * (0.08 ** 2 - 0.072 ** 2)) < 1e-12);
});

test('estimating an open lumen requires a passed assembly and a comparable, physically packable lumen', () => {
    const available = lumen('Outer', 0.08, [{type:'Wire', maxod:0.02}]);
    for (const summary of [{blocked:true, pairs:1}, {missing:true, pairs:1},
        {conditional:true, pairs:1}, {incomplete:true, pairs:1}, {pairs:0}]) {
        assert.deepEqual(rankOpenLumens(summary, [available], acceptsPacking), []);
    }
    const unusable = [
        lumen('No ID', 0, []), lumen('No shaft OD', 0.08, [{type:'Wire', recommendedParentId:0.03}]),
        lumen('Deployment diameter', 0.08, [{type:'Stent', maxod:0.02}]),
        lumen('Unranked type', 0.08, [], null, 'Microcatheter'),
        lumen('No space', 0.08, [{type:'Wire', maxod:0.08}])
    ];
    assert.deepEqual(rankOpenLumens(pass, unusable, acceptsPacking), []);
    assert.deepEqual(rankOpenLumens(pass, [available], () => false), []);
});

const {fitFootprint, packFit} = require('../js/neurotool-checks.js');
const d3 = require('../js/d3-hierarchy.min.js');

test('fit footprints use the same diameter rules and expose their basis for drawing', () => {
    assert.deepEqual(fitFootprint({maxod:0.035}), {diameter:0.035, basis:'outer-diameter'});
    assert.deepEqual(fitFootprint({maxod:0.0354, maxod_cat:0.0349}), {diameter:0.0349, basis:'catheter-profile'});
    assert.deepEqual(fitFootprint({maxod:0.035, maxod_cat:0.04, recommendedParentId:0.05}),
        {diameter:0.05-0.0001, basis:'delivery-clearance'});
    assert.equal(packFit(0.08, [{diameter:0}], d3), null);
    assert.equal(packFit(null, [{diameter:0.045}], d3), null);
});

test('the D3 layout preserves unequal footprints and centres the smallest enclosing circle on the lumen', () => {
    const children = [
        {id:'small', diameter:0.03, basis:'outer-diameter'},
        {id:'large', diameter:0.05, basis:'catheter-profile'}
    ];
    const result = packFit(0.085, children, d3);
    assert.equal(result.fits, true);
    assert.equal(result.lumenRadius, 0.085/2);
    const [large, small] = result.circles;
    assert.equal(large.id, 'large');
    assert.equal(large.basis, 'catheter-profile');
    assert.equal(large.radius, 0.025);
    assert.equal(small.radius, 0.015);
    assert.ok(Math.abs(Math.hypot(large.x-small.x, large.y-small.y) - 0.04) < 1e-12);
    for (const circle of result.circles) {
        assert.ok(Math.hypot(circle.x, circle.y) + circle.radius <= result.lumenRadius + 1e-12);
    }

    const failed = packFit(0.075, children, d3);
    assert.equal(failed.fits, false);
    assert.deepEqual(failed.circles, result.circles);
    assert.ok(failed.enclosingRadius > failed.lumenRadius);
});

test('D3 packing retains the existing diameter verdict and coordinates for three or more unequal devices', () => {
    const sizes = [0.022, 0.043, 0.051, 0.017];
    const children = sizes.map((diameter,index)=>({id:String(index),diameter,basis:'outer-diameter'}));
    const legacy = sizes.map((r,index)=>({id:String(index),r})).sort((a,b)=>b.r-a.r);
    d3.packSiblings(legacy);
    const enclosing = d3.packEnclose(legacy);
    const result = packFit(enclosing.r, children, d3);
    assert.equal(result.fits,true);
    assert.equal(packFit(enclosing.r - 1e-8, children, d3).fits,false);
    assert.deepEqual(result.circles.map(({id,x,y,radius})=>[id,x,y,radius]),
        legacy.map(({id,x,y,r})=>[id,(x-enclosing.x)/2,(y-enclosing.y)/2,r/2]));
});

const {angioReference, percentOfAngioReference, diagramLabelLayout, diagramProfile} = require('../js/neurotool-checks.js');

test('the 5 Fr diagnostic angiography benchmark uses the published 0.046 inch reference lumen', () => {
    const area = Math.PI / 4 * (angioReference.innerDiameter * 25.4) ** 2;
    assert.equal(angioReference.innerDiameter, 0.046);
    assert.equal(area.toFixed(2), "1.07");
    assert.ok(Math.abs(percentOfAngioReference(area) - 100) < 1e-12);
    assert.ok(Math.abs(percentOfAngioReference(area / 2) - 50) < 1e-12);
    assert.equal(percentOfAngioReference(-0.2), null);
});

test('delivery clearance stays in the fit check but only the measured shaft is drawn', () => {
    const catheter = {type:"Catheter", maxod:0.068, minid:0.055, recommendedParentId:0.07};
    assert.deepEqual(diagramProfile(catheter, 0.034, "outer-diameter"),
        {outerRadius:0.034, innerRadius:0.0275, wall:true, wire:false, notes:[]});
    const fit = fitFootprint(catheter);
    const failed = packFit(0.069, [fit], d3);
    assert.equal(failed.fits, false);
    assert.equal(packFit(0.07, [fit], d3).fits, true);
    const {radius, basis} = failed.circles[0];
    assert.ok(radius > 0.034);
    assert.deepEqual(diagramProfile(catheter, radius, basis),
        {outerRadius:0.034, innerRadius:0.0275, wall:true, wire:false, notes:[]});
    assert.equal(diagramProfile(catheter, 0.033, "delivery-clearance").outerRadius, null);
    assert.equal(diagramProfile({type:"Stent"}, 0.011, "delivery-clearance").outerRadius, null);
});

test('diagram keeps unknown lumens unfilled and draws wires as solid', () => {
    const catheter = {type:"Catheter", maxod:0.068, minid:0.055};
    assert.equal(diagramProfile({...catheter, minid:0.068}, 0.034, "outer-diameter").wall, false);
    const unknown = diagramProfile({...catheter, minid:0}, 0.034, "outer-diameter");
    assert.deepEqual(unknown, {outerRadius:0.034, innerRadius:null, wall:false, wire:false, notes:["Lumen not recorded"]});
    assert.equal(diagramProfile({type:"Wire", maxod:0.014, minid:0}, 0.007, "outer-diameter").wire, true);
});

test('labels on each side retain anchor order, have separated text slots and start on each outline', () => {
    const circles = [
        {id:'root',name:'Outer guide',x:0,y:0,radius:0.055,kind:'footprint'},
        {id:'lumen',x:0,y:0,radius:0.044,kind:'lumen'},
        {id:'inner',name:'Inner catheter',x:-0.015,y:0,radius:0.025,kind:'footprint'},
        {id:'wire',name:'Microwire',x:-0.015,y:0,radius:0.007,kind:'footprint'},
        {id:'support',name:'Support wire',x:0.02,y:0,radius:0.015,kind:'footprint'}
    ];
    const layout=diagramLabelLayout(circles);
    assert.equal(layout.labels.length,4);
    for (const side of ['left','right']) {
        const bank=layout.labels.filter(x=>x.side===side);
        assert.ok(bank.length);
        for (let i=0;i<bank.length;i++) {
            const label=bank[i];
            const c=circles.find(c=>c.id===label.id);
            const distance=Math.hypot(label.anchorX-(layout.tx+c.x*layout.scale),label.anchorY-(layout.ty+c.y*layout.scale));
            assert.ok(Math.abs(distance-c.radius*layout.scale)<1e-10);
            assert.ok(label.maxTextWidth>80);
            if (i){
                assert.ok(label.anchorY>bank[i-1].anchorY);
                assert.ok(label.y-bank[i-1].y>=44-1e-10);
            }
            const direction=side==='left'?-1:1;
            assert.ok(direction*(label.anchorX-(layout.tx+c.x*layout.scale))>=0);
            assert.ok(direction*(label.endX-label.elbowX)>0);
        }
    }
});

test('slightly off-centre nested devices share the two label banks without crossing the divider', () => {
    const layout=diagramLabelLayout([
        {id:'guide',name:'Guide',x:0,y:0,radius:.056,kind:'footprint'},
        {id:'aspiration',name:'Aspiration catheter',x:-.009,y:0,radius:.034,kind:'footprint'},
        {id:'micro',name:'Microcatheter',x:-.009,y:0,radius:.016,kind:'footprint'},
        {id:'wire',name:'Wire',x:-.009,y:0,radius:.007,kind:'footprint'},
        {id:'support',name:'Support wire',x:.034,y:0,radius:.007,kind:'footprint'}
    ]);
    const left=layout.labels.filter(x=>x.side==='left');
    const right=layout.labels.filter(x=>x.side==='right');
    assert.deepEqual([left.length,right.length],[3,2]);
    assert.ok(Math.max(...left.map(x=>x.anchorX))<Math.min(...right.map(x=>x.anchorX)));
    for (const bank of [left,right]) assert.ok(bank.at(-1).y-bank[0].y>=44*(bank.length-1));
});

test('well-separated device groups retain nearby labels instead of forcing an even split', () => {
    const layout=diagramLabelLayout([
        ...[.04,.028,.012].map((radius,i)=>({id:String(i),name:'Device '+i,x:-.18,y:0,radius,kind:'footprint'})),
        {id:'other',name:'Separate catheter',x:.18,y:0,radius:.04,kind:'footprint'}
    ]);
    assert.equal(layout.labels.filter(x=>x.side==='left').length,3);
    assert.equal(layout.labels.find(x=>x.id==='other').side,'right');
});

test('label canvas grows vertically if either bank needs more rows', () => {
    const circles=Array.from({length:10},(_,id)=>({id:String(id),name:'Device '+id,x:0,y:0,radius:.04-id*.003,kind:'footprint'}));
    const baseline=diagramLabelLayout(circles);
    assert.equal(baseline.labels.length,10);
    const more=Array.from({length:16},(_,id)=>({id:String(id),name:'Device '+id,x:0,y:0,radius:.05-id*.002,kind:'footprint'}));
    assert.ok(diagramLabelLayout(more).height>baseline.height);
    const annotated=diagramLabelLayout(circles.map(c => ({...c, notes:["Packing too wide", "Lumen not recorded"]})));
    assert.ok(annotated.height>baseline.height);
    assert.deepEqual(annotated.labels[0].notes,["Packing too wide", "Lumen not recorded"]);
});
