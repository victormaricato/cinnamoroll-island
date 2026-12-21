import * as THREE from 'three';
import { ellipsoid, tube, material, starMesh } from './art.js';

// Cinnamoroll-inspired fan character: a small white puppy with very long floppy ears,
// big sky-blue eyes, rosy cheeks and a curly cinnamon-roll tail.
export function createCinnamoroll() {
  const root = new THREE.Group(),
    body = new THREE.Group();
  root.add(body);
  const white = '#ffffff',
    fur = { roughness: 0.92, metalness: 0 },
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
    const cap = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.28, 8, 18), material(white, fur));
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
    // Soft shadowed inner fold near the root for depth.
    ellipsoid(ear, '#eef4fb', s * 0.34, -0.02, 0.16, 0.24, 0.17, 0.1, fur);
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
    ellipsoid(eye, iris, 0, 0, 0, 0.125, 0.171, 0.045, { roughness: 0.6, emissive: '#1779a8' });
    ellipsoid(eye, pupil, 0, 0.028, 0.031, 0.092, 0.115, 0.021, {
      roughness: 0.6,
      emissive: '#146da0',
    });
    ellipsoid(eye, white, -0.032, 0.08, 0.052, 0.027, 0.032, 0.009, fur);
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
  root.add(glider);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.66, 24),
    new THREE.MeshBasicMaterial({
      color: '#497766',
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
  );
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
      body.position.y = mode.gliding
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
      tail.rotation.z = Math.sin(t * 2.8) * (mode.gliding ? 0.32 : 0.15);
      tail.rotation.x = mode.gliding ? -0.5 : Math.sin(t * 2) * 0.09;
      ears.forEach((e, i) => {
        const s = i ? 1 : -1;
        let angle = -s * 0.92 + Math.sin(t * 2.4 + i) * 0.06;
        if (mode.gliding) angle = -s * (0.06 + Math.sin(t * 8 + i) * 0.17);
        else if (mode.airborne) angle = -s * (0.32 + Math.sin(t * 2.4) * 0.08);
        else if (mode.drying) angle = -s * 0.92 + Math.sin(t * 38 + i * 2) * 0.3;
        else if (moving) angle += Math.sin(cycle + i) * 0.07;
        e.rotation.z = angle;
        e.rotation.x = mode.gliding ? -0.12 + Math.sin(t * 8 + i) * 0.08 : 0.06;
      });
      glider.visible = !!mode.gliding;
      shadow.visible = !mode.airborne;
      glider.rotation.z = Math.sin(t * 3) * 0.045;
      glider.position.y = 1.98 + body.position.y;
    },
  };
}

// Five little puppy friends, each with their own coat, ears and one signature accessory.
export function createFriend(index) {
  const fur = [
    '#a9714b', // Mocha
    '#f9e8e1', // Milk
    '#fff2dc', // Chiffon
    '#6b4634', // Espresso
    '#d2a172', // Cappuccino
  ];
  const earFur = ['#8a5738', '#f4cbd5', '#f5ddbc', '#553628', '#b98456'];
  const g = new THREE.Group(),
    c = fur[index],
    e = earFur[index],
    mat = { roughness: 0.92, metalness: 0 };
  // Torso, head and short limbs.
  ellipsoid(g, c, 0, 0.62, 0, 0.5, 0.58, 0.43, mat);
  ellipsoid(g, index === 3 ? '#8a624d' : '#fff7ef', 0, 0.58, 0.34, 0.3, 0.34, 0.12, mat);
  ellipsoid(g, c, 0, 1.35, 0, 0.72, 0.64, 0.58, mat);
  for (const s of [-1, 1]) {
    // Long floppy puppy ears.
    const ear = new THREE.Group();
    ear.position.set(s * 0.56, 1.63, -0.02);
    const cap = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.66, 6, 12), material(e, mat));
    cap.rotation.z = (-s * Math.PI) / 2;
    cap.position.x = s * 0.42;
    cap.castShadow = true;
    ear.add(cap);
    ear.rotation.z = -s * 0.98;
    g.add(ear);
    // Big friendly eyes.
    ellipsoid(g, '#33282c', s * 0.26, 1.43, 0.5, 0.105, 0.135, 0.065, mat);
    ellipsoid(g, '#ffffff', s * 0.26 - 0.035, 1.47, 0.56, 0.04, 0.05, 0.025, mat);
    ellipsoid(g, '#ffb1c4', s * 0.44, 1.27, 0.44, 0.1, 0.055, 0.03, mat);
    // Arms and feet.
    ellipsoid(g, c, s * 0.46, 0.72, 0.04, 0.16, 0.27, 0.18, mat);
    ellipsoid(g, c, s * 0.24, 0.16, 0.1, 0.21, 0.18, 0.28, mat);
  }
  ellipsoid(g, '#ff9fb4', 0, 1.32, 0.57, 0.055, 0.042, 0.035, mat);
  tube(
    g,
    '#8a5a5a',
    [
      [-0.1, 1.24, 0.545],
      [0, 1.21, 0.575],
      [0.1, 1.24, 0.545],
    ],
    0.016,
  );
  if (index === 0 || index === 2) {
    // A cheerful bow for Mocha and Chiffon.
    const bowColor = index === 0 ? '#f28b82' : '#f6a85c';
    const bow = new THREE.Group();
    bow.position.set(0.5, 1.88, 0.1);
    ellipsoid(bow, bowColor, -0.16, 0, 0, 0.17, 0.12, 0.08, mat);
    ellipsoid(bow, bowColor, 0.16, 0, 0, 0.17, 0.12, 0.08, mat);
    ellipsoid(bow, '#fff3e0', 0, 0, 0.04, 0.07, 0.07, 0.06, mat);
    bow.rotation.z = -0.25;
    g.add(bow);
  }
  if (index === 1) {
    // Milk's tiny yellow star hairclip.
    const clip = starMesh('#ffd76e', 0.16);
    clip.position.set(0.52, 1.86, 0.2);
    g.add(clip);
  }
  if (index === 3) {
    // Espresso's round glasses.
    for (const s of [-1, 1]) {
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.025, 6, 20),
        material('#3b2c26', mat),
      );
      rim.position.set(s * 0.26, 1.43, 0.55);
      g.add(rim);
      ellipsoid(g, '#d9efff', s * 0.26, 1.43, 0.545, 0.145, 0.145, 0.02, {
        transparent: true,
        opacity: 0.25,
        roughness: 0.1,
      });
    }
    tube(
      g,
      '#3b2c26',
      [
        [-0.1, 1.44, 0.56],
        [0, 1.46, 0.58],
        [0.1, 1.44, 0.56],
      ],
      0.022,
    );
  }
  if (index === 4) {
    // Cappuccino's little painter's cap.
    ellipsoid(g, '#8a5a3c', 0, 1.9, -0.02, 0.44, 0.2, 0.42, mat);
    ellipsoid(g, '#8a5a3c', 0, 1.84, 0.44, 0.34, 0.085, 0.26, mat);
    ellipsoid(g, '#c98a5a', 0, 2.06, -0.02, 0.06, 0.05, 0.06, mat);
  }
  return g;
}
