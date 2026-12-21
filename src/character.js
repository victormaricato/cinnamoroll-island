import * as THREE from 'three';
import { ellipsoid, tube, material, starMesh } from './art.js';
export function createPip() {
  const root = new THREE.Group(),
    body = new THREE.Group();
  root.add(body);
  const teal = '#43c9bb',
    dark = '#269b9c',
    apricot = '#ffc591';
  const torso = ellipsoid(body, teal, 0, 1.05, 0, 0.67, 0.86, 0.6);
  ellipsoid(body, apricot, 0, 1.04, 0.51, 0.45, 0.61, 0.17);
  const head = new THREE.Group();
  head.position.y = 1.98;
  body.add(head);
  ellipsoid(head, teal, 0, 0, 0, 0.88, 0.73, 0.66);
  const ears = [];
  for (const s of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(s * 0.63, 0.47, -0.03);
    ear.rotation.z = -s * 0.23;
    const shape = new THREE.Shape();
    shape.moveTo(-0.26, 0);
    shape.lineTo(0, 0.67);
    shape.lineTo(0.27, 0);
    shape.closePath();
    const m = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.17,
        bevelEnabled: true,
        bevelSize: 0.09,
        bevelThickness: 0.1,
        bevelSegments: 3,
        steps: 1,
      }),
      material(teal),
    );
    ear.add(m);
    const inner = m.clone();
    inner.material = material(apricot);
    inner.scale.set(0.56, 0.62, 0.5);
    inner.position.set(0, 0.08, 0.2);
    ear.add(inner);
    head.add(ear);
    ears.push(ear);
    ellipsoid(head, apricot, s * 0.35, -0.04, 0.5, 0.43, 0.43, 0.2);
    const eye = ellipsoid(head, '#382b2c', s * 0.34, 0.07, 0.665, 0.245, 0.285, 0.135, {
      roughness: 0.14,
    });
    ellipsoid(head, '#fff9ea', s * 0.34 - 0.075, 0.17, 0.777, 0.079, 0.09, 0.035);
    ellipsoid(head, '#fff9ea', s * 0.34 + 0.075, -0.015, 0.785, 0.028, 0.033, 0.022);
    eye.userData.side = s;
    ellipsoid(head, '#ef9b86', s * 0.58, -0.24, 0.65, 0.12, 0.065, 0.025);
  }
  const eyes = head.children.filter((c) => c.userData.side);
  ellipsoid(head, '#51342d', 0, -0.14, 0.765, 0.085, 0.06, 0.055);
  tube(
    head,
    '#7f5140',
    [
      [-0.15, -0.24, 0.718],
      [0, -0.29, 0.76],
      [0.15, -0.24, 0.718],
    ],
    0.019,
  );
  const arms = [],
    legs = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.55, 1.35, 0.03);
    const paw = ellipsoid(arm, teal, s * 0.13, -0.23, 0, 0.23, 0.4, 0.24);
    paw.rotation.z = s * 0.35;
    ellipsoid(arm, apricot, s * 0.21, -0.44, 0.07, 0.17, 0.17, 0.18);
    body.add(arm);
    arms.push(arm);
    const foot = ellipsoid(body, teal, s * 0.32, 0.32, 0.17, 0.27, 0.28, 0.4);
    legs.push(foot);
  }
  const tail = new THREE.Group();
  tail.position.set(0, 0.58, -0.5);
  tail.scale.setScalar(0.86);
  body.add(tail);
  tube(
    tail,
    dark,
    [
      [0, 0, 0],
      [0, 0.2, -0.6],
      [0.15, 0.7, -1.1],
      [0.2, 1.4, -1.3],
      [0.05, 1.9, -0.9],
    ],
    0.32,
  );
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    ellipsoid(
      tail,
      i % 2 ? dark : teal,
      0.12 * Math.sin(t * 4),
      0.12 + t * 1.7,
      -0.3 - Math.sin(t * 2.4) * 0.95,
      0.35 + Math.sin(t * Math.PI) * 0.23,
      0.38,
      0.39,
    );
  }
  const scarf = ellipsoid(body, '#f17b69', 0, 1.57, 0.02, 0.61, 0.13, 0.49);
  const ribbon = new THREE.Group();
  ribbon.position.set(0.4, 1.55, -0.1);
  body.add(ribbon);
  tube(
    ribbon,
    '#ef7865',
    [
      [0, 0, 0],
      [0.35, -0.1, -0.35],
      [0.75, 0.02, -0.6],
      [1, -0.13, -0.9],
    ],
    0.13,
  );
  tube(
    ribbon,
    '#ff977c',
    [
      [0, 0, 0],
      [0.4, -0.26, -0.2],
      [0.6, -0.3, -0.55],
    ],
    0.1,
  );
  const glider = new THREE.Group();
  glider.position.y = 3;
  root.add(glider);
  const leafShape = new THREE.Shape();
  leafShape.moveTo(-2.4, 0);
  leafShape.quadraticCurveTo(-1, 1.8, 0, 1.25);
  leafShape.quadraticCurveTo(1.7, 1.7, 2.4, 0);
  leafShape.quadraticCurveTo(0, -0.75, -2.4, 0);
  const leaf = new THREE.Mesh(
    new THREE.ShapeGeometry(leafShape, 16),
    material('#f9cb54', { side: THREE.DoubleSide, roughness: 0.5 }),
  );
  const leafPositions = leaf.geometry.attributes.position;
  for (let i = 0; i < leafPositions.count; i++) {
    const x = leafPositions.getX(i),
      y = leafPositions.getY(i);
    leafPositions.setZ(i, 0.48 * Math.max(0, 1 - (x / 2.4) ** 2) + 0.08 * y);
  }
  leaf.geometry.computeVertexNormals();
  leaf.rotation.x = -Math.PI / 2;
  glider.add(leaf);
  tube(
    glider,
    '#dba63d',
    [
      [-2.3, 0, 0],
      [0, 0.08, 0],
      [2.3, 0, 0],
    ],
    0.035,
  );
  for (const s of [-1, 1])
    tube(
      glider,
      '#ddaf5c',
      [
        [s * 1.7, 0, 0],
        [s * 0.7, -1.5, 0.05],
      ],
      0.018,
    );
  glider.visible = false;
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.65, 24),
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
      body.position.y = moving ? Math.abs(Math.sin(cycle)) * 0.1 : Math.sin(t * 2) * 0.035;
      body.rotation.x = mode.airborne ? -0.16 : 0;
      body.rotation.z = mode.drying ? Math.sin(t * 45) * 0.14 : Math.sin(t * 2) * 0.025;
      head.rotation.y = Math.sin(t * 0.8) * 0.08;
      head.rotation.x = mode.talking ? Math.sin(t * 7) * 0.08 : Math.sin(t * 1.4) * 0.025;
      const blink = Math.sin(t * 0.77) > 0.995 ? 0.08 : 1;
      eyes.forEach((e) => (e.scale.y = 0.285 * blink));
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
      tail.rotation.z = Math.sin(t * 2.8) * 0.15;
      tail.rotation.x = mode.gliding ? -0.6 : Math.sin(t * 2) * 0.09;
      ribbon.rotation.y = Math.sin(t * 5) * 0.2;
      ears.forEach((e, i) => (e.rotation.z = (i ? -0.23 : 0.23) + Math.sin(t * 2.7 + i) * 0.07));
      glider.visible = !!mode.gliding;
      shadow.visible = !mode.airborne;
      glider.rotation.z = Math.sin(t * 3) * 0.045;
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
