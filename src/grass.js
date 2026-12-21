import * as THREE from 'three';
import { terrainHeight } from './terrain.js';
import { random } from './art.js';
import { MAZE_ROUTE } from './quests.js';

export const MEADOW_ROUTES = [
  [[0, 16], [-6, 7], ...MAZE_ROUTE],
  [
    [-6, 7],
    [6, 12],
    [12, 12],
    [35, 17],
    [40, -10],
    [38, -24],
    [36, -47],
    [28, -56],
  ],
  [
    [-6, 7],
    [-10, -24],
    [-22, -40],
    [-30, -41],
  ],
  [
    [12, 12],
    [13, 6],
  ],
];
const routeSegments = MEADOW_ROUTES.flatMap((route) =>
  route.slice(1).map((b, i) => {
    const a = route[i],
      dx = b[0] - a[0],
      dz = b[1] - a[1];
    return { x: a[0], z: a[1], dx, dz, length: Math.hypot(dx, dz) };
  }),
);

export function meadowPathDistance(x, z) {
  let distance = Infinity;
  for (const s of routeSegments) {
    const t = THREE.MathUtils.clamp(((x - s.x) * s.dx + (z - s.z) * s.dz) / s.length ** 2, 0, 1);
    distance = Math.min(distance, Math.hypot(x - s.x - s.dx * t, z - s.z - s.dz * t));
  }
  return distance;
}

export function isMeadowPlantingSpot(x, z, clearance = 2.2) {
  return (
    terrainHeight(x, z) > 1 &&
    Math.hypot(x, z) < 79 &&
    Math.hypot(x - 28, z + 56) > 7 &&
    Math.hypot(x + 7, z - 7) > 10.5 &&
    !(Math.abs(x + 10) < 5.2 && Math.abs(z) < 4.5) &&
    Math.hypot(x + 38, z + 54) > 10 &&
    meadowPathDistance(x, z) > clearance
  );
}

export function createGrass(scene) {
  const rand = random(813);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [-0.045, 0, 0, 0.045, 0, 0, -0.015, 0.45, 0.08, 0.05, 0.45, 0.08, 0.22, 0.85, 0.32],
      3,
    ),
  );
  geo.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  geo.computeVertexNormals();
  const uniforms = { uTime: { value: 0 }, uPlayer: { value: new THREE.Vector3() } };
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    side: THREE.DoubleSide,
    roughness: 1,
    emissive: '#4b9a79',
    emissiveIntensity: 0.08,
  });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = 'uniform float uTime; uniform vec3 uPlayer;\n' + s.vertexShader;
    s.vertexShader = s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
vec4 wp=instanceMatrix*vec4(position,1.);float tip=position.y/.85;float nearP=1.-smoothstep(0.,2.7,distance(wp.xz,uPlayer.xz));transformed.x+=sin(uTime*1.7+wp.x*.5+wp.z*.3)*.18*tip*tip+nearP*(wp.x-uPlayer.x)*tip*.4; transformed.z+=cos(uTime+wp.z)*.09*tip+nearP*(wp.z-uPlayer.z)*tip*.4;`,
    );
  };
  const tiles = new Map();
  const makeTile = (x, z) => {
    const key = `${Math.floor(x / 28)},${Math.floor(z / 28)}`;
    if (!tiles.has(key)) tiles.set(key, []);
    return tiles.get(key);
  };
  const d = new THREE.Object3D();
  const shade = new THREE.Color('#367f69'),
    sunlit = new THREE.Color('#94ce82');
  let n = 0;
  for (let i = 0; i < 6500 && n < 9200; i++) {
    let x, z;
    if (i < 2300) {
      const segment = routeSegments[i % routeSegments.length],
        t = rand();
      const side = i % 2 ? 1 : -1,
        margin = side * (2.6 + rand() * 3.8);
      x = segment.x + segment.dx * t - (segment.dz / segment.length) * margin;
      z = segment.z + segment.dz * t + (segment.dx / segment.length) * margin;
    } else {
      x = (rand() - 0.5) * 150;
      z = (rand() - 0.5) * 150;
    }
    if (!isMeadowPlantingSpot(x, z, 2.5)) continue;
    const rotation = rand() * Math.PI * 2,
      height = 0.55 + rand() * 0.7;
    const color = new THREE.Color().lerpColors(shade, sunlit, rand() * 0.78);
    for (let blade = 0; blade < 4 && n < 9200; blade++) {
      const a = rotation + blade * 2.4;
      const bx = x + Math.cos(a) * 0.2,
        bz = z + Math.sin(a) * 0.2;
      if (!isMeadowPlantingSpot(bx, bz)) continue;
      d.position.set(bx, terrainHeight(bx, bz), bz);
      d.rotation.y = a;
      d.scale.set(0.7 + rand() * 0.55, height * (0.72 + rand() * 0.4), 1);
      d.updateMatrix();
      makeTile(bx, bz).push({ matrix: d.matrix.clone(), color });
      n++;
    }
  }
  const meshes = [];
  for (const entries of tiles.values()) {
    const mesh = new THREE.InstancedMesh(geo, mat, entries.length);
    entries.forEach((entry, i) => {
      mesh.setMatrixAt(i, entry.matrix);
      mesh.setColorAt(i, entry.color);
    });
    mesh.userData.fullCount = entries.length;
    mesh.computeBoundingSphere();
    mesh.boundingSphere.radius += 2;
    mesh.receiveShadow = true;
    scene.add(mesh);
    meshes.push(mesh);
  }
  let quality = 'high',
    density = 1;
  const applyDensity = () => {
    const scale = quality === 'low' ? 0.38 : quality === 'ultra' ? 1 : 0.82;
    for (const mesh of meshes) mesh.count = Math.floor(mesh.userData.fullCount * scale * density);
  };
  applyDensity();
  return {
    update(t, p) {
      uniforms.uTime.value = t;
      uniforms.uPlayer.value.copy(p);
    },
    getState() {
      return {
        quality,
        density,
        count: meshes.reduce((sum, mesh) => sum + mesh.count, 0),
        tiles: meshes.length,
      };
    },
    setQuality(value) {
      quality = value === true ? 'low' : value === false ? 'high' : value;
      applyDensity();
    },
    setDensity(value) {
      density = THREE.MathUtils.clamp(value, 0, 1);
      applyDensity();
    },
  };
}
