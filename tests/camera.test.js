import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FollowCamera } from '../src/camera.js';
import { terrainHeight } from '../src/terrain.js';

test('default follow framing gives Cinnamoroll readable detail while retaining headroom', () => {
  const camera = new THREE.PerspectiveCamera(48, 1440 / 900, 0.1, 650);
  const follow = new FollowCamera(camera);
  const p = { x: 0, y: terrainHeight(0, 16), z: 16 };
  follow.update(1 / 60, p, null, []);
  camera.updateMatrixWorld();
  const feet = new THREE.Vector3(p.x, p.y, p.z).project(camera);
  const ears = new THREE.Vector3(p.x, p.y + 3.2, p.z).project(camera);
  assert.ok((ears.y - feet.y) / 2 > 0.36, 'Cinnamoroll fills at least 36% of viewport height');
  assert.ok(ears.y < 0.8 && feet.y > -0.8, 'full silhouette has breathing room');
});

test('portrait follow keeps both gliding ears on screen at the default zoom', () => {
  const camera = new THREE.PerspectiveCamera(48, 390 / 844, 0.1, 650);
  const follow = new FollowCamera(camera);
  follow.update(1 / 60, { x: 0, y: 10, z: 0 }, null, []);
  camera.updateMatrixWorld();
  for (const side of [-1, 1]) {
    const tip = new THREE.Vector3(side * 3.15, 12.6, 0.35).project(camera);
    assert.ok(Math.abs(tip.x) < 0.94, `ear tip projects to ${tip.x}`);
  }
});

test('close framing supports a group midpoint and retains terrain and obstacle clearance', () => {
  const camera = new THREE.PerspectiveCamera(48, 1.6, 0.1, 650);
  const follow = new FollowCamera(camera);
  const p = { x: 0, y: terrainHeight(0, 16), z: 16 };
  follow.offset.set(-1, 0.15, -0.6);
  follow.zoom(-100);
  assert.ok(follow.distance >= 4 && follow.distance <= 4.5, 'close detail without clipping');
  follow.update(1 / 60, p, null, []);
  assert.equal(follow.target.x, -1);
  assert.equal(follow.target.z, 15.4);
  assert.ok(camera.position.y >= terrainHeight(camera.position.x, camera.position.z) + 2.2);
  follow.offset.set(0, 0, 0);
  follow.distance = 9;
  follow.pitch = 0.32;
  follow.snap();
  const obstacle = new THREE.Vector3(0, Math.sin(follow.pitch), Math.cos(follow.pitch))
    .multiplyScalar(6)
    .add(new THREE.Vector3(p.x, p.y + 1.5, p.z));
  follow.update(1 / 60, p, null, [{ ...obstacle, r: 1 }]);
  assert.ok(camera.position.distanceTo(follow.target) < 5, 'camera stops before obstacle');
});

test('underwater view stays above the pond bed near banks and fits portrait viewing', async () => {
  const { underwaterPosition } = await import('../src/camera.js');
  assert.equal(typeof underwaterPosition, 'function');
  for (const p of [
    { x: 22, z: 3 },
    { x: 32, z: 3 },
    { x: 22, z: 13 },
  ]) {
    for (const yaw of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      const c = underwaterPosition(p, yaw, 390 / 844, 12);
      assert.ok(c.y < 0.65, 'camera remains submerged');
      assert.ok(c.y > terrainHeight(c.x, c.z), 'camera clears the bed');
    }
  }
  const wide = underwaterPosition({ x: 22, z: 3 }, 0, 1.6, 0);
  const portrait = underwaterPosition({ x: 22, z: 3 }, 0, 390 / 844, 0);
  assert.ok(
    portrait.distanceTo(new THREE.Vector3(22, portrait.y, 3)) >
      wide.distanceTo(new THREE.Vector3(22, wide.y, 3)),
  );
});
