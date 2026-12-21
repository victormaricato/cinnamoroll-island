import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createAtmosphere } from '../src/atmosphere.js';
test('procedural drifting cloud layer adds bounded geometry without writing depth', () => {
  const scene = new THREE.Scene();
  const clouds = createAtmosphere(scene);
  const layer = scene.children[0];
  assert.ok(layer.geometry.index.count / 3 < 1000);
  assert.equal(layer.material.depthWrite, false);
  clouds.update(12);
  assert.equal(layer.material.uniforms.time.value, 12);
  clouds.update(14);
  assert.equal(layer.material.uniforms.time.value, 14);
  assert.equal(layer.material.transparent, true);
});

test('festival light follows summit elevation and finale, with bounded continuous blending', async () => {
  const { festivalDusk } = await import('../src/atmosphere.js');
  assert.equal(typeof festivalDusk, 'function');
  assert.equal(festivalDusk({ x: 0, y: 2, z: 16 }, false), 0);
  assert.equal(festivalDusk({ x: -38, y: 2, z: -45 }, false), 0);
  assert.equal(festivalDusk({ x: -38, y: 18, z: -54 }, true), 1);
  assert.equal(festivalDusk({ x: 22, y: 0.5, z: 3 }, true), 0);
  const near = festivalDusk({ x: -38, y: 15, z: -54 }, true);
  assert.ok(near > 0 && near < 1);
});

test('sky dusk tint updates without rebuilding geometry or adding passes', () => {
  const scene = new THREE.Scene();
  const sky = createAtmosphere(scene);
  const geometry = scene.children[0].geometry;
  sky.update(4, 1);
  assert.equal(scene.children[0].material.uniforms.dusk?.value, 1);
  sky.update(8, 0);
  assert.equal(scene.children[0].material.uniforms.dusk?.value, 0);
  assert.equal(scene.children[0].geometry, geometry);
  assert.equal(scene.children.length, 1);
});
