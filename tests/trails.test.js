import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createTrails } from '../src/trails.js';

test('movement trails emit for actual movement, clear on expiry, and retain fixed buffers', () => {
  const scene = new THREE.Scene();
  const trail = createTrails(scene);
  const player = { x: 0, y: 1, z: 0, grounded: true, gliding: false, swimming: false };
  trail.update(0.016, 0, player);
  assert.equal(trail.getState().particles, 0);
  const array = trail.points.geometry.attributes.position.array;
  for (let i = 1; i < 30; i++) {
    player.x += 0.1;
    trail.update(0.016, i * 0.016, player);
  }
  assert.ok(trail.getState().particles > 0, 'running dust');
  assert.strictEqual(trail.points.geometry.attributes.position.array, array);
  player.grounded = false;
  player.gliding = true;
  for (let i = 30; i < 60; i++) {
    player.x += 0.1;
    trail.update(0.016, i * 0.016, player);
  }
  assert.ok(trail.getState().streaks > 0, 'gliding leaves short moving streaks');
  player.gliding = false;
  for (let i = 0; i < 200; i++) trail.update(0.016, 2 + i * 0.016, player);
  assert.equal(trail.getState().particles, 0);
  assert.equal(trail.getState().streaks, 0);
  assert.ok(array.length <= 192 * 3);
  trail.dispose();
  assert.equal(scene.children.length, 0);
});

test('water entry emits a ripple once and teleporting does not paint a trail across the map', () => {
  const trail = createTrails(new THREE.Scene());
  const player = { x: 0, y: 0.5, z: 0, swimming: false, grounded: false };
  trail.update(0.016, 0, player);
  player.swimming = true;
  trail.update(0.016, 0.016, player);
  assert.equal(trail.getState().ripples, 1);
  trail.update(0.016, 0.032, player);
  assert.equal(trail.getState().ripples, 1);
  player.x = 500;
  trail.update(0.016, 0.048, player);
  assert.ok(trail.getState().particles < 24);
  for (const object of [trail.points, trail.streaks, trail.rings]) {
    assert.equal(object.material.depthWrite, false);
    assert.ok([...object.geometry.attributes.position.array].every(Number.isFinite));
  }
  trail.dispose();
});

test('entry ripple sits above the real pond surface instead of disappearing below it', () => {
  const trail = createTrails(new THREE.Scene());
  const player = { x: 22, y: 0.5, z: 3, swimming: false, grounded: false };
  trail.update(0.016, 0, player);
  player.swimming = true;
  trail.update(0.016, 0.016, player);
  const matrix = new THREE.Matrix4();
  trail.rings.getMatrixAt(0, matrix);
  assert.ok(matrix.elements[13] > 0.65);
  trail.dispose();
});
