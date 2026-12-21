import * as THREE from 'three';
import { terrainHeight } from './terrain.js';
import { random } from './art.js';
export function createGrass(scene) {
  const rand = random(813);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [-0.065, 0, 0, 0.065, 0, 0, -0.025, 0.4, 0.07, 0.055, 0.4, 0.07, 0.12, 0.85, 0.24],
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
    emissive: '#72925a',
    emissiveIntensity: 0.12,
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
    const key = `${Math.floor(x / 24)},${Math.floor(z / 24)}`;
    if (!tiles.has(key)) tiles.set(key, []);
    return tiles.get(key);
  };
  const d = new THREE.Object3D();
  let n = 0;
  for (let i = 0; i < 22000 && n < 12000; i++) {
    const x = (rand() - 0.5) * 158,
      z = (rand() - 0.5) * 158,
      h = terrainHeight(x, z);
    if (
      h < 1 ||
      Math.hypot(x - 28, z + 56) < 7 ||
      rand() > 0.55 + 0.3 * Math.sin(x * 0.25) * Math.cos(z * 0.23) ||
      Math.hypot(x, z) > 79 ||
      (Math.abs(x + 9) < 7 && Math.abs(z - 4) < 8) ||
      (Math.abs(x) < 2 && z < 20 && z > -40)
    )
      continue;
    d.position.set(x, h, z);
    d.rotation.y = rand() * Math.PI;
    d.scale.set(0.65 + rand() * 0.8, 0.35 + rand() * 0.65, 1);
    d.updateMatrix();
    const color = new THREE.Color().lerpColors(
      new THREE.Color('#598b67'),
      new THREE.Color('#b7cb7a'),
      rand() * 0.65 + 0.25 * Math.sin(x * 0.2) ** 2,
    );
    makeTile(x, z).push({ matrix: d.matrix.clone(), color });
    n++;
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
