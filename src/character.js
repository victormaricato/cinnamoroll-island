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

export function createFriend(index) {
  const colors = ['#a66c47', '#e394ae', '#ffe2a0', '#9b81cd', '#c78758'];
  const g = new THREE.Group(),
    c = colors[index];
  ellipsoid(g, c, 0, 0.75, 0, 0.58, 0.67, 0.46);
  ellipsoid(g, index === 3 ? '#d4b5ed' : '#ffdab0', 0, 0.72, 0.37, 0.37, 0.42, 0.13);
  ellipsoid(g, c, 0, 1.47, 0, 0.66, 0.57, 0.48);
  for (const s of [-1, 1]) {
    ellipsoid(g, '#3e3038', s * 0.23, 1.52, 0.44, 0.085, 0.12, 0.055);
    ellipsoid(g, '#fff9ed', s * 0.23 - 0.02, 1.56, 0.49, 0.026, 0.034, 0.018);
    ellipsoid(g, '#f4a38e', s * 0.39, 1.34, 0.41, 0.1, 0.045, 0.025);
    ellipsoid(g, c, s * 0.54, 0.8, 0, 0.17, 0.32, 0.2);
    ellipsoid(g, c, s * 0.26, 0.18, 0.12, 0.22, 0.2, 0.3);
  }
  if (index === 0) {
    for (let i = 0; i < 11; i++) {
      const a = (i / 10) * Math.PI;
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 5), material('#78503d'));
      m.position.set(Math.cos(a) * 0.6, 1.5 + Math.sin(a) * 0.48, -0.18);
      m.rotation.z = a - Math.PI / 2;
      g.add(m);
    }
    ellipsoid(g, '#fff4dd', 0, 2.02, 0, 0.52, 0.27, 0.4);
    ellipsoid(g, '#fff4dd', -0.2, 2.2, 0, 0.26, 0.25, 0.25);
    ellipsoid(g, '#fff4dd', 0.15, 2.23, 0, 0.28, 0.24, 0.25);
  }
  if (index === 1) {
    for (const s of [-1, 1]) {
      ellipsoid(g, c, s * 0.4, 1.87, 0, 0.28, 0.3, 0.3);
      ellipsoid(g, '#fff4dc', s * 0.4, 1.88, 0.22, 0.18, 0.21, 0.08);
      ellipsoid(g, '#423739', s * 0.4, 1.9, 0.29, 0.08, 0.12, 0.05);
    }
    const f = starMesh('#ffd680', 0.22);
    f.position.set(0.57, 1.86, 0.28);
    g.add(f);
  }
  if (index === 2) {
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.29, 4), material('#eb9853'));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 1.35, 0.57);
    g.add(beak);
    tube(
      g,
      '#efb859',
      [
        [0, 1.95, 0],
        [0.05, 2.2, 0],
        [0.23, 2.15, 0],
      ],
      0.07,
    );
  }
  if (index === 3) {
    for (const s of [-1, 1]) {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0);
      sh.lineTo(s * 1.2, 0.6);
      sh.lineTo(s, 0);
      sh.quadraticCurveTo(s * 0.65, 0.2, s * 0.7, -0.35);
      sh.quadraticCurveTo(s * 0.4, 0, 0, -0.45);
      const wing = new THREE.Mesh(
        new THREE.ShapeGeometry(sh),
        material('#8063b4', { side: THREE.DoubleSide }),
      );
      wing.position.set(s * 0.4, 1, 0);
      g.add(wing);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.65, 3), material(c));
      ear.position.set(s * 0.39, 2, 0);
      g.add(ear);
    }
  }
  if (index === 4) {
    for (const s of [-1, 1]) {
      ellipsoid(g, '#774d40', s * 0.25, 1.5, 0.39, 0.24, 0.2, 0.1);
      ellipsoid(g, '#332c30', s * 0.25, 1.52, 0.49, 0.08, 0.1, 0.04);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.48, 3), material(c));
      ear.position.set(s * 0.43, 1.99, 0);
      g.add(ear);
    }
    tube(
      g,
      '#92563d',
      [
        [0, 0.5, -0.3],
        [0.5, 0.5, -0.7],
        [0.8, 0.8, -0.7],
      ],
      0.22,
    );
  }
  return g;
}
