import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWater } from '../src/water.js';

function makeRenderer(throws = false) {
  const previous = { name: 'main-target' };
  return {
    target: previous,
    shadowMap: { autoUpdate: true, needsUpdate: false },
    xr: { enabled: false },
    calls: [],
    getRenderTarget() {
      return this.target;
    },
    setRenderTarget(target) {
      this.target = target;
    },
    getDrawingBufferSize(out) {
      return out.set(1440, 900);
    },
    render(scene, camera) {
      this.calls.push({
        target: this.target,
        camera,
        shadowNeedsUpdate: this.shadowMap.needsUpdate,
      });
      this.shadowMap.needsUpdate = false;
      assert.equal(
        scene.getObjectByName('cinematic-water').visible,
        false,
        'water is absent from its own sampled targets',
      );
      if (throws) throw new Error('capture failed');
    },
  };
}

test('water quality controls real geometry and offscreen buffer allocation', () => {
  const water = createWater(new THREE.Scene());
  water.setQuality('high');
  const high = water.mesh.geometry.index.count;
  assert.equal(water.getState().reflectionSize, 384);
  water.setQuality('low');
  assert.ok(water.mesh.geometry.index.count < high / 3);
  assert.equal(water.getState().reflectionSize, 0);
  water.setQuality('ultra');
  assert.equal(water.getState().reflectionSize, 512);
  water.setWaves(0.25);
  assert.equal(water.mesh.material.uniforms.waveStrength.value, 0.25);
  water.dispose();
});

test('offscreen captures throttle, avoid feedback and restore renderer state', () => {
  const scene = new THREE.Scene();
  const water = createWater(scene);
  const renderer = makeRenderer();
  const camera = new THREE.PerspectiveCamera(50, 1.6, 0.1, 500);
  camera.position.set(22, 5, 15);
  camera.lookAt(22, 0.65, 3);
  camera.updateMatrixWorld();
  const previous = renderer.target;
  water.update(1, new THREE.Vector3(22, 1, 3));
  water.render(renderer, scene, camera);
  assert.equal(renderer.calls.length, 2);
  assert.equal(renderer.target, previous);
  assert.equal(renderer.shadowMap.autoUpdate, true);
  assert.equal(water.mesh.visible, true);
  water.render(renderer, scene, camera);
  assert.equal(renderer.calls.length, 2, 'same animation time cannot trigger another capture');
  water.setQuality('low');
  water.update(2);
  water.render(renderer, scene, camera);
  assert.equal(renderer.calls.length, 2, 'low quality never renders offscreen');
  water.dispose();
});

test('capture exceptions restore target and visible water, distant views skip captures', () => {
  const scene = new THREE.Scene();
  const water = createWater(scene);
  const renderer = makeRenderer(true);
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(22, 5, 15);
  camera.lookAt(22, 0, 3);
  camera.updateMatrixWorld();
  const previous = renderer.target;
  water.update(1);
  assert.throws(() => water.render(renderer, scene, camera), /capture failed/);
  assert.equal(renderer.target, previous);
  assert.equal(water.mesh.visible, true);
  assert.equal(renderer.shadowMap.autoUpdate, true);
  camera.position.y = 70;
  water.update(2);
  assert.doesNotThrow(() => water.render(renderer, scene, camera));
  water.dispose();
});

test('underwater camera keeps the surface translucent on every quality tier', () => {
  const scene = new THREE.Scene();
  const water = createWater(scene);
  const renderer = makeRenderer();
  const camera = new THREE.PerspectiveCamera();
  for (const quality of ['high', 'low']) {
    water.setQuality(quality);
    camera.position.set(22, 0.12, 3);
    water.render(renderer, scene, camera);
    assert.ok(
      water.mesh.material.uniforms.surfaceOpacity.value < 0.2,
      'swimming hero remains readable through underside',
    );
    camera.position.y = 70;
    water.render(renderer, scene, camera);
    assert.equal(
      water.mesh.material.uniforms.surfaceOpacity.value,
      1,
      'above-water opacity is restored even when captures are skipped',
    );
  }
  water.dispose();
});

test('refraction capture uses the current camera transform after movement', () => {
  const scene = new THREE.Scene();
  const water = createWater(scene);
  const renderer = makeRenderer();
  const camera = new THREE.PerspectiveCamera(50, 1.6, 0.1, 500);
  camera.position.set(22, 5, 15);
  camera.lookAt(22, 0.65, 3);
  camera.updateMatrixWorld();
  camera.position.x += 3;
  const currentCamera = camera.clone();
  currentCamera.updateMatrixWorld();
  const expected = new THREE.Matrix4()
    .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
    .multiply(currentCamera.projectionMatrix)
    .multiply(currentCamera.matrixWorldInverse);
  water.update(1);
  water.render(renderer, scene, camera);
  assert.deepEqual(water.mesh.material.uniforms.refractionMatrix.value.elements, expected.elements);
  water.dispose();
});

test('pond habitat stays submerged with instanced geometry and a bounded draw budget', () => {
  const scene = new THREE.Scene();
  const water = createWater(scene);
  const habitat = scene.getObjectByName('pond-habitat');
  assert.ok(habitat, 'pond has a real underwater habitat');
  let draws = 0;
  let triangles = 0;
  habitat.traverse((object) => {
    if (!object.isMesh && !object.isPoints) return;
    draws++;
    const positions = object.geometry.attributes.position;
    assert.ok([...positions.array].every(Number.isFinite));
    if (object.isMesh)
      triangles += ((object.geometry.index?.count ?? positions.count) / 3) * (object.count ?? 1);
  });
  assert.ok(draws <= 4, `${draws} habitat draws`);
  assert.ok(triangles < 4000, `${triangles} habitat triangles`);
  const plants = habitat.getObjectByName('pond-plant-clusters');
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < plants.count; i++) {
    plants.getMatrixAt(i, matrix);
    assert.ok(matrix.elements[13] < 0.3, 'plants are anchored to submerged ground');
  }
  water.dispose();
  assert.equal(scene.getObjectByName('pond-habitat'), undefined);
});

test('water captures preserve scheduled shadow updates on success and failure', () => {
  for (const pending of [false, true]) {
    for (const throws of [false, true]) {
      const scene = new THREE.Scene();
      const water = createWater(scene);
      const renderer = makeRenderer(throws);
      renderer.shadowMap.needsUpdate = pending;
      const camera = new THREE.PerspectiveCamera(50, 1.6, 0.1, 500);
      camera.position.set(22, 5, 15);
      camera.lookAt(22, 0.65, 3);
      water.update(1);
      if (throws) assert.throws(() => water.render(renderer, scene, camera), /capture failed/);
      else water.render(renderer, scene, camera);
      assert.ok(
        renderer.calls.every((call) => call.shadowNeedsUpdate === false),
        'offscreen views do not consume or duplicate scheduled shadow rendering',
      );
      assert.equal(
        renderer.shadowMap.needsUpdate,
        pending,
        'main view keeps its original shadow schedule',
      );
      water.dispose();
    }
  }
});

test('the transparent two-sided water sheet renders in a single pass', () => {
  const water = createWater(new THREE.Scene());
  assert.equal(water.mesh.material.forceSinglePass, true);
  water.dispose();
});
