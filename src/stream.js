import * as THREE from 'three';
import { terrainHeight } from './terrain.js';

export function createStream(scene) {
  const curve = new THREE.CatmullRomCurve3(
    [
      [46, -30],
      [52, -28],
      [56, -23],
      [63, -20],
      [72, -22],
      [79, -18],
      [85, -15],
    ].map(([x, z]) => new THREE.Vector3(x, 0, z)),
  );
  const positions = [],
    uvs = [],
    indices = [];
  const segments = 64;
  const point = new THREE.Vector3(),
    tangent = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPoint(t, point);
    curve.getTangent(t, tangent);
    const width = 0.65 + Math.sin(t * 13) * 0.12 + t * 0.22;
    for (const side of [-1, 1]) {
      const x = point.x + tangent.z * width * side;
      const z = point.z - tangent.x * width * side;
      positions.push(x, Math.max(0.69, terrainHeight(x, z) + 0.055), z);
      uvs.push((side + 1) / 2, t * 36);
    }
    if (i < segments) {
      const start = i * 2;
      indices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      time: { value: 0 },
      waterColor: { value: new THREE.Color('#61bfba') },
    },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    fog: true,
    vertexShader: `
      varying vec2 vFlow;
      varying vec3 vWorld;
      #include <fog_pars_vertex>
      void main(){
        vFlow=uv;
        vec4 world=modelMatrix*vec4(position,1.);
        vWorld=world.xyz;
        vec4 mvPosition=viewMatrix*world;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float time;
      uniform vec3 waterColor;
      varying vec2 vFlow;
      varying vec3 vWorld;
      #include <fog_pars_fragment>
      void main(){
        float flow=vFlow.y-time*1.4;
        float crossWave=sin(flow*3.2+sin(vFlow.x*13.+flow))*.055;
        vec3 normal=normalize(vec3(crossWave,1.,cos(flow*4.)*.07));
        float fresnel=pow(1.-abs(dot(normalize(cameraPosition-vWorld),normal)),4.);
        vec3 color=mix(waterColor,vec3(.62,.81,.79),fresnel*.45);
        float bank=pow(abs(vFlow.x-.5)*2.,8.);
        float rapid=smoothstep(.72,.98,sin(flow*5.+sin(vFlow.x*10.)))*(.35+.65*pow(abs(sin(vFlow.y*.8)),6.));
        float foam=clamp(bank*.38+rapid*.48,0.,.7);
        color=mix(color,vec3(.84,.94,.88),foam);
        gl_FragColor=vec4(color,.82);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'meandering-stream';
  mesh.renderOrder = 3;
  scene.add(mesh);
  const banks = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshStandardMaterial({ color: '#b9b5a3', roughness: 0.92 }),
    24,
  );
  const transform = new THREE.Object3D();
  for (let i = 0; i < banks.count; i++) {
    const t = (Math.floor(i / 2) + 0.5) / 12;
    const side = i % 2 ? 1 : -1;
    curve.getPoint(t, point);
    curve.getTangent(t, tangent);
    const width = 0.85 + Math.sin(t * 13) * 0.12 + t * 0.22;
    const x = point.x + tangent.z * width * side;
    const z = point.z - tangent.x * width * side;
    const size = 0.22 + (i % 4) * 0.065;
    transform.position.set(x, Math.max(0.65, terrainHeight(x, z)) + size * 0.14, z);
    transform.rotation.set(i * 0.3, i * 2.4, i * 0.17);
    transform.scale.set(size * 1.4, size * 0.6, size);
    transform.updateMatrix();
    banks.setMatrixAt(i, transform.matrix);
  }
  banks.castShadow = false;
  banks.receiveShadow = true;
  banks.name = 'stream-bank-stones';
  banks.computeBoundingSphere();
  scene.add(banks);
  return {
    mesh,
    banks,
    update(time) {
      material.uniforms.time.value = time;
    },
  };
}
