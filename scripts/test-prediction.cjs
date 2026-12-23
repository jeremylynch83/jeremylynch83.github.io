const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const checks = require('../js/neurotool-checks.js');

function engine() {
    const ctx = {NeuroToolChecks: checks, NeuroToolAneurysmProjection: require("../js/aneurysm-projection.js"), console: {log(){}}, get_var: (name, fields) => fields.find(x => x.name === name)};
    vm.createContext(ctx);
    vm.runInContext(read('scores.js'), ctx);
    return ctx;
}
const paths = [...read('sitemap.xml').matchAll(/<loc>https:\/\/www\.neurotool\.org(\/prediction\/[^<]*)<\/loc>/g)].map(m => m[1]);
function config(page) {
    return JSON.parse(page.match(/<script id="prediction-config" type="application\/json">(.*?)<\/script>/s)[1]);
}
test('every calculator and comparison has a distinct canonical route and static source links', () => {
    assert.equal(paths.length, 18);
    const titles = new Set();
    const keys = new Set();
    const directory = read('prediction/index.html');
    const existing = engine();
    for (const route of paths) {
        const html = read(route.slice(1)+'index.html');
        assert.ok(html.includes('href="https://www.neurotool.org'+route+'"'));
        const title = html.match(/<title>(.*?)<\/title>/)[1];
        assert.ok(!titles.has(title));
        titles.add(title);
        assert.match(html, /<meta name="description" content="[^"]+"/);
        assert.equal((html.match(/<h1>/g) || []).length, 1);
        if (route === '/prediction/') continue;
        if (route === '/prediction/mechanical-thrombectomy/') {
            assert.ok(directory.includes('href="'+route+'"'));
            assert.doesNotMatch(html, /Complete evidence library/);
            assert.match(html, /mt-evidence-engine.js/);
            continue;
        }
        assert.ok(directory.includes('href="'+route+'"'));
        assert.match(html, /Original publications/);
        assert.match(html, /https:\/\/(doi\.org|pubmed\.ncbi\.nlm\.nih\.gov)\//);
        const c = config(html);
        const model = existing[c.model];
        assert.ok(model);
        if (c.score) {
            assert.ok(model.types.some(t => t.value === c.score));
            assert.ok(!keys.has(c.score));
            keys.add(c.score);
        } else assert.ok(model.types.length > 1);
        assert.match(html, /src="\/scores\.js"/);
        assert.match(html, /src="\/js\/prediction\.js"/);
    }
    assert.equal(keys.size, 13);
    assert.ok(!directory.includes('late-stroke'));
    assert.ok(!directory.includes('/prediction/thrombectomy/'));
});
test('legacy URL mapping targets canonical comparison or calculator pages', () => {
    const old = read('calc.html');
    const redirects = JSON.parse(old.match(/var routes = (.*?);/)[1]);
    assert.equal(Object.keys(redirects).length, 5);
    for (const route of Object.values(redirects)) assert.ok(paths.includes(route));
    assert.match(old, /rel="canonical" href="https:\/\/www.neurotool\.org\/prediction\/"/);
    assert.ok(!read('sitemap.xml').includes('/calc.html'));
});
test('shared UI computes each complete single score identically to scores.js', () => {
    for (const route of paths.filter(route=>route !== '/prediction/' && route !== '/prediction/mechanical-thrombectomy/')) {
        const c = config(read(route.slice(1)+'index.html'));
        if (!c.score) continue;
        const base = engine();
        const model = base[c.model];
        model.selected = [c.score];
        // Cover several selections and both zero and nonzero option values.
        for (let j = 0; j < 4; j++) {
            let sample = model.variables.map(field =>
                !field.score.split("/").map(x=>x.trim()).includes(c.score) ? null :
                    field.options ? field.options[(j+1)%field.options.length].value :
                    field.name === 'normal' ? 5 : field.name === 'stenosis' ? 2 : field.name.toLowerCase()==='age' ? 55+j : 4+j
            );
            model.variables.forEach((v,i)=>v.selected=sample[i]);
            model.calculate();
            const expected = JSON.stringify(model.results.filter(x=>x.name===c.score));
            const actual = engine();
            actual.document={getElementById:()=>({textContent:JSON.stringify(c)})};
            actual.window=actual;
            actual.Vue=function(options){
                Object.assign(this,options.data);
                for (const [key, method] of Object.entries(options.methods)) this[key]=method.bind(this);
                for (const [key, method] of Object.entries(options.computed)) Object.defineProperty(this,key,{get:method.bind(this)});
            };
            vm.runInContext(read('js/prediction.js'),actual);
            const app=actual.predictionApp;
            app.score.variables.forEach((v,i)=>v.selected=sample[i]);
            assert.ok(app.fields.length>0, c.score);
            app.calculate();
            assert.equal(JSON.stringify(app.score.results),expected,c.score+' sample '+j);
            app.reset();
            assert.equal(app.showResults,false);
            assert.equal(app.score.results.length,0);
            assert.ok(app.score.variables.every(v=>v.selected===null));
            app.calculate();
            if (c.model!=='aneurysm_risk') {
                assert.equal(app.score.results.length,0,c.score+' blank');
                assert.ok(app.messages.length>0);
            }
        }
    }
});
test('combined workflows lead the directory, with every standalone score retained for discovery', () => {
    const index = read('prediction/index.html');
    const primary = index.match(/<section aria-labelledby="main-calculators">([\s\S]*?)<\/section>/);
    const individual = index.match(/<section class="prediction-individual" aria-labelledby="individual-calculators">([\s\S]*)<\/section><p class="text-muted small">/);
    assert.ok(primary && individual);
    assert.ok(primary.index < individual.index);
    const mainRoutes = Array.from(primary[1].matchAll(/class="prediction-primary-card" href="([^"]+)"/g), x => x[1]);
    assert.deepEqual(mainRoutes, [
        '/prediction/unruptured-aneurysm/',
        '/prediction/arteriovenous-malformation/',
        '/prediction/dural-arteriovenous-fistula/',
        '/prediction/mechanical-thrombectomy/'
    ]);
    const separate = paths.filter(p => p !== '/prediction/' && !mainRoutes.includes(p));
    assert.equal(separate.length, 13);
    const modelRoutes = {
        aneurysm_risk: '/prediction/unruptured-aneurysm/',
        avm_risk: '/prediction/arteriovenous-malformation/',
        avf_risk: '/prediction/dural-arteriovenous-fistula/'
    };
    for (const route of separate) {
        assert.ok(individual[1].includes('href="'+route+'"'), route);
        assert.ok(!primary[1].includes('href="'+route+'"'), route);
        const html = read(route.slice(1)+'index.html');
        const combined = modelRoutes[config(html).model];
        if (combined) {
            const backlink = html.indexOf('class="prediction-return"><a href="'+combined+'"');
            assert.ok(backlink >= 0 && backlink < html.indexOf('id="prediction-app"'), route);
        }
    }
    for (const route of mainRoutes.slice(0,3)) {
        const html = read(route.slice(1)+'index.html');
        assert.equal(config(html).score,null);
        assert.doesNotMatch(html,/class="prediction-return"/);
    }
});
