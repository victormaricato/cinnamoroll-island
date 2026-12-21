import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  ellipsoid,
  box,
  cylinder,
  tube,
  textSign,
  starMesh,
  cloud,
  random,
  material,
} from './art.js';
import { createTerrain, terrainHeight } from './terrain.js';
import { createWater } from './water.js';
import { createGrass } from './grass.js';
import { MAZE_ROUTE } from './quests.js';
export function createWorld(scene) {
  const rand = random(99),
    platforms = [],
    colliders = [],
    animated = [],
    lights = [];
  createTerrain(scene);
  const water = createWater(scene),
    grass = createGrass(scene);
  const hemi = new THREE.HemisphereLight('#d8edff', '#82977b', 1.6);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe6b8', 2.2);
  sun.position.set(-35, 65, 38);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -65,
    right: 65,
    top: 65,
    bottom: -65,
    near: 1,
    far: 160,
  });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);
  scene.add(sun.target);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(480, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {},
      vertexShader:
        'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec3 p;void main(){float h=smoothstep(-30.,250.,p.y);gl_FragColor=vec4(mix(vec3(.83,.89,.77),vec3(.16,.48,.70),h),1.);}',
    }),
  );
  scene.add(sky);
  ellipsoid(scene, '#fff1b7', -85, 100, -170, 18, 18, 18, {
    emissive: '#ffe9a4',
    emissiveIntensity: 1,
  });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const cl = cloud(
      scene,
      Math.sin(a) * (115 + rand() * 30),
      22 + rand() * 35,
      Math.cos(a) * (115 + rand() * 30),
      3 + rand() * 4,
    );
    animated.push({ type: 'cloud', obj: cl, base: cl.position.y, phase: i });
  }
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(10, 48), material('#e4d99e'));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(-7, terrainHeight(-7, 7) + 0.03, 7);
  scene.add(plaza);
  function path(points, color = '#e8d9a8', r = 1.7) {
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i],
        b = points[i + 1],
        len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let s = 0; s < len; s += 1.7) {
        const t = s / len,
          x = a[0] + (b[0] - a[0]) * t,
          z = a[1] + (b[1] - a[1]) * t;
        const m = new THREE.Mesh(new THREE.CircleGeometry(r, 10), material(color));
        m.rotation.x = -Math.PI / 2;
        m.position.set(x, terrainHeight(x, z) + 0.035, z);
        scene.add(m);
      }
    }
  }
  path([[0, 16], [-6, 7], ...MAZE_ROUTE]);
  path([
    [-6, 7],
    [6, 12],
    [12, 12],
    [35, 17],
    [40, -10],
    [38, -24],
    [36, -47],
    [28, -56],
  ]);
  path([
    [-6, 7],
    [-10, -24],
    [-22, -40],
    [-30, -41],
  ]);
  // A little bakery with a scalloped roof and striped canvas awning.
  const cafe = new THREE.Group();
  cafe.position.set(-10, terrainHeight(-10, 0), 0);
  scene.add(cafe);
  box(cafe, '#fff0ca', 0, 2.3, 0, 8, 4.6, 6);
  box(cafe, '#e59e85', 0, 0.3, 0, 8.2, 0.6, 6.2);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(6.3, 2.5, 4), material('#e88778'));
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 5.6;
  roof.scale.z = 0.8;
  cafe.add(roof);
  for (let i = 0; i < 9; i++) {
    const strip = box(cafe, i % 2 ? '#fff1c9' : '#e98c7c', -4 + i, 3.65, 4, 1, 0.13, 2.6);
    strip.rotation.x = 0.18;
    ellipsoid(cafe, i % 2 ? '#fff1c9' : '#e98c7c', -4 + i, 3.35, 5.25, 0.5, 0.23, 0.13);
  }
  for (const s of [-1, 1]) {
    cylinder(cafe, '#bd8660', s * 4, 1.7, 5, 0.09, 0.09, 3.4);
    box(cafe, '#8b624d', s * 1.7, 4.25, 4.46, 0.12, 1.6, 0.18);
    box(cafe, '#a0d8cf', s * 2.5, 2.1, 3.04, 1.6, 1.65, 0.08);
    box(cafe, '#fff5d6', s * 2.5, 2.1, 3.12, 1.7, 0.09, 0.1);
    box(cafe, '#fff5d6', s * 2.5, 2.1, 3.12, 0.09, 1.7, 0.1);
  }
  box(cafe, '#8b624d', 0, 1.4, 3.04, 1.5, 2.8, 0.15);
  ellipsoid(cafe, '#ffd879', 0.45, 1.4, 3.16, 0.08, 0.08, 0.07);
  textSign(cafe, 'MOCHA’S', 0, 4.7, 4.58, 4.6, 1);
  textSign(cafe, 'BAKERY & BUNS', 0, 3.95, 3.18, 3.5, 0.55);
  cylinder(cafe, '#fff0d1', 2.5, 6.8, -1, 0.45, 0.55, 2);
  ellipsoid(cafe, '#f9e6b2', 0, 6.7, 0, 1.3, 0.65, 0.65);
  tube(
    cafe,
    '#bf8151',
    [
      [-0.7, 7.1, 0.4],
      [0, 7.3, 0.4],
      [0.7, 7.1, 0.4],
    ],
    0.08,
  );
  colliders.push({ x: -10, z: 0, r: 4.4 });
  for (let i = 0; i < 3; i++) {
    const x = -16 + i * 5,
      z = 12 + (i % 2) * 3,
      h = terrainHeight(x, z);
    cylinder(scene, '#d0a273', x, h + 0.7, z, 0.13, 0.18, 1.4);
    cylinder(scene, '#ffe2af', x, h + 1.4, z, 1.2, 1.2, 0.16, 24);
    for (let j = 0; j < 3; j++)
      ellipsoid(
        scene,
        '#d99c5d',
        x + Math.cos(j * 2) * 0.5,
        h + 1.62,
        z + Math.sin(j * 2) * 0.5,
        0.28,
        0.18,
        0.25,
      );
    for (const s of [-1, 1]) {
      cylinder(scene, '#e5a58d', x + s * 1.6, h + 0.55, z, 0.4, 0.4, 0.15);
      cylinder(scene, '#b78965', x + s * 1.6, h + 0.25, z, 0.09, 0.13, 0.5);
    }
  }
  // Hedge maze: open entries, real low hedge collisions, and a winding flower trail.
  const hedgeSegments = [
    [-27, -6, 12, 1],
    [-28, -14, 1, 16],
    [-22, -20, 12, 1],
    [-16, -15, 1, 10],
    [-23, -10, 7, 1],
    [-24, -15, 1, 6],
    [-20, -16, 4, 1],
  ];
  for (const [x, z, w, d] of hedgeSegments) {
    const h = terrainHeight(x, z);
    box(scene, '#68ac72', x, h + 0.7, z, w, 1.4, d);
    for (let k = 0; k < Math.max(w, d); k += 1.3) {
      const xx = x + (w > d ? k - w / 2 : 0),
        zz = z + (d > w ? k - d / 2 : 0);
      ellipsoid(scene, '#83c582', xx, terrainHeight(xx, zz) + 1.3, zz, 0.85, 0.55, 0.8);
      colliders.push({ x: xx, z: zz, r: 0.58 });
    }
  }
  function contact(x, z, radius) {
    const geometry = new THREE.CircleGeometry(radius, 24);
    geometry.rotateX(-Math.PI / 2);
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++)
      pos.setY(i, terrainHeight(x + pos.getX(i), z + pos.getZ(i)) + 0.045);
    const shadow = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        color: '#173d38',
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    );
    shadow.position.set(x, 0, z);
    scene.add(shadow);
  }
  function tree(x, z, s = 1) {
    contact(x, z, 2.2 * s);
    const h = terrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, h, z);
    g.scale.setScalar(s);
    scene.add(g);
    cylinder(g, '#ab8060', 0, 2.3, 0, 0.35, 0.65, 4.6);
    tube(
      g,
      '#ab8060',
      [
        [0, 2, 0],
        [1, 3, 0.1],
        [1.5, 3.9, 0],
      ],
      0.2,
    );
    const col = ['#287a70', '#37845c', '#519451'][Math.floor(rand() * 3)];
    ellipsoid(g, col, 0, 5, 0, 2.3, 2.4, 2);
    ellipsoid(g, col, -1.3, 4.3, 0.1, 1.5, 1.6, 1.6);
    ellipsoid(g, '#75aa66', 1, 5.4, 0.2, 1.55, 1.6, 1.6);
    tube(
      g,
      '#a1bf78',
      [
        [0.7, 6.4, 1.55],
        [0.1, 6.8, 1.7],
        [-0.65, 6.4, 1.7],
        [-0.6, 5.7, 1.85],
        [0, 5.6, 2],
        [0.3, 6, 2],
      ],
      0.1,
    );
    colliders.push({ x, z, r: 0.65 * s });
  }
  for (let i = 0; i < 90; i++) {
    const a = rand() * Math.PI * 2,
      r = 35 + rand() * 43,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (
      Math.hypot(x - 42, z + 34) < 17 ||
      Math.hypot(x + 38, z + 54) < 18 ||
      Math.hypot(x - 28, z + 56) < 14 ||
      (Math.abs(x - 38) < 7 && z < 8) ||
      (Math.abs(x + 22) < 8 && z < -5)
    )
      continue;
    tree(x, z, 0.7 + rand() * 0.65);
  }
  tree(-23, 6, 1.15);
  tree(6, -9, 1.1);
  tree(-31, 16, 1.3);
  tree(38, 19, 0.9);
  tree(5, 28, 1.2);
  // Batched blossoms, leaves, and river pebbles.
  const flowerGeo = new THREE.SphereGeometry(1, 7, 5),
    flowerMat = material('#fff1ab');
  const petals = new THREE.InstancedMesh(flowerGeo, flowerMat, 2800),
    stems = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.035, 0.045, 0.6, 5),
      material('#5a9f69'),
      560,
    );
  const d = new THREE.Object3D();
  let f = 0;
  for (let i = 0; i < 560; i++) {
    const x = (rand() - 0.5) * 145,
      z = (rand() - 0.5) * 145,
      h = terrainHeight(x, z);
    if (h < 1 || Math.hypot(x, z) > 76) continue;
    d.position.set(x, h + 0.3, z);
    d.rotation.set(0, 0, 0);
    d.scale.set(1, 1, 1);
    d.updateMatrix();
    stems.setMatrixAt(f, d.matrix);
    const color = new THREE.Color(i % 3 ? '#ffe5a2' : '#f18c88');
    for (let j = 0; j < 5; j++) {
      const a = (j / 5) * Math.PI * 2;
      d.position.set(x + Math.cos(a) * 0.18, h + 0.63, z + Math.sin(a) * 0.18);
      d.scale.set(0.16, 0.07, 0.16);
      d.updateMatrix();
      petals.setMatrixAt(f * 5 + j, d.matrix);
      petals.setColorAt(f * 5 + j, color);
    }
    f++;
  }
  stems.count = f;
  petals.count = f * 5;
  scene.add(stems, petals);
  for (let i = 0; i < 38; i++) {
    const x = (rand() - 0.5) * 130,
      z = (rand() - 0.5) * 130;
    if (terrainHeight(x, z) < 1) continue;
    const g = new THREE.Group();
    g.position.set(x, terrainHeight(x, z), z);
    scene.add(g);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const leaf = ellipsoid(
        g,
        '#539f79',
        Math.sin(a) * 0.4,
        0.4,
        Math.cos(a) * 0.4,
        0.12,
        0.6,
        0.2,
      );
      leaf.rotation.z = Math.sin(a) * 0.7;
      leaf.rotation.x = Math.cos(a) * 0.7;
    }
  }
  // Milk Pond: lily pads, solid cloud islands, and a reliable updraft.
  for (let i = 0; i < 14; i++) {
    const a = rand() * 6.28,
      r = 5 + rand() * 7,
      x = 22 + Math.cos(a) * r,
      z = 3 + Math.sin(a) * r;
    const pad = cylinder(scene, '#71be96', x, 0.79, z, 0.6, 0.6, 0.06, 20);
    if (i % 3 === 0) ellipsoid(scene, '#f5afd0', x, 0.96, z, 0.24, 0.18, 0.24);
  }
  const c1 = cloud(scene, 29, 9.5, 0, 1.3);
  platforms.push({ x: 29, z: 0, y: 10, r: 3.7 });
  cloud(scene, 19, 5.2, 7, 0.9);
  platforms.push({ x: 19, z: 7, y: 5.8, r: 2.6 });
  const wind = new THREE.Group();
  wind.position.set(13, 1, 6);
  scene.add(wind);
  for (let i = 0; i < 5; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.4, 0.055, 5, 32, Math.PI * 1.6),
      material('#e4b955', { transparent: true, opacity: 0.85 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = i * 1.6;
    wind.add(ring);
  }
  animated.push({ type: 'wind', obj: wind });
  textSign(scene, 'EAR-LIFT ↑', 13, 3.2, 9, 3.3, 0.85);
  path(
    [
      [12, 12],
      [13, 6],
    ],
    '#e0bd76',
    1.1,
  );
  for (const x of [10, 16]) cylinder(scene, '#b98845', x, 2.1, 8, 0.12, 0.16, 2.3);
  // Waterfall arch and a staircase behind its transparent falling curtain.
  for (const x of [40, 51]) {
    ellipsoid(scene, '#90ada3', x, 5, -36, 3.2, 5, 4);
    ellipsoid(scene, '#b3c7ad', x, 9, -36, 3.3, 1.5, 3.5);
  }
  box(scene, '#a2b6a2', 45.5, 10, -37, 13, 2, 5);
  ellipsoid(scene, '#91c795', 45.5, 11.2, -37, 7, 0.8, 3.6);
  const fallMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: { time: { value: 0 } },
    vertexShader:
      'varying vec2 uvv;void main(){uvv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'uniform float time;varying vec2 uvv;void main(){float s=sin(uvv.x*80.+sin(uvv.y*12.-time*5.))*0.5+.5;float streak=pow(s,5.);gl_FragColor=vec4(mix(vec3(.33,.79,.84),vec3(.89,1.,.95),streak),.28+streak*.35);}',
  });
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 10), fallMat);
  fall.position.set(45.5, 6, -33.8);
  scene.add(fall);
  for (let i = 0; i < 8; i++)
    ellipsoid(scene, '#e1f7ec', 42 + i, 1.2, -33.7, 0.8, 0.26, 0.7, {
      transparent: true,
      opacity: 0.55,
    });
  for (let i = 0; i < 7; i++) {
    const x = 40 + (i % 2) * 2 + i * 0.6,
      z = -27 - i * 1.4,
      y = 2 + i * 0.83;
    cylinder(scene, '#e5b79b', x, y - 0.3, z, 1.15, 1.35, 0.6);
    platforms.push({ x, z, y, r: 1.2 });
  }
  cylinder(scene, '#d7b89c', 46, 6.6, -36, 2, 2.2, 0.8);
  platforms.push({ x: 46, z: -36, y: 7, r: 2 });
  // Open-front crystal grotto, with a readable light trail.
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.05 + (i / 8) * Math.PI * 0.9;
    ellipsoid(scene, '#30394f', 28 + Math.cos(a) * 8, 4, -57 - Math.sin(a) * 6, 3, 4, 3);
  }
  ellipsoid(scene, '#35435a', 28, 8, -60, 8, 1.5, 5);
  for (let i = 0; i < 16; i++) {
    const x = 27 + Math.sin(i * 1.8) * 4,
      z = -45 - i * 0.8,
      h = terrainHeight(x, z);
    const crystal = new THREE.Mesh(
      new THREE.ConeGeometry(0.3 + (i % 3) * 0.12, 1.1 + (i % 3) * 0.4, 5),
      material(i % 2 ? '#b6a1f5' : '#80e4da', {
        emissive: i % 2 ? '#8b6ccc' : '#3bb8bb',
        emissiveIntensity: 0.35,
        roughness: 0.25,
      }),
    );
    crystal.position.set(x, h + 0.6, z);
    crystal.rotation.z = Math.sin(i) * 0.3;
    scene.add(crystal);
  }
  const glow = new THREE.PointLight('#9271ff', 10, 15);
  glow.position.set(28, 4, -55);
  scene.add(glow);
  platforms.push({ x: 28, z: -56, y: 3, r: 2.3 });
  cylinder(scene, '#3d526b', 28, 2.6, -56, 2.3, 2.5, 0.8);
  // Giant cinnamon roots wrap a real climbable spiral around the summit.
  const sx = -38,
    sz = -54;
  ellipsoid(scene, '#bb9674', sx, 8, sz, 8, 10, 8);
  ellipsoid(scene, '#b0c58c', sx, 17, sz, 8.3, 1.2, 8.3);
  for (let j = 0; j < 5; j++) {
    const pts = [];
    for (let i = 0; i < 35; i++) {
      const a = i * 0.22 + j * 1.25,
        r = 8.3 - i * 0.04;
      pts.push([sx + Math.cos(a) * r, 1 + i * 0.45, sz + Math.sin(a) * r]);
    }
    tube(scene, j % 2 ? '#b9815c' : '#d09a6c', pts, 0.65);
  }
  for (let i = 0; i < 30; i++) {
    const a = 0.6 + i * 0.24,
      r = 9.2 - i * 0.065,
      x = sx + Math.cos(a) * r,
      z = sz + Math.sin(a) * r,
      y = 2 + i * 0.55;
    cylinder(scene, i % 3 ? '#d5ab7a' : '#f0c992', x, y - 0.25, z, 1.75, 1.9, 0.5);
    platforms.push({ x, z, y, r: 1.78 });
    if (i % 4 === 0) {
      cylinder(scene, '#8e7358', x, y + 0.65, z + 1, 0.06, 0.06, 1.3);
      ellipsoid(scene, '#fff1a7', x, y + 1.4, z + 1, 0.22, 0.3, 0.22, {
        emissive: '#ffe383',
        emissiveIntensity: 0.6,
      });
    }
  }
  platforms.push({ x: sx, z: sz, y: 18, r: 7.4 });
  cylinder(scene, '#b6cc8c', sx, 17.6, sz, 7.5, 7.7, 0.8, 40);
  cloud(scene, -50, 18.5, -56, 0.8);
  platforms.push({ x: -50, z: -56, y: 19, r: 2.3 });
  const stage = new THREE.Group();
  stage.position.set(-40, 18, -56);
  scene.add(stage);
  cylinder(stage, '#d4a67e', 0, 0.2, 0, 3.4, 3.4, 0.4, 32);
  for (const s of [-1, 1]) {
    cylinder(stage, '#9b7155', s * 3, 2.6, -1, 0.09, 0.1, 5.2);
  }
  tube(
    stage,
    '#9b7155',
    [
      [-3, 5.1, -1],
      [0, 4.5, -1],
      [3, 5.1, -1],
    ],
    0.025,
  );
  for (let i = 0; i < 9; i++) {
    const bulb = ellipsoid(
      stage,
      ['#ffb49c', '#ffe5a1', '#c3dba8'][i % 3],
      -2.7 + i * 0.67,
      4.55 + Math.pow((i - 4) / 4, 2) * 0.45,
      -1,
      0.13,
      0.18,
      0.13,
      { emissive: '#ffd788', emissiveIntensity: 0.3 },
    );
    lights.push(bulb);
  }
  const lantern = new THREE.Group();
  lantern.position.set(-38, 18, -54);
  scene.add(lantern);
  cylinder(lantern, '#b98b59', 0, 1.1, 0, 0.12, 0.2, 2.2);
  const lanternStar = starMesh('#ffe49a', 1);
  lanternStar.position.set(0, 2.7, 0);
  lantern.add(lanternStar);
  const lanternLight = new THREE.PointLight('#ffce76', 0, 35);
  lanternLight.position.set(-38, 21, -54);
  scene.add(lanternLight);
  for (let i = 0; i < 8; i++) {
    const x = -10 + i * 8,
      z = -25 + (i % 2) * 6,
      h = terrainHeight(x, z);
    if (i % 2) {
      ellipsoid(scene, '#e5b67c', x, h + 1, z, 1.7, 1.2, 1.3);
      tube(
        scene,
        '#fff0d3',
        [
          [x - 1, h + 1.6, z + 0.8],
          [x, h + 2.2, z + 0.9],
          [x + 1, h + 1.6, z + 0.8],
        ],
        0.17,
      );
    } else {
      cylinder(scene, '#c99367', x, h + 1, z, 0.75, 0.55, 2);
      ellipsoid(scene, '#edaaa5', x, h + 2.1, z, 1.1, 0.7, 1.1);
      ellipsoid(scene, '#e8847b', x, h + 2.75, z, 0.2, 0.22, 0.2);
    }
  }
  const butterflyGeo = new THREE.PlaneGeometry(0.22, 0.32);
  const insects = [];
  for (let i = 0; i < 30; i++) {
    const g = new THREE.Group();
    const x = (rand() - 0.5) * 90,
      z = (rand() - 0.5) * 80;
    g.position.set(x, terrainHeight(x, z) + 2, z);
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(
        butterflyGeo,
        material(i % 2 ? '#ffe0a0' : '#f59eac', {
          side: THREE.DoubleSide,
          emissive: '#f3c77e',
          emissiveIntensity: 0.2,
        }),
      );
      w.position.x = s * 0.12;
      g.add(w);
    }
    scene.add(g);
    insects.push({ g, x, z, phase: i });
  }
  const confettiGeo = new THREE.BufferGeometry(),
    confettiPos = new Float32Array(600 * 3),
    confettiColors = new Float32Array(600 * 3);
  for (let i = 0; i < 600; i++) {
    confettiPos.set(
      [-38 + (rand() - 0.5) * 35, 20 + rand() * 25, -54 + (rand() - 0.5) * 35],
      i * 3,
    );
    const c = new THREE.Color(['#ffc675', '#f28ca3', '#91e0d0', '#fff6be'][i % 4]);
    confettiColors.set([c.r, c.g, c.b], i * 3);
  }
  confettiGeo.setAttribute('position', new THREE.BufferAttribute(confettiPos, 3));
  confettiGeo.setAttribute('color', new THREE.BufferAttribute(confettiColors, 3));
  const confetti = new THREE.Points(
    confettiGeo,
    new THREE.PointsMaterial({ size: 0.2, vertexColors: true }),
  );
  confetti.visible = false;
  scene.add(confetti);
  const dynamicRoots = new Set([
    sky,
    water.mesh,
    fall,
    lantern,
    stage,
    confetti,
    ...animated.map((a) => a.obj),
    ...insects.map((a) => a.g),
  ]);
  scene.updateMatrixWorld(true);
  const batches = new Map(),
    originals = [];
  scene.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh || !obj.material.isMeshStandardMaterial) return;
    let ancestor = obj;
    while (ancestor) {
      if (dynamicRoots.has(ancestor)) return;
      ancestor = ancestor.parent;
    }
    const key = obj.material.uuid;
    const geometry = obj.geometry.clone().applyMatrix4(obj.matrixWorld);
    if (!batches.has(key)) batches.set(key, { material: obj.material, geometries: [] });
    batches.get(key).geometries.push(geometry);
    originals.push(obj);
  });
  for (const { material: mat, geometries } of batches.values()) {
    const merged = mergeGeometries(geometries);
    if (merged) {
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
    geometries.forEach((g) => g.dispose());
  }
  originals.forEach((m) => m.removeFromParent());
  const cameraObstacles = [
    { x: -10, y: 4, z: 0, r: 5 },
    { x: -38, y: 8, z: -54, r: 8 },
    { x: 40, y: 5, z: -36, r: 3.8 },
    { x: 51, y: 5, z: -36, r: 3.8 },
    { x: 28, y: 8, z: -60, r: 5 },
    ...colliders
      .filter((c) => c.r < 2)
      .map((c) => ({ ...c, y: terrainHeight(c.x, c.z) + 4.5, r: 1.8 })),
  ];
  return {
    platforms,
    colliders,
    cameraObstacles,
    grass,
    sun,
    update(dt, t, p, finale) {
      water.update(t);
      grass.update(t, p);
      fallMat.uniforms.time.value = t;
      animated.forEach((a) => {
        if (a.type === 'cloud') a.obj.position.y = a.base + Math.sin(t * 0.2 + a.phase) * 0.4;
        else {
          a.obj.rotation.y = t * 0.6;
          a.obj.children.forEach((r, i) => (r.position.y = (i * 1.6 + t * 1.7) % 9));
        }
      });
      insects.forEach(({ g, x, z, phase }) => {
        g.position.x = x + Math.sin(t * 0.6 + phase) * 1.8;
        g.position.z = z + Math.cos(t * 0.5 + phase) * 1.5;
        g.position.y = terrainHeight(x, z) + 2 + Math.sin(t + phase) * 0.4;
        g.children.forEach((w, i) => (w.rotation.y = Math.sin(t * 14 + phase) * (i ? 1 : -1)));
      });
      lanternStar.rotation.y = t * 0.35;
      confetti.visible = finale;
      if (finale) {
        lanternLight.intensity = 30;
        lights.forEach((l) => (l.material.emissiveIntensity = 1.6));
        for (let i = 0; i < 600; i++) {
          confettiPos[i * 3 + 1] -= dt * (1 + (i % 3));
          confettiPos[i * 3] += Math.sin(t + i) * dt * 0.4;
          if (confettiPos[i * 3 + 1] < 18) confettiPos[i * 3 + 1] = 42;
        }
        confettiGeo.attributes.position.needsUpdate = true;
      }
    },
    setQuality(low) {
      grass.setQuality(low);
      sun.castShadow = !low;
    },
  };
}
