const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const projection = require('../js/aneurysm-projection.js');
const checks = require('../js/neurotool-checks.js');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');

// Independent numerical quadrature of h * exp(-h*t) * ONS survival(t).
// Source data read directly from the original 2023–2025 ONS workbook in Python.
// Cross-checks include the oldest supported ages and the open-ended tail.
const references = [
    [0.004, 18, "male", 0.007964175150, 0.048328451042],
    [0.004, 18, "female", 0.007975363551, 0.051234965792],
    [0.004, 55, "male", 0.007722465186, 0.021520346935],
    [0.004, 55, "female", 0.007816637643, 0.023801616795],
    [0.024, 40, "male", 0.046946667163, 0.178047111385],
    [0.024, 40, "female", 0.047140439650, 0.191666978596],
    [0.032, 65, "male", 0.058291646779, 0.114426128779],
    [0.032, 65, "female", 0.059811278907, 0.128236578528],
    [0.178, 80, "male", 0.234621047867, 0.270490110762],
    [0.178, 80, "female", 0.253999484325, 0.306393902240],
    [0.178, 99, "male", 0.071935603178, 0.072146911631],
    [0.178, 99, "female", 0.081592977727, 0.082098153310],
    [0.178, 100, "male", 0.066747610005, 0.066939136937],
    [0.178, 100, "female", 0.076269381610, 0.076733006746],
];

test('long-term estimates match independent ONS survival quadrature', () => {
    for (const [p, age, sex, tenYear, lifetime] of references) {
        const [row] = projection.project(p, age, sex);
        assert.ok(Math.abs(row.tenYear - tenYear) < 1e-10);
        assert.ok(Math.abs(row.lifetime - lifetime) < 1e-10);
    }
});

test('all PHASES probabilities and ages give bounded monotonic competing-risk projections', () => {
    for (const sex of ['male', 'female']) {
        for (let age = 18; age <= 100; age++) {
            let prior = 0;
            for (const p of [0, .004, .007, .009, .013, .017, .024, .032, .043, .053, .072, .178]) {
                const [r] = projection.project(p, age, sex);
                const five = projection.cumulativeIncidence(p, age, sex, 5);
                assert.ok(five <= p + 1e-12);
                assert.ok(r.tenYear >= five && r.lifetime >= r.tenYear && r.lifetime <= 1);
                assert.ok(r.lifetime >= prior);
                prior = r.lifetime;
                if (age < 100) {
                    const later = projection.project(p, age + 1, sex)[0];
                    assert.ok(later.lifetime <= r.lifetime + 1e-12);
                }
            }
        }
    }
});

test('invalid projections withheld; unknown sex returns both sexes rather than assuming one', () => {
    assert.deepEqual(projection.project(.024, 40).map(r => r.sex), ['male', 'female']);
    for (const age of [null, '', 17, 101, 55.5, '55', Infinity, NaN]) assert.equal(projection.project(.024, age), null);
    for (const p of [null, '', -1, 1, Infinity, NaN]) assert.equal(projection.project(p, 40), null);
    assert.equal(projection.project(.024, 40, 'unknown'), null);
    assert.equal(projection.cumulativeIncidence(.024, 40, 'male', -1), null);
    assert.equal(projection.cumulativeIncidence(.024, 40, 'male', 0), 0);
    assert.equal(projection.cumulativeIncidence(.024, 40, 'toString'), null);
});

function appFor(slug) {
    const html = read('prediction/' + slug + '/index.html');
    const c = JSON.parse(html.match(/<script id="prediction-config" type="application\/json">(.*?)<\/script>/s)[1]);
    const ctx = {NeuroToolChecks: checks, NeuroToolAneurysmProjection: projection, get_var: (name, fields) => fields.find(x => x.name === name)};
    ctx.document={getElementById:()=>({textContent:JSON.stringify(c)})};
    ctx.window=ctx;
    ctx.Vue=function(options){
        Object.assign(this,options.data);
        for (const [key, method] of Object.entries(options.methods)) this[key]=method.bind(this);
        for (const [key, method] of Object.entries(options.computed)) Object.defineProperty(this,key,{get:method.bind(this)});
    };
    vm.createContext(ctx);
    vm.runInContext(read('scores.js'), ctx);
    vm.runInContext(read('js/prediction.js'), ctx);
    return ctx.predictionApp;
}

test('both pages expose the same optional sex input and recalculate or withhold estimates correctly', () => {
    for (const slug of ['phases', 'unruptured-aneurysm']) {
        const app = appFor(slug);
        const set = values => {
            for (const [key, value] of Object.entries(values)) app.score.variables.find(v => v.name === key).selected = value;
        };
        const result = () => app.score.results.find(r => r.name === 'PHASES');
        app.calculate();
        assert.equal(result().projection, null);
        set({size: 5, site: 'ica', ethnicity: 'american', hypertension: 0, Age: '55', other_sah: 0});
        app.calculate();
        assert.match(result().summary, /^PHASES score 0\. 0\.4%/);
        assert.equal(result().projection.length, 2);
        assert.equal(result().projection[0].lifetime.toFixed(5),'0.02152');
        assert.equal(result().projection[1].lifetime.toFixed(5),'0.02380');
        const summary = result().summary;
        set({projection_sex:'female'});
        app.change();
        assert.equal(result().summary, summary);
        assert.equal(result().projection.length, 1);
        assert.equal(result().projection[0].sex, 'female');
        set({Age: '100'});
        app.change();
        assert.ok(result().projection[0].lifetime > 0);
        set({Age: '101'});
        app.change();
        assert.equal(result().projection, null);
        assert.equal(result().projectionUnavailable, true);
        set({Age: '55',site:'cavernous'});
        app.change();
        assert.equal(result().projection, null);
        assert.equal(result().projectionUnavailable, false);
        set({site:'ica',ethnicity:'other'});
        app.change();
        assert.equal(result().projection, null);
        app.reset();
        assert.equal(app.score.results.length,0);
        assert.equal(app.score.variables.find(v=>v.name==='projection_sex').selected,null);
    }
});

test('projection code and assumptions are shown only on the combined and PHASES pages', () => {
    for (const slug of fs.readdirSync(path.join(__dirname,'../prediction')).filter(x => x !== 'index.html')) {
        const html = read('prediction/' + slug + '/index.html');
        if (['phases','unruptured-aneurysm'].includes(slug)) {
            assert.match(html,/src="\/js\/aneurysm-projection\.js"/);
            assert.match(html,/Illustrative long-term rupture risk \(not validated\)/);
            assert.match(html,/https:\/\/www\.ons\.gov\.uk\/peoplepopulationandcommunity/);
        } else {
            assert.doesNotMatch(html,/aneurysm-projection\.js|Illustrative long-term rupture risk/);
        }
    }
});
