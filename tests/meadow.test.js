import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createGrass, isMeadowPlantingSpot, meadowPathDistance } from '../src/grass.js';
import { terrainHeight } from '../src/terrain.js';

test('meadow banks leave the cafe plaza, quest routes and pond clear', () => {
  for (const [x, z] of [
    [-7, 7],
    [0, 16],
    [-18, -9],
    [40, -10],
    [-10, -24],
    [22, 3],
  ]) {
    assert.equal(isMeadowPlantingSpot(x, z), false, `${x}, ${z} remains clear`);
  }
  assert.equal(meadowPathDistance(40, -10), 0);
  assert.equal(isMeadowPlantingSpot(46, -10), true);
  assert.equal(isMeadowPlantingSpot(46, -10, 7), false);
});

test('grass banks remain grounded and shared with a bounded geometry budget', () => {
  const scene = new THREE.Scene();
  const grass = createGrass(scene);
  grass.setQuality('ultra');
  const matrix = new THREE.Matrix4(),
    p = new THREE.Vector3();
  let count = 0,
    bankCount = 0;
  for (const mesh of scene.children) {
    assert.equal(mesh.geometry, scene.children[0].geometry);
    assert.equal(mesh.material, scene.children[0].material);
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      p.setFromMatrixPosition(matrix);
      assert.ok(Math.abs(p.y - terrainHeight(p.x, p.z)) < 0.00001);
      assert.ok(isMeadowPlantingSpot(p.x, p.z, 1.9));
      if (meadowPathDistance(p.x, p.z) < 7) bankCount++;
      count++;
    }
  }
  assert.ok(count <= 9500, `${count} blades preserves the grass budget`);
  assert.ok(bankCount > count * 0.45, 'visible route banks get the majority of planting');
  assert.ok(count > 7000, 'lushness comes from clustered real geometry');
});
