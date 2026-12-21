import test from 'node:test';
import assert from 'node:assert/strict';
import {
  freshState,
  talkTo,
  collectStar,
  finishFestival,
  saveGame,
  loadGame,
} from '../src/quests.js';
import { stepMotion, jump } from '../src/physics.js';
test('five quests require introductions, stars are unique, and finale requires five', () => {
  const s = freshState();
  assert.equal(collectStar(s, 0), false);
  assert.equal(finishFestival(s), false);
  for (let i = 0; i < 5; i++) {
    assert.equal(talkTo(s, i), true);
    assert.equal(collectStar(s, i), true);
    assert.equal(collectStar(s, i), false);
  }
  assert.equal(s.stars.filter(Boolean).length, 5);
  assert.equal(s.glide, true);
  assert.equal(finishFestival(s), true);
});
test('safe save roundtrip rejects malformed data and handles unavailable storage', () => {
  let raw;
  const storage = {
    setItem(k, v) {
      raw = v;
    },
    getItem() {
      return raw;
    },
  };
  const s = freshState();
  talkTo(s, 0);
  collectStar(s, 0);
  s.position = { x: 4, y: 3, z: 8 };
  assert.equal(saveGame(s, storage), true);
  assert.deepEqual(loadGame(storage), s);
  raw = '{broken';
  assert.equal(loadGame(storage), null);
  raw = JSON.stringify({ version: 1, stars: 'bad' });
  assert.equal(loadGame(storage), null);
  assert.equal(
    saveGame(s, {
      setItem() {
        throw Error();
      },
    }),
    false,
  );
});
test('movement normalizes diagonals, jumps, flutters once, glides only when unlocked, and lands', () => {
  const a = { x: 0, y: 2, z: 0, vy: 0, grounded: true, fluttered: false };
  const b = { ...a };
  stepMotion(a, { x: 1, z: 0 }, 0.1, 2, false);
  stepMotion(b, { x: 1, z: 1 }, 0.1, 2, false);
  assert.ok(Math.abs(Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)) < 1e-8);
  assert.equal(jump(a), 'jump');
  assert.ok(a.vy > 0);
  assert.equal(jump(a), 'flutter');
  assert.equal(jump(a), null);
  a.y = 20;
  a.vy = -10;
  stepMotion(a, { x: 0, z: 0, glide: true }, 0.1, 2, false);
  assert.equal(a.gliding, false);
  stepMotion(a, { x: 0, z: 0, glide: true }, 0.1, 2, true);
  assert.equal(a.gliding, true);
  assert.ok(a.vy >= -3);
  for (let i = 0; i < 1000; i++) stepMotion(a, { x: 0, z: 0 }, 0.016, 2, true);
  assert.equal(a.y, 2);
  assert.equal(a.grounded, true);
});
test('future quests cannot be skipped and corrupt progression is rejected', () => {
  const s = freshState();
  assert.equal(talkTo(s, 4), false);
  assert.equal(s.talked[4], false);
  s.stars[3] = true;
  assert.equal(
    loadGame({
      getItem() {
        return JSON.stringify(s);
      },
    }),
    null,
  );
});
test('analog movement has gradual speed and updrafts require the ears', () => {
  const slow = { x: 0, y: 2, z: 0, vy: 0, grounded: true },
    fast = { ...slow };
  stepMotion(slow, { x: 0.25, z: 0 }, 0.1, 2, false);
  stepMotion(fast, { x: 1, z: 0 }, 0.1, 2, false);
  assert.equal(slow.x, fast.x * 0.25);
  const p = { x: 0, y: 2, z: 0, vy: 0, grounded: true };
  stepMotion(p, { x: 0, z: 0, updraft: true }, 0.1, 2, false);
  assert.equal(p.y, 2);
  stepMotion(p, { x: 0, z: 0, updraft: true }, 0.1, 2, true);
  assert.ok(p.y > 2);
});

test('platform support catches descents but never snaps an ascending player upward', async () => {
  const { platformGround } = await import('../src/physics.js');
  const platforms = [{ x: 0, z: 0, y: 10, r: 3 }];
  assert.equal(platformGround({ x: 0, z: 0, vy: -8 }, 10.2, 1, platforms), 10);
  assert.equal(platformGround({ x: 0, z: 0, vy: 7 }, 9.7, 1, platforms), 1);
  assert.equal(platformGround({ x: 4, z: 0, vy: -2 }, 10, 1, platforms), 1);
});

test('pond guidance leads to lift until high enough to glide to the star', async () => {
  const { pondWaypoint } = await import('../src/quests.js');
  assert.equal(pondWaypoint({ x: 12, y: 2, z: 12 }).label, 'Corrente de ar');
  assert.equal(pondWaypoint({ x: 13, y: 10, z: 6 }).label, 'Suba com a brisa');
  assert.equal(pondWaypoint({ x: 13, y: 17, z: 6 }), null);
  assert.equal(pondWaypoint({ x: 29, y: 10, z: 0 }), null);
  const p = { x: 13, y: 17, z: 6, vy: 0, grounded: false };
  const distance = Math.hypot(16, -6);
  for (let i = 0; i < Math.ceil(distance / 7 / 0.016); i++)
    stepMotion(p, { x: 16 / distance, z: -6 / distance, glide: true }, 0.016, -2, true);
  assert.ok(p.y > 10, 'glide from lift clears destination cloud');
});
