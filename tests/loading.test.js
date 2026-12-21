import test from 'node:test';
import assert from 'node:assert/strict';
import { startLoading } from '../src/loading.js';
test('loading rotates local Portuguese tips, completes only on request and explains startup errors', () => {
  const nodes = new Map();
  const doc = {
    querySelector(s) {
      if (!nodes.has(s)) nodes.set(s, { textContent: '', hidden: false, append() {} });
      return nodes.get(s);
    },
    createElement() {
      return { textContent: '', onclick: null };
    },
  };
  let tick,
    cancelled = false;
  const listeners = new Map();
  const finish = startLoading({
    document: doc,
    schedule: (fn) => {
      tick = fn;
      return 1;
    },
    cancel: () => (cancelled = true),
    events: {
      addEventListener: (n, f) => listeners.set(n, f),
      removeEventListener: (n) => listeners.delete(n),
    },
  });
  tick();
  assert.match(doc.querySelector('#loading-tip').textContent, /orelhas|estrela|amigos/);
  assert.equal(doc.querySelector('#loading').hidden, false);
  finish();
  assert.equal(cancelled, true);
  assert.equal(doc.querySelector('#loading').hidden, true);
  const again = startLoading({
    document: doc,
    schedule: () => 1,
    cancel() {},
    events: {
      addEventListener: (n, f) => listeners.set(n, f),
      removeEventListener: (n) => listeners.delete(n),
    },
  });
  listeners.get('error')();
  assert.equal(doc.querySelector('#loading').hidden, false);
  assert.match(doc.querySelector('#loading h2').textContent, /Não foi possível/);
  again();
});
