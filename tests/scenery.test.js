import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createGrass } from '../src/grass.js';
import { cloud } from '../src/art.js';
import { createTerrain } from '../src/terrain.js';

test('grass is spatially tiled, culled and quality/density controlled', () => {
  const scene = new THREE.Scene();
  const grass = createGrass(scene);
  assert.ok(scene.children.length > 8, 'spatial tiles allow frustum culling');
  assert.ok(scene.children.every((m) => m.frustumCulled));
  const count = () => scene.children.reduce((sum, m) => sum + m.count, 0);
  grass.setQuality('high');
  const high = count();
  grass.setQuality('low');
  assert.ok(count() < high * 0.55, 'low reduces actual submitted blades');
  grass.setDensity(0);
  assert.equal(count(), 0);
  assert.deepEqual(grass.getState(), {
    quality: 'low',
    density: 0,
    count: 0,
    tiles: scene.children.length,
  });
  grass.setDensity(1);
  grass.setQuality('ultra');
  assert.ok(count() >= high);
});

test('background cloud geometry stays below 700 triangles', () => {
  const scene = new THREE.Scene();
  const group = cloud(scene, 0, 20, 0, 1);
  assert.ok(group.children[0].geometry.index.count / 3 < 700);
});

test('terrain has quality LOD without changing collision heights', () => {
  const scene = new THREE.Scene();
  const terrain = createTerrain(scene);
  const high = terrain.geometry.index.count;
  assert.equal(typeof terrain.userData.setQuality, 'function');
  terrain.userData.setQuality('low');
  assert.ok(terrain.geometry.index.count < high / 2);
  terrain.userData.setQuality('high');
  assert.equal(terrain.geometry.index.count, high);
});

test('world low tier reduces actual scenery triangles and restores high geometry', async () => {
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
    const triangles = () => {
      let count = 0;
      scene.traverse((o) => {
        if (o.isMesh)
          count +=
            ((o.geometry.index?.count || o.geometry.attributes.position.count) / 3) *
            (o.isInstancedMesh ? o.count : 1);
      });
      return count;
    };
    let meshCount = 0;
    scene.traverse((o) => {
      if (o.isMesh) meshCount++;
    });
    assert.ok(meshCount < 220, `scenery uses shared color batches: ${meshCount}`);
    world.setQuality('high');
    const high = triangles();
    world.setQuality('low');
    assert.ok(triangles() < high * 0.4, `low ${triangles()} vs high ${high}`);
    world.setQuality('high');
    assert.equal(triangles(), high);
    assert.equal(world.sun.castShadow, true);
  } finally {
    globalThis.document = oldDocument;
  }
});

test('merged scenery retains indexed vertex reuse', async () => {
  const { createWorld } = await import('../src/world.js');
  const oldDocument = globalThis.document;
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ fillRect() {}, strokeRect() {}, fillText() {} }),
    }),
  };
  try {
    const scene = new THREE.Scene();
    createWorld(scene);
    let vertices = 0,
      corners = 0;
    scene.traverse((o) => {
      if (o.name === 'static-scenery-tile') {
        vertices += o.geometry.attributes.position.count;
        corners += o.geometry.index?.count || o.geometry.attributes.position.count;
      }
    });
    assert.ok(
      vertices < corners * 0.8,
      `${vertices} unique vertices / ${corners} triangle corners`,
    );
  } finally {
    globalThis.document = oldDocument;
  }
});

test('cinematic decoration preserves the original collision layout', async () => {
  const { readFileSync } = await import('node:fs');
  const { createWorld } = await import('../src/world.js');
  const baseline = JSON.parse(
    readFileSync(new URL('./fixtures/world-colliders.json', import.meta.url)),
  );
  const oldDocument = globalThis.document;
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ fillRect() {}, strokeRect() {}, fillText() {} }),
    }),
  };
  try {
    assert.deepEqual(createWorld(new THREE.Scene()).colliders, baseline);
  } finally {
    globalThis.document = oldDocument;
  }
});

test('terrain cloud shade follows wind time without another render pass', () => {
  const scene = new THREE.Scene();
  const terrain = createTerrain(scene);
  const shader = {
    uniforms: {},
    vertexShader: '#include <begin_vertex>',
    fragmentShader: '#include <color_fragment>',
  };
  terrain.material.onBeforeCompile(shader);
  assert.ok(shader.uniforms.cloudWindTime, 'cloud shade exposes its animation time');
  assert.match(shader.fragmentShader, /diffuseColor\.rgb\s*\*=.*cloudShade/);
  assert.match(shader.fragmentShader, /0\.08/, 'shade remains limited to eight percent');
  terrain.userData.updateWind(7.25);
  assert.equal(shader.uniforms.cloudWindTime.value, 7.25);
  assert.equal(scene.children.length, 1, 'cloud shade adds no draw call');
});
