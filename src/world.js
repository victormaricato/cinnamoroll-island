import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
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
  sphereGeo,
  createStorybookGroves,
} from './art.js';
import { createTerrain, terrainHeight } from './terrain.js';
import { createWater } from './water.js';
import { createGrass, isMeadowPlantingSpot, meadowPathDistance, MEADOW_ROUTES } from './grass.js';
import { festivalDusk, createLightShafts, createPetals } from './atmosphere.js';
import { createWaterfall } from './stream.js';
export function createWorld(scene) {
  const rand = random(99),
    platforms = [],
    colliders = [],
    animated = [],
    lights = [];
  const terrain = createTerrain(scene);
  const water = createWater(scene),
    grass = createGrass(scene);
  const hemi = new THREE.HemisphereLight('#e0edff', '#82958c', 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0d8', 2.0);
  sun.position.set(-35, 65, 38);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -28,
    right: 28,
    top: 28,
    bottom: -28,
    near: 1,
    far: 160,
  });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);
  scene.add(sun.target);
  const rim = new THREE.DirectionalLight('#fff0e5', 1.1);
  rim.position.set(25, 25, 32);
  scene.add(rim);
  let dusk = 0;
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
  const cloudEntries = animated.filter((a) => a.type === 'cloud');
  const skyClouds = new THREE.InstancedMesh(
    cloudEntries[0].obj.children[0].geometry,
    cloudEntries[0].obj.children[0].material,
    cloudEntries.length,
  );
  skyClouds.frustumCulled = false;
  cloudEntries.forEach((entry, i) => {
    entry.obj.updateMatrix();
    skyClouds.setMatrixAt(i, entry.obj.matrix);
    entry.obj.removeFromParent();
  });
  scene.add(skyClouds);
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
        const m = new THREE.Mesh(
          new THREE.CircleGeometry(r * (1 + 0.09 * Math.sin(s * 2.7 + x)), 12),
          material(color),
        );
        m.rotation.x = -Math.PI / 2;
        m.position.set(x + Math.sin(s * 1.9) * 0.12, terrainHeight(x, z) + 0.035, z);
        scene.add(m);
      }
    }
  }
  for (const route of MEADOW_ROUTES.slice(0, 3)) path(route);
  const rockGeometry = new THREE.IcosahedronGeometry(1, 2);
  const rockPosition = rockGeometry.attributes.position;
  for (let i = 0; i < rockPosition.count; i++) {
    const x = rockPosition.getX(i),
      y = rockPosition.getY(i),
      z = rockPosition.getZ(i);
    const displacement = 1 + 0.12 * Math.sin(x * 11 + z * 7) * Math.cos(y * 9);
    rockPosition.setXYZ(i, x * displacement, y * displacement, z * displacement);
  }
  // Keep the original radial normals: a non-indexed polyhedron would otherwise
  // recompute a separate flat normal on every face of the same boulder.
  function rock(parent, color, x, y, z, sx, sy, sz) {
    const m = new THREE.Mesh(rockGeometry, material(color, { roughness: 0.96 }));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.y = (x + z) * 0.63;
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const hills = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 24, 16),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }),
    48,
  );
  const hillTransform = new THREE.Object3D();
  for (let i = 0; i < 48; i++) {
    const a = ((i % 24) / 24) * Math.PI * 2;
    const far = i >= 24;
    const radius = far ? 215 : 155;
    hillTransform.position.set(Math.sin(a) * radius, -5, Math.cos(a) * radius);
    hillTransform.scale.set(28 + rand() * 12, (far ? 14 : 10) + rand() * 9, 14 + rand() * 8);
    hillTransform.rotation.y = a;
    hillTransform.updateMatrix();
    hills.setMatrixAt(i, hillTransform.matrix);
    hills.setColorAt(i, new THREE.Color(far ? '#8dbbc7' : i % 2 ? '#75baa9' : '#82b6b6'));
  }
  const hillHigh = hills.geometry;
  const hillLow = new THREE.SphereGeometry(1, 12, 8);
  hills.name = 'layered-horizon';
  scene.add(hills);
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
    const window = box(cafe, '#f7ce8d', s * 2.5, 2.1, 3.04, 1.6, 1.65, 0.08);
    window.material = material('#ffe0a0', {
      emissive: '#ffbf68',
      emissiveIntensity: 0.48,
      roughness: 0.3,
    });
    box(cafe, '#c08c64', s * 2.5, 1.2, 3.25, 1.95, 0.18, 0.5);
    for (let j = 0; j < 3; j++) {
      ellipsoid(cafe, '#8fae7b', s * 2.5 - 0.55 + j * 0.55, 1.32, 3.32, 0.25, 0.15, 0.17);
      ellipsoid(cafe, '#f7b4bd', s * 2.5 - 0.55 + j * 0.55, 1.5, 3.35, 0.14, 0.13, 0.14);
    }
    box(cafe, '#fff5d6', s * 2.5, 2.1, 3.12, 1.7, 0.09, 0.1);
    box(cafe, '#fff5d6', s * 2.5, 2.1, 3.12, 0.09, 1.7, 0.1);
  }
  box(cafe, '#8b624d', 0, 1.4, 3.04, 1.5, 2.8, 0.15);
  ellipsoid(cafe, '#ffd879', 0.45, 1.4, 3.16, 0.08, 0.08, 0.07);
  textSign(cafe, 'CAFÉ DO MOCHA', 0, 4.7, 4.58, 4.6, 1);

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
  box(cafe, '#b98261', 0, 0.65, 4.25, 4.5, 1.3, 0.95);
  box(cafe, '#f7dfb3', 0, 1.35, 4.25, 4.8, 0.16, 1.2);
  box(cafe, '#bd8d68', 0, 2.65, 3.32, 4.5, 0.13, 0.65);
  for (let shelf = 0; shelf < 2; shelf++) {
    const y = shelf ? 2.82 : 1.6,
      z = shelf ? 3.35 : 4.35;
    for (let i = 0; i < 7; i++) {
      const x = -1.8 + i * 0.6;
      const bun = ellipsoid(cafe, i % 2 ? '#e2a775' : '#f4cc94', x, y, z, 0.24, 0.17, 0.23);
      bun.material = material(i % 2 ? '#e2a775' : '#f4cc94', { roughness: 0.56 });
      tube(
        cafe,
        '#fff0ce',
        [
          [x - 0.14, y + 0.12, z + 0.15],
          [x, y + 0.2, z + 0.14],
          [x + 0.14, y + 0.12, z + 0.15],
        ],
        0.025,
      );
    }
  }
  textSign(cafe, 'QUENTINHOS COMO UM ABRAÇO', 0, 0.85, 4.75, 3.5, 0.48);
  for (const side of [-1, 1]) {
    const lamp = ellipsoid(cafe, '#ffdda1', side * 3.5, 2.9, 4.15, 0.19, 0.32, 0.19, {
      emissive: '#ffd187',
      emissiveIntensity: 1.1,
    });
    cylinder(cafe, '#94694e', side * 3.5, 3.22, 4.15, 0.28, 0.2, 0.15);
    lights.push(lamp);
  }
  colliders.push({ x: -10, z: 0, r: 4.4 });
  for (let i = 0; i < 3; i++) {
    const x = -20 + i * 6,
      z = 13.5 + (i % 2) * 4,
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
      box(scene, '#e6b994', x + s * 1.9, h + 1, z, 0.12, 0.85, 0.8);
      const cup = cylinder(scene, '#fff4df', x + s * 0.55, h + 1.63, z + 0.35, 0.13, 0.1, 0.3, 10);
      cup.material = material('#fff4df', { roughness: 0.25 });
      cylinder(scene, '#9c694e', x + s * 0.55, h + 1.79, z + 0.35, 0.105, 0.105, 0.015, 10);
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
  const contactMaterial = new THREE.MeshBasicMaterial({
    color: '#475c55',
    transparent: true,
    opacity: 0.17,
    depthWrite: false,
  });
  function contact(x, z, radius) {
    const geometry = new THREE.CircleGeometry(radius, 24);
    geometry.rotateX(-Math.PI / 2);
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++)
      pos.setY(i, terrainHeight(x + pos.getX(i), z + pos.getZ(i)) + 0.045);
    const shadow = new THREE.Mesh(geometry, contactMaterial);
    shadow.position.set(x, 0, z);
    scene.add(shadow);
  }
  const foliageGeometry = new THREE.IcosahedronGeometry(1, 1);
  const heroFoliageGeometry = new THREE.IcosahedronGeometry(1, 2);
  for (const geometry of [foliageGeometry, heroFoliageGeometry]) {
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const r = 1 + 0.17 * Math.sin(x * 8 + z * 5) * Math.cos(y * 9);
      p.setXYZ(i, x * r, y * r, z * r);
    }
    const normals = geometry.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const n = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).normalize();
      normals.setXYZ(i, n.x, n.y, n.z);
    }
  }
  const windUniform = { value: 0 };
  const foliageMaterials = ['#399776', '#63b986', '#a3cf88', '#438f83'].map((color) => {
    const mat = material(color, { roughness: 0.92 });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.windTime = windUniform;
      shader.vertexShader =
        'uniform float windTime;varying vec3 leafPosition;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nleafPosition = position;transformed.x += sin(windTime * .8 + position.x * .7 + position.z * .4) * .08;',
      );
      shader.fragmentShader = 'varying vec3 leafPosition;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nfloat mottling = sin(leafPosition.x * 14.) * sin(leafPosition.y * 17. + leafPosition.z * 11.);diffuseColor.rgb *= .94 + mottling * .1;',
      );
    };
    return mat;
  });
  function tree(x, z, s = 1, hero = false) {
    contact(x, z, 2.4 * s);
    const h = terrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, h, z);
    g.scale.setScalar(s);
    scene.add(g);
    const bark = '#b78e6c';
    cylinder(g, bark, 0, 2.4, 0, 0.23, 0.61, 4.8, 8);
    for (let j = 0; j < 5; j++) {
      const a = j * 2.399;
      tube(
        g,
        bark,
        [
          [0, 1.8 + j * 0.35, 0],
          [Math.cos(a) * 0.8, 3.4 + j * 0.28, Math.sin(a) * 0.8],
          [Math.cos(a) * 1.9, 4.1 + j * 0.33, Math.sin(a) * 1.9],
        ],
        0.12 + (4 - j) * 0.018,
      );
    }
    for (let j = 0; j < (hero ? 18 : 19); j++) {
      const a = j * 2.399,
        radius = 0.6 + (j % 4) * 0.54;
      const leaf = new THREE.Mesh(
        hero ? heroFoliageGeometry : foliageGeometry,
        foliageMaterials[j % 4],
      );
      leaf.position.set(
        Math.cos(a) * radius,
        4.3 + Math.sin(j * 1.7) * 0.65 + (j % 3) * 0.52,
        Math.sin(a) * radius,
      );
      leaf.scale.set(0.76 + rand() * 0.45, 0.58 + rand() * 0.61, 0.73 + rand() * 0.43);
      leaf.rotation.set(rand() * 0.4, a, rand() * 0.4);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      leaf.userData.lowOmit = j % 2 === 1;
      g.add(leaf);
    }
    if (hero) {
      const curl = [];
      for (let i = 0; i < 36; i++) {
        const a = i * 0.21,
          r = 1.12 - i * 0.023;
        curl.push([Math.cos(a) * r, 4.8 + Math.sin(a) * r, 2.15]);
      }
      tube(g, '#d6b58a', curl, 0.12);
      for (let j = 0; j < 5; j++) {
        const a = j * 1.26;
        tube(
          g,
          bark,
          [
            [0, 0.4, 0],
            [Math.cos(a) * 0.7, 0.14, Math.sin(a) * 0.7],
            [Math.cos(a) * 1.4, 0.04, Math.sin(a) * 1.4],
          ],
          0.17,
        );
      }
    }
    colliders.push({ x, z, r: 0.65 * s });
  }
  const placementRandom = random(99);
  // Preserve the original layout after its 24 clouds consumed four random values each.
  for (let i = 0; i < 96; i++) placementRandom();
  for (let i = 0; i < 90; i++) {
    const a = placementRandom() * Math.PI * 2,
      r = 35 + placementRandom() * 43,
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
    tree(x, z, 0.7 + placementRandom() * 0.65);
    placementRandom(); // The original tree consumed one color sample.
  }
  tree(-23, 6, 1.15, true);
  tree(6, -9, 1.1, true);
  tree(-31, 16, 1.3, true);
  tree(38, 19, 0.9);
  tree(5, 28, 1.2);
  // Batched blossoms, leaves, and river pebbles.
  const flowerGeo = new THREE.CircleGeometry(1, 5);
  flowerGeo.rotateX(-Math.PI / 2);
  flowerGeo.attributes.position.setY(0, 0.2);
  flowerGeo.computeVertexNormals();
  const flowerMat = material('#ffffff');
  const petals = new THREE.InstancedMesh(flowerGeo, flowerMat, 4200),
    stems = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.035, 0.045, 0.6, 5),
      material('#5a9f69'),
      840,
    );
  const d = new THREE.Object3D();
  let f = 0;
  const plantingRandom = random(2241);
  const banks = [];
  for (let i = 0; i < 2400 && banks.length < 110; i++) {
    const x = (plantingRandom() - 0.5) * 125;
    const z = (plantingRandom() - 0.5) * 125;
    if (isMeadowPlantingSpot(x, z) && meadowPathDistance(x, z) < 7) banks.push([x, z]);
  }
  for (let i = 0; i < 840; i++) {
    const bank = banks[i % banks.length];
    const x = bank[0] + (plantingRandom() - 0.5) * 3.5;
    const z = bank[1] + (plantingRandom() - 0.5) * 3.5;
    const h = terrainHeight(x, z);
    if (!isMeadowPlantingSpot(x, z, 2.05)) continue;
    d.position.set(x, h + 0.3, z);
    d.rotation.set(0, 0, 0);
    d.scale.set(1, 1, 1);
    d.updateMatrix();
    stems.setMatrixAt(f, d.matrix);
    const color = new THREE.Color(
      ['#fff1a1', '#ff8fba', '#a39aee', '#fbcff0', '#78d9eb'][Math.floor(i / 7) % 5],
    );
    for (let j = 0; j < 5; j++) {
      const a = (j / 5) * Math.PI * 2;
      d.position.set(x + Math.cos(a) * 0.18, h + 0.63, z + Math.sin(a) * 0.18);
      d.scale.set(0.18, 0.06, 0.14);
      d.updateMatrix();
      petals.setMatrixAt(f * 5 + j, d.matrix);
      petals.setColorAt(f * 5 + j, color);
    }
    f++;
  }
  stems.count = f;
  petals.count = f * 5;
  scene.add(stems, petals);
  const fernVertices = [];
  for (let j = 0; j < 8; j++) {
    const y = 0.1 + j * 0.1,
      reach = 0.26 * Math.sin(((j + 1) / 9) * Math.PI);
    for (const side of [-1, 1]) {
      fernVertices.push(0, y, y * 0.3, side * reach, y + 0.06, y * 0.5, 0, y + 0.11, y * 0.3);
    }
  }
  const fernGeometry = new THREE.BufferGeometry();
  fernGeometry.setAttribute('position', new THREE.Float32BufferAttribute(fernVertices, 3));
  fernGeometry.computeVertexNormals();
  const fernMat = material('#689e7c', {
    side: THREE.DoubleSide,
    roughness: 0.9,
    emissive: '#39684a',
    emissiveIntensity: 0.1,
  });
  const ferns = new THREE.InstancedMesh(fernGeometry, fernMat, 840);
  let fernCount = 0;
  for (let i = 0; i < 140; i++) {
    const rootBank = i >= 110;
    const a = i * 2.399;
    const bank = banks[i % banks.length];
    const x = rootBank ? -38 + Math.cos(a) * 11.5 : bank[0] + Math.sin(i) * 1.4;
    const z = rootBank ? -54 + Math.sin(a) * 11.5 : bank[1] + Math.cos(i) * 1.4;
    const h = terrainHeight(x, z);
    if (!isMeadowPlantingSpot(x, z, 2.4)) continue;
    for (let k = 0; k < 6; k++) {
      d.position.set(x, h + 0.08, z);
      d.rotation.set(0.45 + rand() * 0.3, (k * Math.PI) / 3, 0);
      d.scale.setScalar(1.1 + rand() * 0.9);
      d.updateMatrix();
      ferns.setMatrixAt(fernCount++, d.matrix);
    }
  }
  ferns.count = fernCount;
  ferns.receiveShadow = true;
  scene.add(ferns);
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
  textSign(scene, 'CORRENTE DE AR ↑', 13, 3.2, 9, 3.3, 0.85);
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
    for (let j = 0; j < 4; j++)
      rock(
        scene,
        ['#93aaa2', '#aebcb0', '#c5cab6'][j % 3],
        x + Math.sin(j * 2) * 0.7,
        1.4 + j * 2.2,
        -36 - j * 0.15,
        3.4 - j * 0.12,
        2.7,
        3.3,
      );
    rock(scene, '#b4c69c', x, 10, -36, 3.3, 1.6, 3.4);
  }
  for (let j = 0; j < 5; j++)
    rock(
      scene,
      j % 2 ? '#bac6b1' : '#97b6a2',
      40 + j * 2.7,
      9.9 + Math.sin(j) * 0.45,
      -37,
      2.2,
      1.3,
      3,
    );
  for (let j = 0; j < 6; j++) ellipsoid(scene, '#91b68c', 40 + j * 2.1, 11.1, -38.7, 1.5, 0.5, 1.2);
  // Trail leaves along the rock lips, away from the playable stepping stones.
  // These share the scenery batches and never change the gameplay RNG.
  for (const x of [40, 51]) {
    for (let i = -3; i <= 3; i++) {
      const offset = i * 0.72;
      const z = -36 + Math.sqrt(11.56 - offset * offset);
      const drop = 2 + (((i + 3) * 5 + x) % 4);
      for (let j = 0; j < drop; j++) {
        const side = j % 2 ? 1 : -1;
        const leaf = ellipsoid(
          scene,
          ['#528e68', '#71ac77', '#98c77e'][(j + i + 3) % 3],
          x + offset + side * 0.12,
          10.52 - j * 0.37,
          z - j * 0.045,
          0.32,
          0.51,
          0.21,
        );
        leaf.rotation.z = side * 0.64;
      }
      if (i % 2 === 0)
        ellipsoid(scene, i ? '#ffd4aa' : '#f3a6b6', x + offset, 10.24, z + 0.22, 0.19, 0.22, 0.16);
    }
  }
  const waterfall = createWaterfall(scene);
  const fall = waterfall.mesh;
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
    rock(
      scene,
      i % 2 ? '#526b71' : '#465c6b',
      28 + Math.cos(a) * 8,
      4,
      -57 - Math.sin(a) * 6,
      3,
      4.8,
      3,
    );
  }
  rock(scene, '#567078', 28, 8, -60, 8, 1.8, 5);
  const prism = new THREE.CylinderGeometry(0.24, 0.28, 0.8, 6);
  prism.translate(0, 0.4, 0);
  const tip = new THREE.ConeGeometry(0.24, 0.36, 6);
  tip.translate(0, 0.98, 0);
  const crystalGeometry = mergeGeometries([prism, tip]);
  prism.dispose();
  tip.dispose();
  const crystals = new THREE.InstancedMesh(
    crystalGeometry,
    material('#ffffff', {
      emissive: '#35b7c0',
      emissiveIntensity: 0.18,
      roughness: 0.3,
      metalness: 0.18,
    }),
    96,
  );
  for (let i = 0; i < 24; i++) {
    const x = 27 + Math.sin(i * 1.8) * 4;
    const z = -45 - i * 0.8;
    const h = terrainHeight(x, z);
    for (let j = 0; j < 4; j++) {
      const a = j * 2.4 + i;
      d.position.set(x + Math.cos(a) * (j ? 0.42 : 0), h, z + Math.sin(a) * (j ? 0.42 : 0));
      d.rotation.set(Math.cos(a) * 0.18, a, Math.sin(a) * 0.26);
      const size = j ? 0.55 + (j % 2) * 0.4 : 1.25 + (i % 3) * 0.38;
      d.scale.set(size, size * 1.3, size);
      d.updateMatrix();
      crystals.setMatrixAt(i * 4 + j, d.matrix);
      crystals.setColorAt(i * 4 + j, new THREE.Color(['#76e5db', '#b8a5ee', '#4fc6dc'][i % 3]));
    }
  }
  crystals.name = 'grotto-crystal-clusters';
  crystals.receiveShadow = true;
  scene.add(crystals);
  const glow = new THREE.PointLight('#54eadb', 13, 16);
  glow.position.set(24, 4.5, -58);
  scene.add(glow);
  platforms.push({ x: 28, z: -56, y: 3, r: 2.3 });
  cylinder(scene, '#3d526b', 28, 2.6, -56, 2.3, 2.5, 0.8);
  // Giant cinnamon roots wrap a real climbable spiral around the summit.
  const sx = -38,
    sz = -54;
  rock(scene, '#bc9d7d', sx, 7.5, sz, 7.7, 9.4, 7.7);
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4;
    rock(
      scene,
      j % 2 ? '#a89079' : '#d0b28b',
      sx + Math.cos(a) * 5.8,
      5 + (j % 3) * 2,
      sz + Math.sin(a) * 5.8,
      3,
      5.3 + (j % 2),
      3,
    );
    rock(scene, '#9db78d', sx + Math.cos(a) * 6.5, 16.8, sz + Math.sin(a) * 6.5, 2, 1.3, 2);
  }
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
  const summitGround = cylinder(scene, '#a6bd83', sx, 17.6, sz, 7.5, 7.7, 0.8, 40);
  const summitPositions = summitGround.geometry.attributes.position;
  for (let i = 0; i < summitPositions.count; i++) {
    const x = summitPositions.getX(i),
      z = summitPositions.getZ(i),
      a = Math.atan2(z, x);
    const scallop = 1 + 0.035 * (0.5 + 0.5 * Math.sin(a * 9));
    summitPositions.setX(i, x * scallop);
    summitPositions.setZ(i, z * scallop);
  }
  summitGround.geometry.computeVertexNormals();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      x = sx + Math.cos(a) * 6.8,
      z = sz + Math.sin(a) * 6.8;
    rock(scene, i % 2 ? '#b9c49e' : '#dfcbb0', x, 18.1, z, 0.7, 0.28, 0.55);
    if (i % 3 !== 0) {
      for (let k = 0; k < 3; k++) {
        const fern = new THREE.Mesh(fernGeometry, fernMat);
        fern.position.set(x, 18.2, z);
        fern.rotation.set(0.5, k * 2.1 + a, 0);
        fern.scale.setScalar(0.8);
        scene.add(fern);
      }
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = Math.PI + (i * Math.PI) / 4;
    const x = sx + Math.cos(a) * 6.7,
      z = sz + Math.sin(a) * 6.7;
    cylinder(scene, '#b89071', x, 19.5, z, 0.065, 0.095, 3);
    if (i > 0) {
      const prev = a - Math.PI / 4,
        px = sx + Math.cos(prev) * 6.7,
        pz = sz + Math.sin(prev) * 6.7;
      tube(
        scene,
        '#aa8c70',
        [
          [px, 21, pz],
          [(px + x) / 2, 20.4, (pz + z) / 2],
          [x, 21, z],
        ],
        0.02,
      );
      for (let j = 1; j < 6; j++) {
        const t = j / 6,
          xx = px + (x - px) * t,
          zz = pz + (z - pz) * t;
        const bulb = ellipsoid(
          scene,
          '#ffe2ad',
          xx,
          21 - Math.sin(t * Math.PI) * 0.6,
          zz,
          0.1,
          0.14,
          0.1,
          { emissive: '#ffcb83', emissiveIntensity: 1.2 },
        );
        lights.push(bulb);
        if (j % 2) {
          const flagGeometry = new THREE.BufferGeometry();
          flagGeometry.setAttribute(
            'position',
            new THREE.Float32BufferAttribute([-0.22, 0, 0, 0.22, 0, 0, 0, -0.45, 0], 3),
          );
          flagGeometry.computeVertexNormals();
          const flag = new THREE.Mesh(
            flagGeometry,
            material(j % 3 ? '#edb0af' : '#b6ced2', { side: THREE.DoubleSide }),
          );
          flag.position.set(xx, 20.83 - Math.sin(t * Math.PI) * 0.6, zz);
          flag.rotation.y = -a + 0.3;
          scene.add(flag);
        }
      }
    }
  }
  for (const side of [-1, 1]) {
    const x = sx + side * 4.5;
    cylinder(scene, '#c69672', x, 18.55, sz, 0.11, 0.17, 1.1);
    cylinder(scene, '#f3dab1', x, 19.12, sz, 0.8, 0.8, 0.13, 16);
    for (let j = 0; j < 3; j++)
      ellipsoid(scene, '#efc28e', x - 0.35 + j * 0.35, 19.3, sz, 0.18, 0.13, 0.18);
  }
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
  const butterflyGeo = new THREE.CircleGeometry(0.14, 8);
  const insects = [];
  const insectWings = new THREE.InstancedMesh(
    butterflyGeo,
    material('#ffffff', { side: THREE.DoubleSide, emissive: '#f3c77e', emissiveIntensity: 0.12 }),
    60,
  );
  insectWings.frustumCulled = false;
  scene.add(insectWings);
  for (let i = 0; i < 30; i++) {
    const g = new THREE.Group();
    const x = (rand() - 0.5) * 90,
      z = (rand() - 0.5) * 80;
    g.position.set(x, Math.max(0.65, terrainHeight(x, z)) + 2, z);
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
    g.updateMatrixWorld(true);
    g.children.forEach((wing, j) => {
      insectWings.setMatrixAt(i * 2 + j, wing.matrixWorld);
      insectWings.setColorAt(i * 2 + j, new THREE.Color(i % 2 ? '#ffe0a0' : '#f59eac'));
    });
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
  const atmospherePositions = new Float32Array(240 * 3);
  const atmosphereColors = new Float32Array(240 * 3);
  const atmosphereBase = [];
  for (let i = 0; i < 240; i++) {
    const pond = i < 70,
      mist = i >= 190;
    const x = mist ? 42 + rand() * 7 : pond ? 22 + (rand() - 0.5) * 29 : (rand() - 0.5) * 110;
    const z = mist ? -34 + rand() * 3 : pond ? 3 + (rand() - 0.5) * 27 : (rand() - 0.5) * 105;
    const y = mist ? 1.3 + rand() * 2.2 : Math.max(0.9, terrainHeight(x, z)) + 0.5 + rand() * 3.5;
    atmosphereBase.push({ x, y, z, mist });
    atmospherePositions.set([x, y, z], i * 3);
    const color = new THREE.Color(mist ? '#d9f1e6' : pond ? '#e2e9a8' : '#f2d6b1');
    atmosphereColors.set(color.toArray(), i * 3);
  }
  const atmosphereGeo = new THREE.BufferGeometry();
  atmosphereGeo.setAttribute('position', new THREE.BufferAttribute(atmospherePositions, 3));
  atmosphereGeo.setAttribute('color', new THREE.BufferAttribute(atmosphereColors, 3));
  const atmosphere = new THREE.Points(
    atmosphereGeo,
    new THREE.ShaderMaterial({
      uniforms: { pointScale: { value: 110 } },
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      vertexShader:
        'uniform float pointScale;varying vec3 glowColor;void main(){glowColor=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(pointScale/(-p.z),1.5,11.);gl_Position=projectionMatrix*p;}',
      fragmentShader:
        'varying vec3 glowColor;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.);gl_FragColor=vec4(glowColor,a*.65);}',
    }),
  );
  scene.add(atmosphere);
  createStorybookGroves(scene, terrainHeight);
  const driftingPetals = createPetals(scene);
  const shafts = createLightShafts(scene);
  const dynamicRoots = new Set([
    terrain,
    water.mesh,
    fall,
    lantern,
    confetti,
    ...animated.map((a) => a.obj),
    ...insects.map((a) => a.g),
  ]);
  const sharedSceneryMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
  });
  const sharedFoliageMaterial = foliageMaterials[0].clone();
  sharedFoliageMaterial.color.set('#ffffff');
  sharedFoliageMaterial.vertexColors = true;
  sharedFoliageMaterial.onBeforeCompile = foliageMaterials[0].onBeforeCompile;
  const colorize = (source, color, matrix) => {
    const geometry = source.index ? source.toNonIndexed() : source.clone();
    geometry.applyMatrix4(matrix);
    const count = geometry.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colors.set([color.r, color.g, color.b], i * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (!geometry.attributes.uv)
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
    return geometry;
  };
  let sceneryQuality = 'high';
  scene.updateMatrixWorld(true);
  const batches = new Map(),
    originals = [],
    sceneryLods = [];
  const lowSphere = new THREE.SphereGeometry(1, 8, 5);
  const lowFoliage = new THREE.IcosahedronGeometry(1, 0);
  const lowRock = new THREE.IcosahedronGeometry(1, 1);
  const lowTubes = new Map();
  const lowTube = (geometry) => {
    if (!lowTubes.has(geometry)) {
      const p = geometry.parameters;
      lowTubes.set(
        geometry,
        new THREE.TubeGeometry(
          p.path,
          Math.max(6, Math.ceil(p.tubularSegments / 3)),
          p.radius,
          4,
          p.closed,
        ),
      );
    }
    return lowTubes.get(geometry);
  };
  scene.traverse((obj) => {
    if (
      !obj.isMesh ||
      obj.isInstancedMesh ||
      (!obj.material.isMeshStandardMaterial && obj.material !== contactMaterial)
    )
      return;
    let ancestor = obj;
    while (ancestor) {
      if (dynamicRoots.has(ancestor)) return;
      ancestor = ancestor.parent;
    }
    const position = new THREE.Vector3().setFromMatrixPosition(obj.matrixWorld);
    const mat = obj.material;
    const foliage = foliageMaterials.includes(mat);
    const shared =
      foliage ||
      (mat.isMeshStandardMaterial &&
        !mat.map &&
        !mat.transparent &&
        mat.emissive.getHex() === 0 &&
        !foliageMaterials.includes(mat) &&
        mat.side === THREE.FrontSide);
    const spatial = shared || foliageMaterials.includes(mat) || mat.roughness === 0.96;
    const key =
      (foliage ? 'foliage' : shared ? 'shared' : mat.uuid) +
      (spatial ? `:${Math.floor(position.x / 48)}:${Math.floor(position.z / 48)}` : '');
    const geometry = shared
      ? colorize(obj.geometry, mat.color, obj.matrixWorld)
      : obj.geometry.clone().applyMatrix4(obj.matrixWorld);
    if (!batches.has(key))
      batches.set(key, {
        material: foliage ? sharedFoliageMaterial : shared ? sharedSceneryMaterial : mat,
        geometries: [],
        lowGeometries: [],
        spatial,
      });
    const batch = batches.get(key);
    batch.geometries.push(geometry);
    const source =
      obj.geometry.type === 'TubeGeometry'
        ? lowTube(obj.geometry)
        : obj.geometry === sphereGeo
          ? lowSphere
          : obj.geometry === foliageGeometry || obj.geometry === heroFoliageGeometry
            ? lowFoliage
            : obj.geometry === rockGeometry
              ? lowRock
              : obj.geometry;
    if (!obj.userData.lowOmit)
      batch.lowGeometries.push(
        shared
          ? colorize(source, mat.color, obj.matrixWorld)
          : source.clone().applyMatrix4(obj.matrixWorld),
      );
    originals.push(obj);
  });
  const indexedBatch = (geometries) => {
    const merged = mergeGeometries(geometries);
    if (!merged) return null;
    const indexed = mergeVertices(merged, 0.0001);
    merged.dispose();
    return indexed;
  };
  for (const { material: mat, geometries, lowGeometries, spatial } of batches.values()) {
    const merged = indexedBatch(geometries);
    if (merged) {
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = !mat.transparent;
      mesh.receiveShadow = true;
      mesh.name = 'static-scenery-tile';
      merged.computeBoundingSphere();
      sceneryLods.push({
        mesh,
        high: merged,
        low: indexedBatch(lowGeometries),
        spatial,
        sphere: merged.boundingSphere,
      });
      scene.add(mesh);
    }
    geometries.forEach((g) => g.dispose());
    lowGeometries.forEach((g) => g.dispose());
  }
  lowSphere.dispose();
  lowFoliage.dispose();
  lowRock.dispose();
  lowTubes.forEach((geometry) => geometry.dispose());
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
    water,
    getDusk: () => dusk,
    update(dt, t, p, finale) {
      water.update(t, p);
      dusk = festivalDusk(p, finale);
      hemi.color.set('#e0edff').lerp(new THREE.Color('#b5a6ef'), dusk);
      hemi.groundColor.set('#82958c').lerp(new THREE.Color('#624478'), dusk);
      hemi.intensity = 1.15 - dusk * 0.35;
      rim.color.set('#fff0e5').lerp(new THREE.Color('#ffb9dd'), dusk);
      rim.intensity = 1.1 - dusk * 0.2;
      skyClouds.material.color.set('#fff7ed').lerp(new THREE.Color('#d0b7e8'), dusk);

      for (const batch of sceneryLods) {
        batch.mesh.visible =
          sceneryQuality !== 'low' ||
          !batch.spatial ||
          batch.sphere.center.distanceTo(p) - batch.sphere.radius < 65;
      }
      windUniform.value = t;
      terrain.userData.updateWind(t);
      for (let i = 0; i < atmosphereBase.length; i++) {
        const a = atmosphereBase[i];
        atmospherePositions[i * 3] = a.x + Math.sin(t * 0.25 + i) * (a.mist ? 0.45 : 1.3);
        atmospherePositions[i * 3 + 1] = a.y + Math.sin(t * 0.6 + i * 0.7) * 0.3;
        atmospherePositions[i * 3 + 2] = a.z + Math.cos(t * 0.3 + i * 0.8) * 0.5;
      }
      atmosphereGeo.attributes.position.needsUpdate = true;
      grass.update(t, p);
      waterfall.update(t);
      shafts.update(t);
      driftingPetals.update(t);
      animated.forEach((a) => {
        if (a.type === 'cloud') a.obj.position.y = a.base + Math.sin(t * 0.2 + a.phase) * 0.4;
        else {
          a.obj.rotation.y = t * 0.6;
          a.obj.children.forEach((r, i) => (r.position.y = (i * 1.6 + t * 1.7) % 9));
        }
      });
      cloudEntries.forEach((entry, i) => {
        entry.obj.updateMatrix();
        skyClouds.setMatrixAt(i, entry.obj.matrix);
      });
      skyClouds.instanceMatrix.needsUpdate = true;
      insects.forEach(({ g, x, z, phase }) => {
        g.position.x = x + Math.sin(t * 0.6 + phase) * 1.8;
        g.position.z = z + Math.cos(t * 0.5 + phase) * 1.5;
        g.position.y = Math.max(0.65, terrainHeight(x, z)) + 2 + Math.sin(t + phase) * 0.4;
        g.children.forEach((w, i) => (w.rotation.y = Math.sin(t * 14 + phase) * (i ? 1 : -1)));
        g.updateMatrixWorld(true);
        g.children.forEach((wing, j) => insectWings.setMatrixAt(phase * 2 + j, wing.matrixWorld));
      });
      insectWings.instanceMatrix.needsUpdate = true;
      lanternStar.rotation.y = t * 0.35;
      confetti.visible = finale;
      if (finale) {
        lanternLight.intensity = 45;
        lanternStar.material.emissiveIntensity = 0.65;
        lights.forEach((l) => (l.material.emissiveIntensity = 1.6));
        for (let i = 0; i < 600; i++) {
          confettiPos[i * 3 + 1] -= dt * (1 + (i % 3));
          confettiPos[i * 3] += Math.sin(t + i) * dt * 0.4;
          if (confettiPos[i * 3 + 1] < 18) confettiPos[i * 3 + 1] = 42;
        }
        confettiGeo.attributes.position.needsUpdate = true;
      }
    },
    setQuality(value) {
      const quality = value === true ? 'low' : value === false ? 'high' : value;
      sceneryQuality = quality;
      hills.geometry = quality === 'low' ? hillLow : hillHigh;
      grass.setQuality(quality);
      sceneryLods.forEach(({ mesh, high, low }) => {
        mesh.geometry = quality === 'low' && low ? low : high;
      });
      stems.count = Math.floor(f * (quality === 'low' ? 0.45 : 1));
      petals.count = stems.count * 5;
      ferns.count = Math.floor(fernCount * (quality === 'low' ? 0.55 : 1));
      atmosphereGeo.setDrawRange(0, quality === 'low' ? 100 : 240);
      shafts.setQuality(quality);
      driftingPetals.setQuality(quality);
      waterfall.setQuality(quality);
      terrain.userData.setQuality(quality);
      water.setQuality?.(quality);
      const size = quality === 'low' ? 1024 : 2048;
      if (sun.shadow.mapSize.x !== size) {
        sun.shadow.mapSize.set(size, size);
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
      }
      sun.castShadow = true;
      insectWings.count = quality === 'low' ? 20 : 60;
    },
  };
}
