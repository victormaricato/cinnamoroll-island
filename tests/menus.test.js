import test from 'node:test';
import assert from 'node:assert/strict';
import { Menus } from '../src/menus.js';
import { freshState } from '../src/quests.js';
function fixture() {
  const nodes = new Map(),
    events = {},
    tabs = ['journal', 'settings', 'help'].map((name) => element(name));
  function element(id) {
    return {
      id,
      hidden: true,
      disabled: false,
      checked: false,
      textContent: '',
      innerHTML: '',
      value: '',
      inert: false,
      dataset: { tab: id },
      attributes: {},
      classList: { toggle() {} },
      setAttribute(k, v) {
        this.attributes[k] = v;
      },
      focus() {
        document.activeElement = this;
      },
      querySelector() {
        return get('#button-' + id);
      },
      querySelectorAll() {
        return [get('#button-' + id)];
      },
      getClientRects() {
        return [1];
      },
      closest() {
        return this;
      },
    };
  }
  function get(id) {
    if (!nodes.has(id)) nodes.set(id, element(id));
    return nodes.get(id);
  }
  globalThis.document = {
    activeElement: get('#start'),
    querySelector: get,
    querySelectorAll: (s) => (s === '[data-tab]' ? tabs : []),
    addEventListener: (n, fn) => {
      events[n] = fn;
    },
  };
  let playing = false,
    paused = false,
    starts = 0,
    saves = 0;
  const state = freshState();
  const menus = new Menus({
    getState: () => ({ state, playing, saved: null }),
    start: () => {
      playing = true;
      starts++;
    },
    setPaused: (v) => {
      paused = v;
    },
    save: () => saves++,
    audio: { sfx() {} },
    clear() {},
    exit() {
      playing = false;
    },
  });
  return {
    menus,
    state,
    get,
    tabs,
    events,
    setPlaying: () => (playing = true),
    read: () => ({ playing, paused, starts, saves }),
  };
}
test('nested guide restores diary, traps focus and only resumes after last modal closes', () => {
  const f = fixture();
  f.setPlaying();
  f.menus.open('pause');
  assert.equal(f.read().paused, true);
  f.menus.open('help');
  assert.equal(f.get('#pause').hidden, true);
  assert.equal(f.get('#help').hidden, false);
  assert.equal(f.get('#hud').inert, true);
  f.menus.close();
  assert.equal(f.get('#pause').hidden, false);
  assert.equal(f.read().paused, true);
  f.menus.close();
  assert.equal(f.read().paused, false);
  assert.equal(f.get('#hud').inert, false);
});
test('three intro cards defer actual play, persist completion and do not replay', () => {
  const f = fixture();
  f.menus.begin();
  assert.equal(f.read().starts, 0);
  assert.equal(f.get('#intro').hidden, false);
  f.get('#intro-next').onclick();
  assert.match(f.get('#intro-count').textContent, /2/);
  f.get('#intro-next').onclick();
  assert.match(f.get('#intro-count').textContent, /3/);
  f.get('#intro-next').onclick();
  assert.equal(f.state.introSeen, true);
  assert.equal(f.read().saves, 1);
  assert.equal(f.read().starts, 1);
  f.menus.begin();
  assert.equal(f.read().starts, 2);
  assert.equal(f.get('#intro').hidden, true);
});
test('title settings preserve adventure position and hide unavailable recovery actions', () => {
  const f = fixture();
  f.state.position = { x: 17, y: 2, z: 22 };
  f.menus.open('settings');
  assert.equal(f.get('#settings-panel').hidden, false);
  assert.equal(f.get('#recover').hidden, true);
  assert.equal(f.get('#resume').textContent, 'Voltar ao título');
  assert.deepEqual(f.state.position, { x: 17, y: 2, z: 22 });
});
test('journal tabs support arrow keyboard navigation', () => {
  const f = fixture();
  f.setPlaying();
  f.menus.open('pause');
  f.tabs[0].focus();
  let prevented = false;
  f.events.keydown({
    code: 'ArrowRight',
    target: f.tabs[0],
    preventDefault() {
      prevented = true;
    },
    stopImmediatePropagation() {},
  });
  assert.equal(f.get('#settings-panel').hidden, false);
  assert.equal(prevented, true);
  assert.equal(document.activeElement, f.tabs[1]);
});

test('Escape cannot dismiss the finale into a frozen world without its continue action', () => {
  const f = fixture();
  f.setPlaying();
  f.menus.open('finale');
  f.events.keydown({ code: 'Escape', preventDefault() {}, stopImmediatePropagation() {} });
  assert.equal(f.get('#finale').hidden, false);
  assert.equal(f.menus.active, true);
});
