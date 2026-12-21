import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const mats = new Map();
export function material(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!mats.has(key))
    mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...opts }));
  return mats.get(key);
}
export const sphereGeo = new THREE.SphereGeometry(1, 20, 14);
export function ellipsoid(parent, color, x, y, z, sx, sy, sz, opts = {}) {
  const m = new THREE.Mesh(sphereGeo, material(color, opts));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function box(parent, color, x, y, z, sx, sy, sz, rotation = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material(color));
  m.position.set(x, y, z);
  m.rotation.y = rotation;
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function cylinder(parent, color, x, y, z, rt, rb, h, segments = 12) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segments), material(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function tube(parent, color, points, radius = 0.15) {
  const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const m = new THREE.Mesh(new THREE.TubeGeometry(path, 32, radius, 7, false), material(color));
  m.castShadow = true;
  parent.add(m);
  return m;
}
export function textSign(
  parent,
  text,
  x,
  y,
  z,
  width = 5,
  height = 1.4,
  bg = '#fff2d3',
  fg = '#754d3c',
) {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 192);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 744, 168);
  ctx.font = '900 70px ui-rounded, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fg;
  ctx.fillText(text, 384, 100, 710);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({ map, roughness: 1, side: THREE.DoubleSide }),
  );
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
export function starMesh(color = '#ffe696', radius = 0.5) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5,
      r = i % 2 ? radius * 0.46 : radius;
    const x = Math.cos(a) * r,
      y = Math.sin(a) * r;
    i ? shape.lineTo(x, y) : shape.moveTo(x, y);
  }
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: radius * 0.28,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: radius * 0.1,
    bevelThickness: radius * 0.1,
  });
  return new THREE.Mesh(
    g,
    material(color, { metalness: 0.25, roughness: 0.25, emissive: color, emissiveIntensity: 0.15 }),
  );
}
let cloudGeometry;
export function cloud(parent, x, y, z, s = 1) {
  if (!cloudGeometry) {
    const pieces = [];
    for (let i = 0; i < 7; i++) {
      const transform = new THREE.Matrix4().compose(
        new THREE.Vector3((i - 3) * 0.8, Math.sin(i * 2) * 0.2, Math.cos(i * 3) * 0.35),
        new THREE.Quaternion(),
        new THREE.Vector3(1, 0.6 + (i % 3) * 0.18, 0.9),
      );
      pieces.push(sphereGeo.clone().applyMatrix4(transform));
    }
    cloudGeometry = mergeGeometries(pieces);
    pieces.forEach((g) => g.dispose());
  }
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(cloudGeometry, material('#fff7e8'));
  mesh.receiveShadow = true;
  group.add(mesh);
  group.position.set(x, y, z);
  group.scale.setScalar(s);
  parent.add(group);
  return group;
}
export function random(seed = 493) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
