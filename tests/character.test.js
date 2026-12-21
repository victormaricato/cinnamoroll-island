import test from 'node:test';
import assert from 'node:assert/strict';
import { createCinnamoroll, createFriend } from '../src/character.js';

function meshes(root) {
  const result = [];
  root.traverse((object) => {
    if (object.isMesh) result.push(object);
  });
  return result;
}

test('hero fur, eyes, and ear folds carry distinct soft PBR surfaces within a geometry budget', () => {
  const hero = createCinnamoroll();
  const parts = meshes(hero.root);
  const fur = parts.filter(
    (part) => part.material.isMeshPhysicalMaterial && part.material.sheen > 0,
  );
  assert.ok(fur.length >= 8, 'fur uses a restrained fabric-like sheen');
  assert.ok(
    fur.some((part) => part.geometry.parameters.widthSegments >= 24),
    'round silhouette at portrait scale',
  );
  assert.ok(
    fur.every((part) => part.material.color.r > 0.88),
    'white fur stays readable',
  );
  const eyes = hero.head.children.filter((part) => part.name === 'eye');
  assert.ok(
    eyes.every((eye) => meshes(eye).some((part) => part.material.roughness < 0.25)),
    'glossy irises',
  );
  for (const ear of hero.ears) {
    const fold = ear.getObjectByName('inner-ear');
    assert.ok(fold?.material.map?.isDataTexture, 'small generated inner-ear gradient');
    assert.ok(fold.material.map.image.width <= 128);
    assert.ok(
      new Set(fold.material.map.image.data).size > 8,
      'actual gradient rather than a flat swatch',
    );
  }
  const triangles = parts.reduce(
    (sum, part) =>
      sum + (part.geometry.index?.count ?? part.geometry.attributes.position.count) / 3,
    0,
  );
  assert.ok(triangles < 16000, `hero budget: ${triangles}`);
});

test('contact shadow fades to transparent at its edges and does not write depth', () => {
  const hero = createCinnamoroll();
  const shadow = hero.root.getObjectByName('contact-shadow');
  assert.ok(shadow?.material.map?.isDataTexture);
  assert.equal(shadow.material.depthWrite, false);
  const { data, width } = shadow.material.map.image;
  assert.equal(data[3], 0);
  assert.ok(data[((width / 2) * width + width / 2) * 4 + 3] > 100);
});

test('five friends blink and sway without moving their world-space quest anchors', () => {
  for (let index = 0; index < 5; index++) {
    const friend = createFriend(index);
    const anchor = friend.position.clone();
    assert.equal(typeof friend.userData.animate, 'function');
    friend.userData.animate(0, 1 / 60);
    const ears = friend.children.filter((part) => part.name === 'friend-ear');
    const start = ears.map((ear) => ear.rotation.z);
    friend.userData.animate(1, 1 / 60);
    assert.ok(ears.some((ear, i) => ear.rotation.z !== start[i]));
    const eyes = friend.children.filter((part) => part.name === 'friend-eye');
    assert.equal(eyes.length, 2);
    friend.userData.animate(
      (Math.PI / 2 - index * 0.87) / 0.77 + (index > 1 ? (Math.PI * 2) / 0.77 : 0),
      1 / 60,
    );
    assert.ok(eyes.every((eye) => eye.scale.y < 0.15));
    assert.deepEqual(friend.position, anchor);
    friend.traverse((part) =>
      assert.ok(
        [...part.position.toArray(), ...part.scale.toArray(), ...part.quaternion.toArray()].every(
          Number.isFinite,
        ),
      ),
    );
  }
});

test('distant friends use one bounded draw while near portraits retain their original geometry', () => {
  for (let index = 0; index < 5; index++) {
    const friend = createFriend(index);
    const visible = () => {
      const parts = [];
      friend.traverseVisible((part) => {
        if (part.isMesh) parts.push(part);
      });
      return parts;
    };
    const detailed = visible().length;
    assert.ok(detailed > 10);
    assert.equal(typeof friend.userData.setDetail, 'function');
    friend.userData.setDetail(35, 'high');
    assert.equal(visible().length, 1, 'one draw for an unreadable distant face');
    const proxy = visible()[0];
    assert.ok(proxy.geometry.index.count / 3 < 1000, 'far silhouette under 1000 triangles');
    assert.ok(proxy.geometry.attributes.color, 'coat and face colors survive batching');
    friend.userData.animate(2, 0.016);
    friend.userData.setDetail(8, 'low');
    assert.equal(visible().length, detailed, 'close-up restores full face and accessories');
    friend.userData.setDetail(17, 'low');
    assert.equal(visible().length, 1, 'low tier switches detail earlier');
    friend.userData.setDetail(17, 'ultra');
    assert.equal(visible().length, detailed);
    friend.userData.setDetail(150, 'high');
    assert.equal(visible().length, 0, 'remote friends are spatially culled');
  }
});

test('static details inside animated character parts share draws without dropping portrait geometry', () => {
  assert.ok(
    meshes(createCinnamoroll().root).length <= 26,
    'hero details grouped into at most 26 draws',
  );
  for (const [index, maximum] of [
    [0, 20],
    [2, 16],
  ]) {
    const friend = createFriend(index);
    let count = 0;
    friend.traverseVisible((part) => {
      if (part.isMesh) count++;
    });
    assert.ok(count <= maximum, `friend ${index}: ${count} portrait draws`);
    const eyes = friend.children.filter((part) => part.name === 'friend-eye');
    assert.equal(eyes.length, 2, 'separate blink groups survive batching');
  }
});

test('swimming submerges the visual body and removes the floating contact disc without moving its anchor', () => {
  const hero = createCinnamoroll();
  hero.root.position.set(22, 0.5, 3);
  const anchor = hero.root.position.clone();
  hero.update(1, 0.016, { swimming: true, grounded: true });
  assert.ok(hero.body.position.y < -0.9, 'chest intersects the .65 waterline');
  assert.equal(hero.root.getObjectByName('contact-shadow').visible, false);
  assert.deepEqual(hero.root.position, anchor, 'physics and camera anchor are unchanged');
  hero.update(1, 0.016, { grounded: true });
  assert.ok(Math.abs(hero.body.position.y) < 0.1, 'leaving water restores standing pose');
  assert.equal(hero.root.getObjectByName('contact-shadow').visible, true);
});
