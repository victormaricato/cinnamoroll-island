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
