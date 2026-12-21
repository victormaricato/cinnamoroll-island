import test from 'node:test';
import assert from 'node:assert/strict';
import { adventureSummary, nextHint, INTRO_CARDS } from '../src/experience.js';
import { freshState, talkTo, collectStar } from '../src/quests.js';
test('saved summary follows the next actual mission, summit and completed festival', () => {
  const s = freshState();
  assert.match(adventureSummary(s), /Missão 1 de 5.*0\/5/);
  talkTo(s, 0);
  collectStar(s, 0);
  assert.match(adventureSummary(s), /Missão 2 de 5.*1\/5/);
  for (let i = 1; i < 5; i++) {
    talkTo(s, i);
    collectStar(s, i);
  }
  assert.match(adventureSummary(s), /Cume.*5\/5/);
  s.finale = true;
  assert.match(adventureSummary(s), /Festival aceso/);
});
test('contextual hints never repeat dismissed guidance and prioritize real interactions', () => {
  const s = freshState();
  s.hints = [];
  assert.equal(nextHint(s, { prompt: 'E · Falar com Mocha' }).id, 'interact');
  assert.equal(nextHint(s, { prompt: 'E · Recolher Estrela de Açúcar' }).id, 'collect');
  s.hints = ['move'];
  assert.equal(nextHint(s, {}).id, 'camera');
  s.glide = true;
  assert.equal(nextHint(s, {}).id, 'glide');
  s.hints = ['move', 'camera', 'jump', 'pause', 'interact', 'collect', 'glide'];
  assert.equal(nextHint(s, {}), null);
});
test('first adventure has three ordered story cards with festival, loss and friends', () => {
  assert.equal(INTRO_CARDS.length, 3);
  assert.match(INTRO_CARDS[0].text, /Festival das Estrelas/);
  assert.match(INTRO_CARDS[1].text, /cinco Estrelas de Açúcar/);
  assert.match(INTRO_CARDS[2].text, /Mocha/);
});
