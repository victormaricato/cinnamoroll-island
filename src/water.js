import * as THREE from 'three';
import { terrainHeight } from './terrain.js';

const LEVEL = 0.65;
const WATER_QUALITY = {
  low: { segments: 24, size: 0, interval: Infinity },
  high: { segments: 48, size: 384, interval: 0.2 },
  ultra: { segments: 64, size: 512, interval: 0.14 },
};

function bathymetry() {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const height = terrainHeight((x / (size - 1) - 0.5) * 256, (z / (size - 1) - 0.5) * 256);
      const offset = (z * size + x) * 4;
      const encoded = Math.round(THREE.MathUtils.clamp((height + 32) / 40, 0, 1) * 65535);
      data[offset] = encoded >> 8;
      data[offset + 1] = encoded & 255;
      data[offset + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createWater(scene) {
  const heightMap = bathymetry();
  const uniforms = {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    time: { value: 0 },
    waveStrength: { value: 1 },
    surfaceOpacity: { value: 1 },
    shallowColor: { value: new THREE.Color('#28dbc5') },
    deepColor: { value: new THREE.Color('#087f9f') },
    skyColor: { value: new THREE.Color('#84dce7') },
    heightMap: { value: heightMap },
    reflectionMap: { value: null },
    refractionMap: { value: null },
    hasCapture: { value: 0 },
    reflectionMatrix: { value: new THREE.Matrix4() },
    refractionMatrix: { value: new THREE.Matrix4() },
    rippleOrigin: { value: new THREE.Vector3(0, -20, 0) },
  };
  const material = new THREE.ShaderMaterial({
    name: 'Cinematic water',
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    fog: true,
    vertexShader: `
      uniform float time;
      uniform float waveStrength;
      uniform mat4 reflectionMatrix;
      uniform mat4 refractionMatrix;
      varying vec3 vWorld;
      varying vec4 vReflection;
      varying vec4 vRefraction;
      #include <fog_pars_vertex>
      void main() {
        vec3 p = position;
        float a = dot(p.xz, vec2(.19, .12)) + time * .72;
        float b = dot(p.xz, vec2(-.16, .24)) - time * .88;
        p.y += (sin(a) * .065 + sin(b) * .045) * waveStrength;
        p.xz += vec2(cos(a), cos(b)) * .035 * waveStrength;
        vec4 world = modelMatrix * vec4(p, 1.);
        vWorld = world.xyz;
        vReflection = reflectionMatrix * world;
        vRefraction = refractionMatrix * world;
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float time;
      uniform float waveStrength;
      uniform float surfaceOpacity;
      uniform vec3 shallowColor;
      uniform vec3 deepColor;
      uniform vec3 skyColor;
      uniform sampler2D heightMap;
      uniform sampler2D reflectionMap;
      uniform sampler2D refractionMap;
      uniform float hasCapture;
      uniform vec3 rippleOrigin;
      varying vec3 vWorld;
      varying vec4 vReflection;
      varying vec4 vRefraction;
      #include <fog_pars_fragment>
      void main() {
        vec2 p = vWorld.xz;
        vec2 terrainUV = clamp(p / 256. + .5, .001, .999);
        vec2 encoded = texture2D(heightMap, terrainUV).rg;
        float floorY = (encoded.r * 65280. + encoded.g * 255.) / 65535. * 40. - 32.;
        float depth = max(.02, .65 - floorY);
        if (floorY > .83) discard;
        vec2 slope = vec2(
          cos(p.x * .82 + p.y * .43 + time * .9) * .055 + sin(p.x * 1.9 - time * 1.1) * .024,
          sin(p.y * .93 - p.x * .3 - time * .74) * .065 + cos(p.y * 2.1 + time) * .021
        ) * waveStrength;
        float rippleDistance = length(p - rippleOrigin.xz);
        float rippleMask = exp(-rippleDistance * .45) * (1. - smoothstep(.5, 2.2, abs(rippleOrigin.y - .65)));
        slope += normalize(p - rippleOrigin.xz + .001) * sin(rippleDistance * 9. - time * 8.) * .11 * rippleMask;
        vec3 normal = normalize(vec3(-slope.x, 1., -slope.y));
        vec3 view = normalize(cameraPosition - vWorld);
        float fresnel = .035 + .965 * pow(1. - abs(dot(view, normal)), 4.5);
        float absorption = 1. - exp(-depth * .56);
        vec3 transmitted = mix(shallowColor, deepColor, absorption);
        float causticA = sin(p.x * 2.8 + sin(p.y * 2.4 + time * .7));
        float causticB = sin(p.y * 2.7 - sin(p.x * 2.2 - time * .6));
        float caustics = pow(max(0., 1. - abs(causticA + causticB) * 1.7), 9.);
        transmitted += vec3(.05, .10, .08) * caustics * exp(-depth * .28);
        vec3 reflected = mix(skyColor, vec3(1., .85, .64), pow(max(0., normal.z + .2), 2.) * .25);
        if (hasCapture > .5) {
          vec2 refractUV = vRefraction.xy / max(vRefraction.w, .001) + slope * .035;
          vec2 reflectUV = vReflection.xy / max(vReflection.w, .001) + slope * .025;
          vec3 refractedScene = texture2D(refractionMap, clamp(refractUV, .002, .998)).rgb;
          refractedScene *= exp(-vec3(.3, .08, .045) * depth);
          transmitted = mix(refractedScene, transmitted, .76 + absorption * .18);
          reflected = mix(reflected, texture2D(reflectionMap, clamp(reflectUV, .002, .998)).rgb, .48);
        }
        vec3 color = mix(transmitted, reflected, fresnel * .35);
        float ripples = pow(.5 + .5 * sin(rippleDistance * 9. - time * 8.), 12.) * rippleMask;
        color += vec3(.12, .28, .24) * ripples;
        vec3 sunDirection = normalize(vec3(-36., 18., -64.));
        float glitter = pow(max(0., dot(normal, normalize(sunDirection + view))), 170.);
        color += vec3(1., .78, .44) * glitter * .7;
        float shore = (1. - smoothstep(.08, .75, depth)) * smoothstep(-.03, .12, depth);
        float foamPattern = .45 + .55 * sin(p.x * 3.2 + sin(p.y * 2.4) + time * 1.5);
        float foam = shore * smoothstep(.2, .72, foamPattern) * .7;
        color = mix(color, vec3(.87, .96, .9), foam);
        float underwater = step(cameraPosition.y, .62);
        vec3 ceiling = mix(vec3(.025, .32, .38), vec3(.16, .67, .63), .5 + .5 * sin(p.x * .33 + p.y * .24 + time * .7));
        ceiling += vec3(.28, .43, .32) * caustics * .55;
        color = mix(color, ceiling, underwater);
        float ceilingOpacity = mix(.22, .45, fresnel);
        float opacity = mix((mix(.86, .98, absorption) + foam * .02) * surfaceOpacity, ceilingOpacity, underwater);
        gl_FragColor = vec4(color, opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  function geometry(segments) {
    const result = new THREE.PlaneGeometry(900, 900, segments, segments);
    result.rotateX(-Math.PI / 2);
    return result;
  }
  const mesh = new THREE.Mesh(geometry(WATER_QUALITY.high.segments), material);
  mesh.name = 'cinematic-water';
  mesh.position.y = LEVEL;
  mesh.renderOrder = 2;
  scene.add(mesh);
  const habitat = createPondHabitat(scene);

  let quality = 'high';
  let reflectionTarget;
  let refractionTarget;
  let lastCapture = -Infinity;
  let capturing = false;
  const mirrorCamera = new THREE.PerspectiveCamera();
  const normal = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const target = new THREE.Vector3();
  const plane = new THREE.Plane();
  const clip = new THREE.Vector4();
  const q = new THREE.Vector4();
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

  function allocateTargets(size) {
    reflectionTarget?.dispose();
    refractionTarget?.dispose();
    reflectionTarget = size
      ? new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType })
      : null;
    refractionTarget = size
      ? new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType })
      : null;
    uniforms.reflectionMap.value = reflectionTarget?.texture ?? null;
    uniforms.refractionMap.value = refractionTarget?.texture ?? null;
    uniforms.hasCapture.value = 0;
    lastCapture = -Infinity;
  }
  allocateTargets(WATER_QUALITY.high.size);

  return {
    mesh,
    update(time, player) {
      uniforms.time.value = time;
      habitat.update(time);
      if (player) uniforms.rippleOrigin.value.copy(player);
    },
    setWaves(value) {
      uniforms.waveStrength.value = THREE.MathUtils.clamp(Number(value) || 0, 0, 2);
    },
    setQuality(value) {
      const next = typeof value === 'boolean' ? (value ? 'low' : 'high') : value;
      if (!WATER_QUALITY[next]) throw new Error(`Qualidade da água não suportada: ${value}`);
      if (next === quality) return;
      quality = next;
      mesh.geometry.dispose();
      mesh.geometry = geometry(WATER_QUALITY[quality].segments);
      allocateTargets(WATER_QUALITY[quality].size);
    },
    render(renderer, renderScene, camera) {
      uniforms.surfaceOpacity.value = camera.position.y < LEVEL - 0.02 ? 0.12 : 1;
      const time = uniforms.time.value;
      if (
        capturing ||
        !reflectionTarget ||
        !mesh.visible ||
        time - lastCapture < WATER_QUALITY[quality].interval ||
        camera.position.y > 42 ||
        camera.position.y < LEVEL ||
        (Math.hypot(camera.position.x - 22, camera.position.z - 3) > 42 &&
          Math.hypot(camera.position.x, camera.position.z) < 65)
      )
        return;
      const previousTarget = renderer.getRenderTarget();
      const previousShadowUpdate = renderer.shadowMap.autoUpdate;
      const previousShadowNeedsUpdate = renderer.shadowMap.needsUpdate;
      const previousXR = renderer.xr.enabled;
      capturing = true;
      mesh.visible = false;
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = false;
      renderer.xr.enabled = false;
      try {
        camera.updateMatrixWorld();
        uniforms.refractionMatrix.value
          .copy(bias)
          .multiply(camera.projectionMatrix)
          .multiply(camera.matrixWorldInverse);
        renderer.setRenderTarget(refractionTarget);
        renderer.render(renderScene, camera);
        camera.getWorldDirection(direction);
        target.copy(camera.position).add(direction);
        target.y = 2 * LEVEL - target.y;
        mirrorCamera.position.copy(camera.position);
        mirrorCamera.position.y = 2 * LEVEL - camera.position.y;
        mirrorCamera.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(normal);
        mirrorCamera.lookAt(target);
        mirrorCamera.near = camera.near;
        mirrorCamera.far = camera.far;
        mirrorCamera.updateMatrixWorld();
        mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);
        uniforms.reflectionMatrix.value
          .copy(bias)
          .multiply(mirrorCamera.projectionMatrix)
          .multiply(mirrorCamera.matrixWorldInverse);
        plane
          .setFromNormalAndCoplanarPoint(normal, mesh.position)
          .applyMatrix4(mirrorCamera.matrixWorldInverse);
        clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
        const projection = mirrorCamera.projectionMatrix.elements;
        q.set(
          (Math.sign(clip.x) + projection[8]) / projection[0],
          (Math.sign(clip.y) + projection[9]) / projection[5],
          -1,
          (1 + projection[10]) / projection[14],
        );
        clip.multiplyScalar(2 / clip.dot(q));
        projection[2] = clip.x;
        projection[6] = clip.y;
        projection[10] = clip.z + 1 - 0.003;
        projection[14] = clip.w;
        mirrorCamera.projectionMatrixInverse.copy(mirrorCamera.projectionMatrix).invert();
        renderer.setRenderTarget(reflectionTarget);
        renderer.render(renderScene, mirrorCamera);
        uniforms.hasCapture.value = 1;
        lastCapture = time;
      } finally {
        mesh.visible = true;
        renderer.shadowMap.autoUpdate = previousShadowUpdate;
        renderer.shadowMap.needsUpdate = previousShadowNeedsUpdate;
        renderer.xr.enabled = previousXR;
        renderer.setRenderTarget(previousTarget);
        capturing = false;
      }
    },
    getState() {
      return {
        quality,
        reflectionSize: WATER_QUALITY[quality].size,
        reflections: WATER_QUALITY[quality].size > 0,
        waves: uniforms.waveStrength.value,
        triangles: mesh.geometry.index.count / 3,
        captured: Boolean(uniforms.hasCapture.value),
      };
    },
    dispose() {
      reflectionTarget?.dispose();
      refractionTarget?.dispose();
      habitat.dispose();
      heightMap.dispose();
      mesh.geometry.dispose();
      material.dispose();
      mesh.removeFromParent();
    },
  };
}

function createPondHabitat(scene) {
  const group = new THREE.Group();
  group.name = 'pond-habitat';
  scene.add(group);
  const time = { value: 0 };
  const transform = new THREE.Object3D();
  const blade = new THREE.PlaneGeometry(0.2, 1, 1, 3);
  blade.translate(0, 0.5, 0);
  const plants = new THREE.InstancedMesh(
    blade,
    new THREE.ShaderMaterial({
      uniforms: { time },
      side: THREE.DoubleSide,
      vertexShader: `
        uniform float time;
        varying float height;
        varying vec3 plantColor;
        void main() {
          vec3 p = position;
          height = p.y;
          plantColor = instanceColor;
          p.x += sin(time * 1.2 + instanceMatrix[3].x * 2. + p.y * 2.) * p.y * .16;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.);
        }`,
      fragmentShader: `
        varying float height;
        varying vec3 plantColor;
        void main() {
          gl_FragColor = vec4(plantColor * (.65 + height * .5), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
    168,
  );
  plants.name = 'pond-plant-clusters';
  for (let i = 0; i < plants.count; i++) {
    const cluster = Math.floor(i / 7);
    const angle = cluster * 2.39996;
    const radius = 5.5 + (cluster % 4) * 1.5;
    const x = 22 + Math.cos(angle) * radius + Math.sin(i * 4.7) * 0.55;
    const z = 3 + Math.sin(angle) * radius + Math.cos(i * 3.1) * 0.55;
    transform.position.set(x, terrainHeight(x, z) + 0.06, z);
    transform.rotation.set(0, i * 2.3, Math.sin(i) * 0.22);
    transform.scale.set(0.7 + (i % 3) * 0.3, 0.38 + (i % 5) * 0.14, 1);
    transform.updateMatrix();
    plants.setMatrixAt(i, transform.matrix);
    plants.setColorAt(i, new THREE.Color(['#258977', '#47b796', '#41aab1'][i % 3]));
  }
  plants.computeBoundingSphere();
  group.add(plants);
  const pebbles = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ roughness: 0.86 }),
    60,
  );
  pebbles.name = 'pond-pebble-clusters';
  for (let i = 0; i < pebbles.count; i++) {
    const angle = Math.floor(i / 4) * 2.39996;
    const radius = 4 + (Math.floor(i / 4) % 4) * 2;
    const x = 22 + Math.cos(angle) * radius + Math.sin(i * 4) * 0.8;
    const z = 3 + Math.sin(angle) * radius + Math.cos(i * 3) * 0.8;
    transform.position.set(x, terrainHeight(x, z) + 0.08, z);
    transform.rotation.set(i, i * 0.8, i * 0.2);
    const size = 0.12 + (i % 4) * 0.06;
    transform.scale.set(size * 1.5, size * 0.65, size);
    transform.updateMatrix();
    pebbles.setMatrixAt(i, transform.matrix);
    pebbles.setColorAt(i, new THREE.Color(['#5b9f9d', '#a1c6b4', '#83b9bd'][i % 3]));
  }
  pebbles.computeBoundingSphere();
  group.add(pebbles);
  const floor = new THREE.PlaneGeometry(24, 24, 24, 24);
  floor.rotateX(-Math.PI / 2);
  const positions = floor.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i) + 22,
      z = positions.getZ(i) + 3;
    positions.setXYZ(i, x, terrainHeight(x, z) + 0.11, z);
  }
  const caustics = new THREE.Mesh(
    floor,
    new THREE.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
      uniform float time;
      varying vec3 p;
      void main() {
        if (p.y > .4) discard;
        float a = sin(p.x * 3.1 + sin(p.z * 2.7 + time * .8));
        float b = sin(p.z * 3.3 - sin(p.x * 2.5 - time * .65));
        float light = pow(max(0., 1. - abs(a + b) * 1.65), 10.);
        gl_FragColor = vec4(.33, .87, .7, light * .25);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  caustics.name = 'pond-floor-caustics';
  group.add(caustics);
  const bubblesGeometry = new THREE.BufferGeometry();
  const bubblesPositions = new Float32Array(28 * 3);
  for (let i = 0; i < 28; i++)
    bubblesPositions.set(
      [22 + Math.sin(i * 2.4) * 9, -0.9 + (i % 7) * 0.2, 3 + Math.cos(i * 3.1) * 9],
      i * 3,
    );
  bubblesGeometry.setAttribute('position', new THREE.BufferAttribute(bubblesPositions, 3));
  const bubbles = new THREE.Points(
    bubblesGeometry,
    new THREE.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float time;void main(){vec3 p=position;p.y=-1.+mod(p.y+1.+time*.15,1.55);p.x+=sin(time+p.z)*.08;vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(28./-v.z,1.,7.);gl_Position=projectionMatrix*v;}`,
      fragmentShader: `void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(.55,.78,d)*(1.-smoothstep(.8,1.,d));gl_FragColor=vec4(.65,.96,.94,a*.4);}`,
    }),
  );
  bubbles.name = 'pond-bubbles';
  group.add(bubbles);
  return {
    update(value) {
      time.value = value;
    },
    dispose() {
      group.traverse((object) => {
        object.geometry?.dispose();
        object.material?.dispose();
      });
      group.removeFromParent();
    },
  };
}
