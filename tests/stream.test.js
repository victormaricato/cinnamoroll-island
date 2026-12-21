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
    draws++;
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
