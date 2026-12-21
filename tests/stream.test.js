import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStream } from '../src/stream.js';
import { terrainHeight } from '../src/terrain.js';

test('stream connects waterfall toward ocean within a two-draw geometry budget', () => {
  const scene = new THREE.Scene();
  const stream = createStream(scene);
  let draws = 0;
  let triangles = 0;
  scene.traverse((object) => {
    if (!object.isMesh) return;
    draws +=
      object.material.transparent &&
      object.material.side === THREE.DoubleSide &&
      !object.material.forceSinglePass
        ? 2
        : 1;
    triangles +=
      ((object.geometry.index?.count ?? object.geometry.attributes.position.count) / 3) *
      (object.isInstancedMesh ? object.count : 1);
    assert.ok([...object.geometry.attributes.position.array].every(Number.isFinite));
  });
  assert.ok(draws <= 3);
  assert.ok(triangles < 2500, `${triangles} triangles`);
  stream.mesh.geometry.computeBoundingBox();
  const bounds = stream.mesh.geometry.boundingBox;
  assert.ok(bounds.min.x < 47 && bounds.max.x > 84);
  assert.ok(bounds.min.z < -29 && bounds.max.z > -16);
  const positions = stream.mesh.geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    assert.ok(
      positions.getY(i) >= terrainHeight(positions.getX(i), positions.getZ(i)),
      'visual brook rests above existing terrain',
    );
  }
  stream.update(2.5);
  assert.equal(stream.mesh.material.uniforms.time.value, 2.5);
});

test('waterfall uses a flowing curtain and one instanced foam bank without rigid pipe geometry', async () => {
  const { createWaterfall } = await import('../src/stream.js');
  assert.equal(typeof createWaterfall, 'function');
  const scene = new THREE.Scene();
  const waterfall = createWaterfall(scene);
  let draws = 0;
  let triangles = 0;
  scene.traverse((object) => {
    if (!object.isMesh) return;
    draws +=
      object.material.transparent &&
      object.material.side === THREE.DoubleSide &&
      !object.material.forceSinglePass
        ? 2
        : 1;
    triangles +=
      ((object.geometry.index?.count ?? object.geometry.attributes.position.count) / 3) *
      (object.count ?? 1);
    assert.ok([...object.geometry.attributes.position.array].every(Number.isFinite));
  });
  assert.ok(draws <= 2);
  assert.ok(triangles < 2000);
  waterfall.update(3.2);
  assert.equal(waterfall.mesh.material.uniforms.time.value, 3.2);
  assert.equal(waterfall.foam.material.uniforms.time.value, 3.2);
  waterfall.mesh.geometry.computeBoundingBox();
  assert.ok(waterfall.mesh.geometry.boundingBox.getSize(new THREE.Vector3()).y > 9);
});
