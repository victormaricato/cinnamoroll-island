import * as THREE from 'three';
export function terrainHeight(x, z) {
  const r = Math.hypot(x, z);
  const base = 1.8 + 0.65 * Math.sin(x * 0.075) * Math.cos(z * 0.09) + 0.3 * Math.sin(z * 0.16);
  const pond = Math.hypot(x - 22, z - 3);
  const pondDip = 2.9 * Math.max(0, 1 - Math.max(0, pond - 10) / 8);
  const beach = Math.max(0, (r - 76) * 0.22);
  return base - pondDip - beach;
}
export function createTerrain(scene) {
  const geo = new THREE.PlaneGeometry(230, 230, 180, 180);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position,
    colors = [];
  const grass = new THREE.Color('#568d4e'),
    sand = new THREE.Color('#f2db9c'),
    deep = new THREE.Color('#63b9a4');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      h = terrainHeight(x, z);
    pos.setY(i, h);
    const c =
      h < 0.7
        ? sand.clone()
        : grass
            .clone()
            .lerp(
              new THREE.Color('#245f4c'),
              Math.max(0, Math.sin(x * 0.14) * Math.cos(z * 0.13)) * 0.7,
            );
    const grotto = 1 - THREE.MathUtils.smoothstep(Math.hypot(x - 28, z + 56), 4, 11);
    c.lerp(new THREE.Color('#26344e'), grotto);
    if (h < -0.8) c.lerp(deep, 0.4);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
  );
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}
