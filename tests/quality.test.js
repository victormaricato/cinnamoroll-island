import test from 'node:test';
import assert from 'node:assert/strict';
import { qualityProfile, AdaptiveQuality } from '../src/quality.js';
import { freshState, saveGame, loadGame } from '../src/quests.js';
test('quality tiers enforce different GPU budgets and mobile pixel limits', () => {
  const low = qualityProfile('low', false, 3);
  const high = qualityProfile('high', false, 3);
  const ultra = qualityProfile('ultra', false, 3);
  assert.equal(low.shadowSize, 1024);
  assert.equal(low.shadowHz, 10);
  assert.equal(high.shadowHz, 20);
  assert.equal(ultra.shadowHz, 30);
  assert.equal(high.shadowSize, 2048);
  assert.ok(low.dpr < high.dpr);
  assert.equal(high.dpr, 1.5);
  assert.equal(ultra.dpr, 2);
  assert.equal(low.samples, 0);
  assert.equal(high.samples, 2);
  assert.equal(ultra.samples, 4);
  assert.equal(low.bloom, false);
  assert.equal(high.bloom, true);
  assert.equal(low.reflections, false);
  assert.equal(ultra.dof, true);
  assert.ok(qualityProfile('ultra', true, 3).dpr <= 1.5);
  assert.equal(qualityProfile('auto', true, 2).tier, 'low');
  assert.equal(qualityProfile('auto', false, 1, true).tier, 'low');
});
test('adaptive downgrade needs sustained slow frames and resets hidden-tab gaps', () => {
  const q = new AdaptiveQuality('ultra');
  for (let i = 0; i < 60; i++) assert.equal(q.sample(1 / 20), null);
  let changed;
  for (let i = 0; i < 200; i++) changed ||= q.sample(1 / 20);
  assert.equal(changed, 'high');
  assert.equal(q.sample(3), null);
  for (let i = 0; i < 60; i++) assert.equal(q.sample(1 / 60), null);
  q.reset('low');
  for (let i = 0; i < 400; i++) assert.equal(q.sample(1 / 15), null);
});
test('ultra persists through the existing save key without changing progression', () => {
  const s = freshState();
  s.settings.quality = 'ultra';
  let raw;
  const storage = {
    setItem(k, v) {
      raw = v;
    },
    getItem() {
      return raw;
    },
  };
  saveGame(s, storage);
  assert.deepEqual(loadGame(storage), s);
});

test('sustained severe foreground load still downgrades instead of clearing history', () => {
  const quality = new AdaptiveQuality('high');
  const changes = [];
  for (let i = 0; i < 60; i++) {
    const changed = quality.sample(0.3);
    if (changed) changes.push(changed);
  }
  assert.deepEqual(changes, ['low']);
});
