import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorld } from '../src/world.js';
import { createCinnamoroll, createFriend } from '../src/character.js';
import { terrainHeight } from '../src/terrain.js';
import { QUESTS, MAZE_ROUTE } from '../src/quests.js';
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
    for (let i = 1; i < MAZE_ROUTE.length; i++) {
      const a = MAZE_ROUTE[i - 1],
        b = MAZE_ROUTE[i];
      for (let t = 0; t <= 1; t += 0.025) {
        const x = a[0] + (b[0] - a[0]) * t,
          z = a[1] + (b[1] - a[1]) * t;
        assert.ok(
          world.colliders.every((c) => Math.hypot(x - c.x, z - c.z) > c.r + 0.38),
          'marked maze route clears real collisions',
        );
      }
    }
    for (const q of [QUESTS[2], QUESTS[3], QUESTS[4]]) {
      const destination = world.platforms.find((p) => p.x === q.star[0] && p.z === q.star[2]);
      assert.ok(reachable.has(destination), `${q.place} has a connected platform route`);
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
test('Cinnamoroll and five distinct friends animate with finite transforms', () => {
  const pip = createCinnamoroll();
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
  assert.ok(pip.ears.every((ear) => Math.abs(ear.rotation.z) < 0.25));
  pip.update(0, 0.016, { grounded: true });
  assert.ok(pip.ears.every((ear) => Math.abs(ear.rotation.z) > 0.5));
  const eyes = pip.head.children.filter((part) => part.name === 'eye');
  assert.equal(eyes.length, 2, 'each iris, pupil and glint blink together');
  pip.update(2.04, 0.016, { grounded: true });
  assert.ok(eyes.every((eye) => eye.scale.y < 0.15));
  pip.update(3, 0.016, { grounded: true });
  assert.ok(eyes.every((eye) => eye.scale.y === 1));
  for (let i = 0; i < 5; i++) assert.ok(createFriend(i).children.length > 10);
});

test('airborne presentation lifts Cinnamoroll into a pose and resets cleanly for play', () => {
  const pip = createCinnamoroll();
  pip.update(1, 0.016, { grounded: false, airborne: true });
  const body = pip.root.children[0];
  assert.ok(body.rotation.x < -0.1, 'airborne body leans into the breeze');
  assert.equal(pip.glider.visible, false, 'title pose does not open the gameplay glider');
  const airborneRotations = body.children.map((c) => c.rotation.clone());
  pip.update(1, 0.016, { grounded: true });
  assert.equal(body.rotation.x, 0, 'idle resets the airborne lean');
  assert.ok(
    body.children.filter((c, i) => Math.abs(c.rotation.x - airborneRotations[i].x) > 0.3).length >=
      4,
    'arms and feet have distinct airborne poses',
  );
});

test('grass uses tapered low-cost blades with a grounded base', async () => {
  const { createGrass } = await import('../src/grass.js');
  const scene = new THREE.Scene();
  createGrass(scene);
  const mesh = scene.children[0],
    positions = mesh.geometry.attributes.position;
  assert.ok(mesh.geometry.index.count / 3 <= 3, 'at most three triangles per blade');
  let top = -Infinity,
    topWidth = 0;
  for (let i = 0; i < positions.count; i++) top = Math.max(top, positions.getY(i));
  for (let i = 0; i < positions.count; i++) if (positions.getY(i) === top) topWidth++;
  assert.equal(topWidth, 1, 'single pointed tip');
  assert.ok(mesh.instanceColor, 'patches vary in color');
});
