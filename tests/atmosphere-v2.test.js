import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as atmosphere from '../src/atmosphere.js';
import { createWaterfall } from '../src/stream.js';

test('grotto shafts are depth-occluded, softly animated, and completely omitted on low quality', () => {
  assert.equal(typeof atmosphere.createLightShafts, 'function');
  const scene = new THREE.Scene();
  const shafts = atmosphere.createLightShafts(scene);
  assert.equal(shafts.group.children.length, 3);
  shafts.update(8.5);
  for (const shaft of shafts.group.children) {
    assert.equal(shaft.material.depthTest, true);
    assert.equal(shaft.material.depthWrite, false);
    assert.equal(shaft.material.forceSinglePass, true);
    assert.equal(shaft.material.uniforms.time.value, 8.5);
    assert.ok(shaft.geometry.index.count < 300);
  }
  shafts.setQuality('low');
  assert.equal(shafts.group.visible, false);
  shafts.setQuality('high');
  assert.equal(shafts.group.visible, true);
});

test('waterfall has layered parallax mist and a subtle rainbow inside its existing two draws', () => {
  const scene = new THREE.Scene();
  const waterfall = createWaterfall(scene);
  assert.equal(typeof waterfall.setQuality, 'function');
  assert.ok(
    !waterfall.foam.material.fragmentShader.includes('pow((arc-'),
    'avoid undefined pow on the inner edge of the arc',
  );
  const high = waterfall.foam.count;
  assert.ok(high >= 30, 'front and back mist layers accompany the contact foam');
  const matrix = new THREE.Matrix4(),
    depths = new Set();
  for (let i = 0; i < high; i++) {
    waterfall.foam.getMatrixAt(i, matrix);
    depths.add(Math.round(matrix.elements[14]));
  }
  assert.ok(depths.size >= 3, 'mist occupies distinct world-space depths');
  assert.equal(waterfall.foam.material.uniforms.rainbowStrength.value, 0.12);
  waterfall.setQuality('low');
  assert.ok(waterfall.foam.count <= high / 2);
  waterfall.setQuality('high');
  assert.equal(waterfall.foam.count, high);
  assert.equal(scene.children.filter((o) => o.isMesh).length, 2);
});

test('pond petals drift on the GPU and skip their draw on low quality', () => {
  assert.equal(typeof atmosphere.createPetals, 'function');
  const scene = new THREE.Scene();
  const petals = atmosphere.createPetals(scene);
  assert.equal(scene.children.length, 1);
  assert.ok(petals.points.geometry.attributes.position.count <= 48);
  petals.update(12);
  assert.equal(petals.points.material.uniforms.time.value, 12);
  petals.setQuality('low');
  assert.equal(petals.points.visible, false);
  petals.setQuality('high');
  assert.equal(petals.points.visible, true);
});

test('storybook groves add distinct pond willow, blossom, and ridge pine silhouettes', async () => {
  const art = await import('../src/art.js');
  assert.equal(typeof art.createStorybookGroves, 'function');
  const scene = new THREE.Scene();
  art.createStorybookGroves(scene);
  for (const name of ['pond-willows', 'pond-blossoms', 'ridge-pines']) {
    const grove = scene.getObjectByName(name);
    assert.ok(grove?.children.length > 1, name);
  }
  let meshes = 0;
  scene.traverse((o) => {
    if (!o.isMesh) return;
    meshes++;
    assert.ok([...o.geometry.attributes.position.array].every(Number.isFinite));
  });
  assert.ok(meshes < 150, 'decoration stays small before existing static batching');
});

test('distant horizon silhouettes retain more than twenty longitude segments on high quality', async () => {
  const { createWorld } = await import('../src/world.js');
  const oldDocument = globalThis.document;
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ fillRect() {}, strokeRect() {}, fillText() {} }),
    }),
  };
  try {
    const scene = new THREE.Scene(),
      world = createWorld(scene);
    world.setQuality('high');
    const horizon = scene.getObjectByName('layered-horizon');
    assert.ok(horizon.geometry.parameters.widthSegments >= 24);
    world.setQuality('low');
    assert.ok(horizon.geometry.parameters.widthSegments <= 12);
  } finally {
    globalThis.document = oldDocument;
  }
});

test('new grove trunks meet the original terrain instead of hovering above shore slopes', async () => {
  const { createStorybookGroves } = await import('../src/art.js');
  const scene = new THREE.Scene();
  createStorybookGroves(scene, () => -2);
  let trunks = 0;
  scene.traverse((object) => {
    if (object.geometry?.type !== 'CylinderGeometry') return;
    trunks++;
    const base = object.position.y - object.geometry.parameters.height / 2;
    assert.ok(Math.abs(base + 2) < 1e-6, `${object.parent.name} base ${base}`);
  });
  assert.equal(trunks, 11);
});

test('cloud silhouettes gain angular detail while staying within the original triangle budget', async () => {
  const { cloud } = await import('../src/art.js');
  const group = cloud(new THREE.Scene(), 0, 20, 0);
  const triangles = group.children[0].geometry.index.count / 3;
  assert.ok(triangles > 500 && triangles < 700, `${triangles} cloud triangles`);
});
