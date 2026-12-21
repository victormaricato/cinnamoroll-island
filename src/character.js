import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tube, material } from './art.js';

const portraitGeometry = new THREE.SphereGeometry(1, 28, 18);
const bodyGeometry = new THREE.SphereGeometry(1, 20, 14);
const detailGeometry = new THREE.SphereGeometry(1, 14, 10);
const furMaterials = new Map();
const distantGeometry = new THREE.SphereGeometry(1, 8, 6);
const distantDetailGeometry = new THREE.SphereGeometry(1, 6, 4);
const distantMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });

function friendSilhouette(index, coat, earCoat) {
  const pieces = [];
  const transform = new THREE.Object3D();
  const add = (color, x, y, z, sx, sy, sz, rotation = 0, detail = false) => {
    transform.position.set(x, y, z);
    transform.rotation.set(0, 0, rotation);
    transform.scale.set(sx, sy, sz);
    transform.updateMatrix();
    const geometry = (detail ? distantDetailGeometry : distantGeometry)
      .clone()
      .applyMatrix4(transform.matrix);
    const rgb = new THREE.Color(color);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    pieces.push(geometry);
  };
  add(coat, 0, 0.62, 0, 0.5, 0.58, 0.43);
  add(coat, 0, 1.35, 0, 0.72, 0.64, 0.58);
  for (const side of [-1, 1]) {
    add(earCoat, side * 0.9, 1.37, -0.02, 0.53, 0.19, 0.18, -side * 0.65);
    add(coat, side * 0.46, 0.72, 0.04, 0.16, 0.27, 0.18);
    add(coat, side * 0.24, 0.16, 0.1, 0.21, 0.18, 0.28);
    add(index === 1 ? '#71bddd' : '#8c6843', side * 0.26, 1.43, 0.51, 0.082, 0.117, 0.05, 0, true);
    if (index === 0) add('#f9d9e5', side * 0.57, 1.77, 0.28, 0.12, 0.12, 0.04, 0, true);
  }
  if (index === 4) add('#c8d7a7', 0, 1.93, -0.02, 0.45, 0.27, 0.42);
  const geometry = mergeGeometries(pieces);
  pieces.forEach((piece) => piece.dispose());
  const mesh = new THREE.Mesh(geometry, distantMaterial);
  mesh.name = 'distant-friend';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.visible = false;
  return mesh;
}

function batchStaticDetails(group) {
  const byMaterial = new Map();
  for (const mesh of group.children) {
    if (!mesh.isMesh) continue;
    if (!byMaterial.has(mesh.material)) byMaterial.set(mesh.material, []);
    byMaterial.get(mesh.material).push(mesh);
  }
  for (const [material, meshes] of byMaterial) {
    if (meshes.length < 2) continue;
    const pieces = meshes.map((mesh) => {
      mesh.updateMatrix();
      return mesh.geometry.clone().applyMatrix4(mesh.matrix);
    });
    const merged = new THREE.Mesh(mergeGeometries(pieces), material);
    merged.castShadow = meshes.some((mesh) => mesh.castShadow);
    merged.receiveShadow = meshes.some((mesh) => mesh.receiveShadow);
    pieces.forEach((piece) => piece.dispose());
    meshes.forEach((mesh) => group.remove(mesh));
    group.add(merged);
  }
}

function surface(color, options) {
  if (!options.sheen) return material(color, options);
  const key = color + JSON.stringify(options);
  if (!furMaterials.has(key))
    furMaterials.set(key, new THREE.MeshPhysicalMaterial({ color, ...options }));
  return furMaterials.get(key);
}

function ellipsoid(parent, color, x, y, z, sx, sy, sz, options = {}) {
  const geometry =
    Math.max(sx, sy) > 0.75
      ? portraitGeometry
      : Math.max(sx, sy) > 0.5
        ? bodyGeometry
        : detailGeometry;
  const mesh = new THREE.Mesh(geometry, surface(color, options));
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function generatedTexture(sample) {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      data.set(sample(x / (size - 1), y / (size - 1)), (y * size + x) * 4);
  const texture = new THREE.DataTexture(data, size, size);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const earGradient = generatedTexture((u, v) => {
  const rose = Math.pow(Math.sin(v * Math.PI), 1.5) * (0.35 + 0.65 * Math.sin(u * Math.PI));
  return [255, 244 - rose * 48, 248 - rose * 27, 255];
});
const contactGradient = generatedTexture((u, v) => {
  const radius = Math.hypot(u * 2 - 1, v * 2 - 1);
  return [255, 255, 255, Math.max(0, 1 - radius) ** 1.5 * 255];
});

// Cinnamoroll-inspired fan character: a small white puppy with very long floppy ears,
// big sky-blue eyes, rosy cheeks and a curly cinnamon-roll tail.
export function createCinnamoroll() {
  const root = new THREE.Group(),
    body = new THREE.Group();
  root.add(body);
  const white = '#ffffff',
    fur = {
      roughness: 0.78,
      metalness: 0,
      sheen: 0.28,
      sheenRoughness: 0.85,
      sheenColor: '#f5dce6',
    },
    blush = '#ffb1c4',
    iris = '#5ecaff',
    pupil = '#219bda';

  // Chubby little torso, short arms and stubby feet.
  ellipsoid(body, white, 0, 1.02, 0, 0.63, 0.8, 0.57, fur);
  const arms = [],
    legs = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.56, 1.22, 0.06);
    const paw = ellipsoid(arm, white, s * 0.1, -0.15, 0.06, 0.2, 0.34, 0.22, fur);
    paw.rotation.z = s * 0.32;
    body.add(arm);
    arms.push(arm);
    const foot = ellipsoid(body, white, s * 0.3, 0.24, 0.15, 0.27, 0.23, 0.37, fur);
    legs.push(foot);
  }

  // Curly cinnamon-roll tail: a flat spiral visible from behind.
  const tail = new THREE.Group();
  tail.position.set(0, 0.96, -0.58);
  body.add(tail);
  const spiral = [];
  for (let i = 0; i <= 48; i++) {
    const a = i * 0.38,
      r = 0.47 * (1 - i / 54);
    spiral.push([Math.cos(a) * r, Math.sin(a) * r, -0.03 - i * 0.006]);
  }
  tube(tail, white, spiral, 0.118);
  ellipsoid(tail, '#fff8fb', 0, 0, -0.08, 0.11, 0.11, 0.07, fur);

  // Huge round head.
  const head = new THREE.Group();
  head.position.y = 1.95;
  body.add(head);
  ellipsoid(head, white, 0, 0, 0, 1.15, 0.78, 0.84, fur);

  // Very long floppy ears (they become wings while gliding).
  const ears = [],
    eyes = [];
  for (const s of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(s * 0.82, 0.32, -0.04);
    const cap = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.28, 10, 24), surface(white, fur));
    // Narrow the root and round the tip into the soft curve in the reference.
    const vertices = cap.geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const u = (vertices.getY(i) + 0.94) / 1.88;
      vertices.setX(i, vertices.getX(i) * (0.72 + u * 0.56) + s * 0.16 * Math.sin(u * Math.PI));
    }
    cap.geometry.computeVertexNormals();
    cap.rotation.z = (-s * Math.PI) / 2;
    cap.position.x = s * 0.8;
    cap.castShadow = true;
    cap.receiveShadow = true;
    ear.add(cap);
    const fold = ellipsoid(ear, '#ffffff', s * 0.89, 0.015, 0.275, 0.62, 0.155, 0.045, {
      roughness: 0.93,
      map: earGradient,
    });
    fold.name = 'inner-ear';
    fold.castShadow = false;
    ear.rotation.z = -s * 0.92;
    ear.rotation.x = 0.06;
    head.add(ear);
    ears.push(ear);

    const eye = new THREE.Group();
    eye.name = 'eye';
    eye.position.set(s * 0.49, 0.03, 0.75);
    eye.rotation.y = s * 0.33;
    head.add(eye);
    eyes.push(eye);
    ellipsoid(eye, iris, 0, 0, 0, 0.125, 0.171, 0.045, { roughness: 0.18, metalness: 0.08 });
    ellipsoid(eye, pupil, 0, 0.028, 0.031, 0.092, 0.115, 0.021, {
      roughness: 0.13,
      metalness: 0.05,
    });
    ellipsoid(eye, white, -0.032, 0.08, 0.052, 0.027, 0.032, 0.009, { roughness: 0.15 });
    ellipsoid(eye, white, 0.033, -0.052, 0.047, 0.012, 0.015, 0.006, { roughness: 0.15 });
    // Rosy oval cheeks.
    const cheek = ellipsoid(head, blush, s * 0.69, -0.19, 0.633, 0.18, 0.09, 0.035, fur);
    cheek.rotation.y = s * 0.5;
    cheek.rotation.x = 0.31;
  }
  // Tiny pink nose and a little "w" smile.
  ellipsoid(head, '#ff9fb4', 0, -0.075, 0.835, 0.041, 0.028, 0.016, { roughness: 0.5 });
  tube(
    head,
    '#ae745e',
    [
      [-0.16, -0.14, 0.827],
      [-0.118, -0.198, 0.816],
      [0, -0.161, 0.827],
      [0.118, -0.198, 0.816],
      [0.16, -0.14, 0.827],
    ],
    0.019,
  );

  // Gentle wind sparkles around the spread ears while gliding.
  const glider = new THREE.Group();
  glider.position.y = 1.98;
  glider.visible = false;
  for (const s of [-1, 1]) {
    tube(
      glider,
      '#e6f6ff',
      [
        [s * 1.9, 0.1, 0.05],
        [s * 2.5, 0.02, -0.1],
        [s * 3.0, 0.14, -0.2],
      ],
      0.03,
    );
    for (let i = 0; i < 3; i++)
      ellipsoid(glider, '#ffffff', s * (1.7 + i * 0.42), -0.12 - i * 0.08, 0.1, 0.05, 0.05, 0.05, {
        emissive: '#d8f0ff',
        emissiveIntensity: 0.7,
        roughness: 0.4,
      });
  }
  batchStaticDetails(glider);
  batchStaticDetails(head);
  eyes.forEach(batchStaticDetails);
  root.add(glider);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.65, 1.65),
    new THREE.MeshBasicMaterial({
      color: '#687186',
      map: contactGradient,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );
  shadow.name = 'contact-shadow';
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  let land = 0,
    wasGround = true;
  return {
    root,
    body,
    head,
    ears,
    glider,
    update(t, dt, mode = {}) {
      const speed = mode.speed || 0;
      const moving = speed > 0.1;
      const cycle = t * (mode.swimming ? 8 : 12);
      if (mode.grounded && !wasGround) land = 0.25;
      wasGround = mode.grounded;
      land = Math.max(0, land - dt);
      body.scale.y = 1 + Math.sin(t * 2.5) * 0.018 - land * 0.6;
      body.scale.x = 1 + land * 0.35;
      body.scale.z = 1 + land * 0.2;
      const wind = Math.sin(t * 1.3) * 0.65 + Math.sin(t * 2.1) * 0.35;
      body.position.y = mode.swimming
        ? -1.05 + Math.sin(t * 3.2) * 0.055
        : mode.gliding
          ? 0.12 + Math.sin(t * 3.2) * 0.05
          : moving
            ? Math.abs(Math.sin(cycle)) * 0.1
            : Math.sin(t * 2) * 0.035;
      body.rotation.x = mode.airborne ? -0.16 : 0;
      body.rotation.z = mode.drying
        ? Math.sin(t * 45) * 0.14
        : mode.gliding
          ? Math.sin(t * 2.4) * 0.08
          : Math.sin(t * 2) * 0.025;
      head.rotation.y = Math.sin(t * 0.8) * 0.08;
      head.rotation.x =
        (mode.talking ? Math.sin(t * 7) * 0.08 : Math.sin(t * 1.4) * 0.025) +
        (mode.gliding ? 0.16 : 0);
      const blink = Math.sin(t * 0.77) > 0.995 ? 0.08 : 1;
      eyes.forEach((e) => (e.scale.y = blink));
      arms.forEach((a, i) => {
        a.rotation.x = mode.gliding
          ? -1.9
          : mode.airborne
            ? -0.65
            : moving
              ? Math.sin(cycle + i * Math.PI) * 0.6
              : Math.sin(t * 2 + i) * 0.08;
        a.rotation.z = mode.gliding ? (i ? -0.4 : 0.4) : mode.airborne ? (i ? 1 : -1) : 0;
      });
      legs.forEach(
        (l, i) =>
          (l.rotation.x = mode.airborne
            ? -0.55
            : moving
              ? Math.sin(cycle + i * Math.PI) * 0.45
              : 0),
      );
      tail.rotation.z = Math.sin(t * 2.8) * (mode.gliding ? 0.32 : 0.15) + wind * 0.035;
      tail.rotation.x = mode.gliding ? -0.5 : Math.sin(t * 2) * 0.09;
      ears.forEach((e, i) => {
        const s = i ? 1 : -1;
        let angle = -s * 0.92 + Math.sin(t * 2.4 + i) * 0.06;
        if (mode.gliding) angle = -s * (0.06 + Math.sin(t * 8 + i) * 0.17);
        else if (mode.airborne) angle = -s * (0.32 + Math.sin(t * 2.4) * 0.08);
        else if (mode.drying) angle = -s * 0.92 + Math.sin(t * 38 + i * 2) * 0.3;
        else if (moving) angle += Math.sin(cycle + i) * 0.07;
        e.rotation.z = angle;
        e.rotation.x = mode.gliding ? -0.12 + Math.sin(t * 8 + i) * 0.08 : 0.06 + wind * 0.025;
      });
      glider.visible = !!mode.gliding;
      shadow.visible = !mode.airborne && !mode.swimming && !mode.gliding;
      glider.rotation.z = Math.sin(t * 3) * 0.045;
      glider.position.y = 1.98 + body.position.y;
    },
  };
}

// Shared proportions keep the friends legible beside the hero; details follow the supplied art.
export function createFriend(index) {
  const coats = ['#d5a880', '#fffdf9', '#fff3cf', '#fff7d9', '#eac694'];
  const earCoats = ['#cf9f79', '#fffdf9', '#edd09d', '#f7edc8', '#dfb981'];
  const g = new THREE.Group();
  const coat = coats[index],
    earCoat = earCoats[index];
  const fur = { roughness: 0.82, sheen: 0.18, sheenRoughness: 0.9, sheenColor: '#ffe5d5' };
  const eyes = [],
    ears = [];
  ellipsoid(g, coat, 0, 0.62, 0, 0.5, 0.58, 0.43, fur);
  ellipsoid(g, index === 0 ? '#e4c2a0' : '#fff9ec', 0, 0.58, 0.34, 0.3, 0.34, 0.12, fur);
  ellipsoid(g, coat, 0, 1.35, 0, 0.72, 0.64, 0.58, fur);
  for (const s of [-1, 1]) {
    const ear = new THREE.Group();
    ear.name = 'friend-ear';
    ear.position.set(s * 0.56, 1.63, -0.02);
    const cap = new THREE.Mesh(
      new THREE.CapsuleGeometry(index === 2 ? 0.21 : 0.17, 0.66, 8, 16),
      surface(earCoat, fur),
    );
    cap.rotation.z = (-s * Math.PI) / 2;
    cap.position.x = s * 0.42;
    cap.castShadow = true;
    cap.receiveShadow = true;
    ear.add(cap);
    ear.rotation.z = -s * 0.65;
    g.add(ear);
    ears.push(ear);
    if (index === 2) {
      for (let n = 0; n < 5; n++) {
        const angle = (n / 5) * Math.PI * 2;
        ellipsoid(
          ear,
          earCoat,
          s * (0.56 + Math.cos(angle) * 0.2),
          Math.sin(angle) * 0.2,
          0.015,
          0.18,
          0.18,
          0.17,
          fur,
        );
      }
    }
    if (index === 3) {
      const curl = [];
      for (let n = 0; n <= 24; n++) {
        const a = (n / 24) * Math.PI * 2.4,
          r = 0.28 * (1 - n / 32);
        curl.push([s * (0.63 + Math.cos(a) * r), Math.sin(a) * r, 0.13]);
      }
      tube(ear, earCoat, curl, 0.1);
    }
    const eye = new THREE.Group();
    eye.name = 'friend-eye';
    eye.position.set(s * 0.26, 1.43, 0.51);
    ellipsoid(eye, index === 1 ? '#71bddd' : '#8c6843', 0, 0, 0, 0.082, 0.117, 0.05, {
      roughness: 0.17,
    });
    ellipsoid(eye, '#ffffff', -0.022, 0.043, 0.046, 0.023, 0.029, 0.012, { roughness: 0.12 });
    g.add(eye);
    eyes.push(eye);
    ellipsoid(g, '#f2b7bc', s * 0.44, 1.27, 0.44, 0.12, 0.061, 0.028, { roughness: 0.96 });
    ellipsoid(g, coat, s * 0.46, 0.72, 0.04, 0.16, 0.27, 0.18, fur);
    ellipsoid(g, coat, s * 0.24, 0.16, 0.1, 0.21, 0.18, 0.28, fur);
    if (index === 0) {
      const flower = new THREE.Group();
      flower.position.set(s * 0.57, 1.77, 0.28);
      for (let n = 0; n < 5; n++) {
        const a = (n / 5) * Math.PI * 2;
        ellipsoid(flower, '#f9d9e5', Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0, 0.07, 0.07, 0.04, {
          roughness: 0.8,
        });
      }
      ellipsoid(flower, '#fff2b2', 0, 0, 0.035, 0.043, 0.043, 0.03, { roughness: 0.65 });
      batchStaticDetails(flower);
      g.add(flower);
    }
  }
  tube(
    g,
    '#a27e5e',
    [
      [-0.1, 1.24, 0.545],
      [0, 1.21, 0.575],
      [0.1, 1.24, 0.545],
    ],
    0.016,
  );
  if (index === 1) {
    const curl = [];
    for (let n = 0; n <= 24; n++) {
      const a = (n / 24) * Math.PI * 2.3,
        r = 0.17 * (1 - n / 35);
      curl.push([Math.cos(a) * r, 1.98 + Math.sin(a) * r, 0.09]);
    }
    tube(g, '#dfc5ad', curl, 0.025);
    ellipsoid(g, '#c6e7f2', 0, 1.22, 0.584, 0.12, 0.13, 0.055, { roughness: 0.25 });
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.065, 0.018, 6, 16),
      material('#f2faff', { roughness: 0.2 }),
    );
    ring.position.set(0, 1.2, 0.65);
    g.add(ring);
  }
  if (index === 4) {
    ellipsoid(g, '#c8d7a7', 0, 1.93, -0.02, 0.45, 0.27, 0.42, { roughness: 0.92 });
    ellipsoid(g, '#fff0c9', 0, 1.83, 0.08, 0.48, 0.08, 0.41, { roughness: 0.95 });
    ellipsoid(g, '#fff0c9', 0.24, 2.16, -0.02, 0.075, 0.075, 0.075, fur);
  }
  ears.forEach(batchStaticDetails);
  const detailedParts = [...g.children];
  const silhouette = friendSilhouette(index, coat, earCoat);
  g.add(silhouette);
  let detailed = true;
  g.userData.setDetail = (distance, quality = 'high') => {
    g.visible = distance < 100;
    const threshold = quality === 'low' ? 14 : quality === 'ultra' ? 28 : 20;
    const next = distance < threshold + (detailed ? 2 : -2);
    if (next === detailed) return;
    detailed = next;
    for (const part of detailedParts) part.visible = detailed;
    silhouette.visible = !detailed;
  };
  g.userData.animate = (t) => {
    if (!detailed || !g.visible) return;
    const phase = t * 0.77 + index * 0.87;
    const blink = Math.sin(phase) > 0.995 ? 0.08 : 1;
    eyes.forEach((eye) => {
      eye.scale.y = blink;
    });
    ears.forEach((ear, i) => {
      const side = i ? 1 : -1;
      ear.rotation.z = -side * 0.65 + Math.sin(t * 1.3 + index + i * 0.7) * 0.065;
      ear.rotation.x = Math.sin(t * 2.1 + index * 0.8) * 0.045;
    });
  };
  return g;
}
