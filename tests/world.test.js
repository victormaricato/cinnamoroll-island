import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorld } from '../src/world.js';
import { createPip, createFriend } from '../src/character.js';
import { terrainHeight } from '../src/terrain.js';
import { QUESTS } from '../src/quests.js';
test('procedural world builds finite geometry, batches static art, and supplies reachable summit steps', () => {
  const oldDocument = globalThis.document;
  globalThis.document = {
    createElement() {
      return {
        width: 0,
        height: 0,
        getContext() {
          return { fillRect() {}, strokeRect() {}, fillText() {} };
        },
      };
    },
  };
  try {
    const scene = new THREE.Scene();
    const world = createWorld(scene);
    assert.ok(world.platforms.length >= 40);
    let meshes = 0;
    scene.traverse((o) => {
      assert.ok(o.position.toArray().every(Number.isFinite));
      if (o.isMesh) {
        meshes++;
        const pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.array.length; i++)
          assert.ok(Number.isFinite(pos.array[i]), 'finite geometry');
      }
    });
    assert.ok(meshes < 350, `static batching limits meshes: ${meshes}`);
    const reachable = new Set(world.platforms.filter((p) => p.y - terrainHeight(p.x, p.z) < 2.4));
    let changed = true;
    while (changed) {
      changed = false;
      for (const p of world.platforms) {
        if (reachable.has(p)) continue;
        for (const a of reachable)
          if (p.y - a.y <= 2.3 && Math.hypot(p.x - a.x, p.z - a.z) <= a.r + p.r + 2.5) {
            reachable.add(p);
            changed = true;
            break;
          }
      }
    }
    const summit = world.platforms.find((p) => p.x === -38 && p.z === -54);
    assert.ok(reachable.has(summit), 'summit connected by jumpable steps');
    for (const q of QUESTS) assert.ok(Number.isFinite(terrainHeight(q.npc[0], q.npc[2])));
    world.update(0.016, 1, new THREE.Vector3(), false);
    world.update(0.016, 2, new THREE.Vector3(), true);
  } finally {
    globalThis.document = oldDocument;
  }
});
test('Pip and five distinct friends animate with finite transforms', () => {
  const pip = createPip();
  for (const mode of [
    { grounded: true },
    { speed: 7, grounded: true },
    { gliding: true },
    { swimming: true, speed: 3 },
    { drying: true },
    { talking: true },
  ]) {
    pip.update(2, 0.016, mode);
    pip.root.traverse((o) =>
      assert.ok(
        [...o.position.toArray(), ...o.scale.toArray(), ...o.quaternion.toArray()].every(
          Number.isFinite,
        ),
      ),
    );
  }
  assert.equal(pip.glider.visible, false);
  pip.update(3, 0.016, { gliding: true });
  assert.equal(pip.glider.visible, true);
  for (let i = 0; i < 5; i++) assert.ok(createFriend(i).children.length > 10);
});
