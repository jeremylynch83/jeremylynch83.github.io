const assert = require('node:assert/strict');
const test = require('node:test');
const {parseLengths, compareLengths, fitStatus} = require('../js/neurotool-checks.js');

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
    const ctx = {NeuroToolChecks: checks, get_var: (name, fields) => fields.find(field => field.name === name)};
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
    assert.doesNotMatch(complete.PHASES + complete.ISUIA, /lifetime risk/);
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
