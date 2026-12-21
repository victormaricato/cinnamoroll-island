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
      waterColor: { value: new THREE.Color('#39cbbc') },
    },
    side: THREE.DoubleSide,
    forceSinglePass: true,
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
        vec3 color=mix(waterColor,vec3(.38,.74,.77),fresnel*.32);
        float bank=pow(abs(vFlow.x-.5)*2.,8.);
        float rapid=smoothstep(.72,.98,sin(flow*5.+sin(vFlow.x*10.)))*(.35+.65*pow(abs(sin(vFlow.y*.8)),6.));
        float foam=clamp(bank*.23+rapid*.37,0.,.65);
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
    new THREE.MeshStandardMaterial({ color: '#9bbaad', roughness: 0.92 }),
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

export function createWaterfall(scene) {
  const time = { value: 0 };
  const material = new THREE.ShaderMaterial({
    name: 'Cachoeira Sussurro',
    transparent: true,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    depthWrite: false,
    fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), time },
    vertexShader: `
      uniform float time;
      varying vec2 vFlow;
      #include <fog_pars_vertex>
      void main() {
        vFlow = uv;
        vec3 p = position;
        p.x += sin(uv.y * 7. - time * 1.2 + uv.x * 11.) * .1;
        p.z += sin(uv.x * 9. + uv.y * 13. - time * 3.4) * .16;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float time;
      varying vec2 vFlow;
      #include <fog_pars_fragment>
      void main() {
        float down = vFlow.y * 14. + time * 4.2;
        float bend = sin(down * .68 + vFlow.x * 12.) * .65 + sin(down * 1.7) * .18;
        float ribbon = .5 + .5 * sin(vFlow.x * 43. + bend);
        float broken = .5 + .5 * sin(down * 1.9 + sin(vFlow.x * 31. + down * .4));
        float wisps = smoothstep(.62, .96, ribbon) * (.3 + .7 * broken);
        float foam = pow(.5 + .5 * sin(down * 3.1 + vFlow.x * 51.), 13.);
        float edge = smoothstep(0., .08, vFlow.x) * smoothstep(0., .08, 1. - vFlow.x);
        float foot = pow(1. - vFlow.y, 4.);
        float spray = smoothstep(.72, .99, sin(vFlow.x * 178. + bend * .7)) * broken;
        wisps = clamp(wisps + spray * .43, 0., 1.);
        vec3 color = mix(vec3(.12, .55, .57), vec3(.63, .9, .84), wisps * .7 + foam * .3 + foot * .2);
        gl_FragColor = vec4(color, (.28 + wisps * .45 + foam * .1 + foot * .21) * edge);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 10, 22, 18), material);
  mesh.name = 'waterfall-curtain';
  mesh.position.set(45.5, 6, -33.8);
  mesh.renderOrder = 3;
  scene.add(mesh);
  const foamMaterial = new THREE.ShaderMaterial({
    uniforms: { time, rainbowStrength: { value: 0.12 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float time;
      varying vec2 vUv;
      varying float phase;
      varying float mistLayer;
      void main() {
        vUv = uv;
        mistLayer = step(1.8, instanceMatrix[3].y);
        phase = instanceMatrix[3].x * 2.1;
        vec3 p = position;
        p.xy *= 1. + sin(time * 1.8 + phase) * .14;
        vec4 center = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
        center.xy += p.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
        center.x += sin(time * .23 + phase) * .35 * mistLayer;
        center.y += sin(time * .34 + phase * .7) * .2 * mistLayer;
        gl_Position = projectionMatrix * center;
      }`,
    fragmentShader: `
      uniform float time;
      uniform float rainbowStrength;
      varying vec2 vUv;
      varying float phase;
      varying float mistLayer;
      void main() {
        float d = length((vUv - .5) * 2.);
        float opacity = pow(max(0., 1. - d * d), 2.) * (.37 + .09 * sin(time + phase));
        vec3 mistColor = vec3(.73, .91, .88);
        float arc = length(vec2((vUv.x-.5)*1.45, vUv.y+.22));
        float band = (arc - .95) * 17.;
        float ribbon = exp(-band * band);
        vec3 rainbow = .5 + .5*cos(vec3(0.,2.1,4.2)+(arc-.86)*42.);
        mistColor = mix(mistColor, rainbow, ribbon*rainbowStrength*mistLayer);
        gl_FragColor = vec4(mistColor, opacity*mix(1.,.44,mistLayer));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const foam = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), foamMaterial, 36);
  foam.name = 'waterfall-foam-bank';
  const transform = new THREE.Object3D();
  for (let i = 0; i < foam.count; i++) {
    const mist = i >= 15;
    transform.position.set(
      41.8 + (i % 8) * 1.05,
      mist ? 2.1 + (i % 4) * 0.55 : 1.2 + Math.floor(i / 8) * 0.45,
      mist ? -34.2 + (i % 3) * 1.25 : -33.1 + Math.sin(i * 2.1) * 0.45,
    );
    transform.scale.set(
      mist ? 1.3 + (i % 3) * 0.35 : 0.55 + (i % 3) * 0.16,
      mist ? 0.8 + (i % 4) * 0.2 : 0.3 + (i % 4) * 0.12,
      1,
    );
    transform.updateMatrix();
    foam.setMatrixAt(i, transform.matrix);
  }
  foam.computeBoundingSphere();
  foam.renderOrder = 4;
  scene.add(foam);
  return {
    mesh,
    foam,
    setQuality(quality) {
      foam.count = quality === 'low' ? 15 : 36;
    },
    update(value) {
      time.value = value;
    },
  };
}
