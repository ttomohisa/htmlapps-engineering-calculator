import test from 'node:test';
import assert from 'node:assert/strict';
import { harness } from './helpers/app-harness.mjs';

test('search finds every term in either language in any order, ranked by calculation name', () => {
  const h = harness();
  const search = (q, category) => Array.from(h.app.searchCalcs(q, category), c => c.id);
  for (const query of ['トルク rpm', 'ＲＰＭ　トルク', 'rpm torque', 'torque rpm']) {
    assert.equal(search(query)[0], 'power-torque-rpm');
  }
  assert.equal(search('温度換算')[0], 'convert-temperature');
  assert.deepEqual(search('rpm not-a-real-calculation'), []);
  assert.deepEqual(search('トルク rpm', 'unit'), []);
  assert.deepEqual(search('　'), search(''));
});

test('saving and sharing are opt-in disclosures below the formula; individual copy stays on each result', () => {
  const h = harness();
  h.open('power-torque-rpm');
  assert.ok(h.node('[data-copy-result="torque"]'));
  const share = h.node('#resultShare'), note = h.node('#noteSave');
  assert.equal(share?.tagName, 'DETAILS');
  assert.equal(note?.tagName, 'DETAILS');
  assert.equal(share.open, false);
  assert.equal(note.open, false);
  assert.ok(note.querySelector('#noteFilename'));
  assert.ok(share.querySelector('#shareButton'));
  const pane = h.node('.result-pane');
  assert.ok(pane.children.indexOf(h.node('.formula-box')) < pane.children.indexOf(share));
});

test('comparison snapshots A, tracks B, converts both results and the difference in the same unit', () => {
  const h = harness(new Map(), 'en');
  h.open('power-torque-rpm');
  assert.equal(h.node('#compareBox')?.open, false);
  h.node('#compareCapture').click();
  h.input('#field-rpm','1800');
  let text = h.node('#compareReadout').textContent;
  assert.match(text,/4\.7746 N·m/);
  assert.match(text,/3\.9789 N·m/);
  assert.match(text,/−0\.795775 N·m/);
  assert.match(text,/1500 rpm/);
  assert.match(text,/1800 rpm/);
  const unit = h.node('[data-result-unit="torque"]');
  unit.value = 'Nmm';
  unit.emit('change');
  text = h.node('#compareReadout').textContent;
  assert.match(text,/4,770 N·mm/);
  assert.match(text,/3,980 N·mm/);
  assert.match(text,/−795\.77 N·mm/);
  h.input('#field-rpm','');
  assert.equal(h.node('#compareCapture').disabled,true);
  assert.doesNotMatch(h.node('#compareReadout').textContent,/3,980/);
  h.input('#field-rpm','1800');
  assert.match(h.node('#compareReadout').textContent,/3,980/);
  const target = h.node('#field-target');
  target.value='power';
  target.emit('change');
  assert.match(h.node('#compareReadout').textContent,/same quantity/);
  h.open('convert-temperature');
  assert.equal(h.node('#compareClear').hidden,true);
  h.open('power-torque-rpm');
  assert.equal(h.node('#compareClear').hidden,false);
  h.node('#compareClear').click();
  assert.equal(h.node('#compareClear').hidden,true);
});

test('comparison never enters saved, shared, or reloaded calculation data', () => {
  const h = harness();
  const {calc,state} = h.open('convert-temperature',{value:'17'});
  h.node('#compareCapture').click();
  h.input('#field-value','42');
  assert.match(h.node('#compareReadout').textContent,/\+45°F/);
  assert.doesNotMatch(JSON.stringify(h.app.sharePayload(calc,state)), /"17"|compare/i);
  const reloaded=harness(h.storage);
  reloaded.open(calc.id);
  assert.equal(reloaded.node('#compareClear').hidden,true);
});

test('condition links from local HTML use the public app URL without disclosing local paths', () => {
  for (const [href, expected] of [
    ['file:///tmp/private/folder/engineering-calculator.html', 'https://ttomohisa.github.io/htmlapps-engineering-calculator/'],
    ['https://preview.example.test/app/?revision=2#home', 'https://preview.example.test/app/?revision=2'],
  ]) {
    const h = harness(new Map(), 'en', {href});
    const {calc,state} = h.open('power-torque-rpm',{rpm:'1350'});
    h.node('#shareButton').click();
    const url = new URL(h.copied[0]);
    const data = JSON.parse(Buffer.from(url.hash.slice('#share='.length), 'base64url').toString('utf8'));
    assert.deepEqual(data, JSON.parse(JSON.stringify(h.app.sharePayload(calc,state))));
    url.hash = '';
    assert.equal(url.href, expected);
  }
});
