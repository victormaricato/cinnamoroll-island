import test from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui.js';
import { freshState } from '../src/quests.js';
function fixture() {
  const nodes = new Map();
  globalThis.document = {
    querySelector: (s) => {
      if (!nodes.has(s))
        nodes.set(s, {
          textContent: '',
          innerHTML: '',
          hidden: false,
          style: {},
          setAttribute() {},
          classList: { add() {}, remove() {}, toggle() {} },
        });
      return nodes.get(s);
    },
  };
  return document.querySelector;
}
test('mobile notice area shows only one toast, entrance ribbon or dismissible tip at a time', () => {
  const $ = fixture(),
    ui = new UI(),
    state = freshState();
  ui.bindHints(state, () => {});
  assert.equal($('#hint').hidden, false);
  ui.location('Lago do Leite');
  assert.equal($('#hint').hidden, true);
  ui.toast('Uma estrela!');
  assert.equal($('#hint').hidden, true);
  assert.equal($('#location').hidden, true);
  ui.update(4);
  assert.equal($('#location').hidden, false);
  assert.equal($('#hint').hidden, true);
  ui.update(2);
  assert.equal($('#hint').hidden, false);
  $('#dismiss-hint').onclick();
  assert.ok(state.hints.includes('move'));
  assert.equal($('#hint').hidden, true);
  ui.update(10);
  assert.match($('#hint-text').textContent, /Olhe ao redor/);
});
