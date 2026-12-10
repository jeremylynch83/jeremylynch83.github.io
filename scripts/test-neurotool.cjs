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
