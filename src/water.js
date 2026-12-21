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
    shallowColor: { value: new THREE.Color('#62cbbd') },
    deepColor: { value: new THREE.Color('#246f8d') },
    skyColor: { value: new THREE.Color('#d6e8ef') },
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
        float absorption = 1. - exp(-depth * .35);
        vec3 transmitted = mix(shallowColor, deepColor, absorption);
        float causticA = sin(p.x * 2.8 + sin(p.y * 2.4 + time * .7));
        float causticB = sin(p.y * 2.7 - sin(p.x * 2.2 - time * .6));
        float caustics = pow(max(0., 1. - abs(causticA + causticB) * 1.7), 9.);
        transmitted += vec3(.12, .18, .13) * caustics * exp(-depth * .28);
        vec3 reflected = mix(skyColor, vec3(1., .85, .64), pow(max(0., normal.z + .2), 2.) * .25);
        if (hasCapture > .5) {
          vec2 refractUV = vRefraction.xy / max(vRefraction.w, .001) + slope * .035;
          vec2 reflectUV = vReflection.xy / max(vReflection.w, .001) + slope * .025;
          vec3 refractedScene = texture2D(refractionMap, clamp(refractUV, .002, .998)).rgb;
          refractedScene *= exp(-vec3(.3, .08, .045) * depth);
          transmitted = mix(refractedScene, transmitted, .52 + absorption * .36);
          reflected = mix(reflected, texture2D(reflectionMap, clamp(reflectUV, .002, .998)).rgb, .74);
        }
        vec3 color = mix(transmitted, reflected, fresnel * .58);
        vec3 sunDirection = normalize(vec3(-.5, .74, .44));
        float glitter = pow(max(0., dot(normal, normalize(sunDirection + view))), 170.);
        color += vec3(1., .78, .44) * glitter * .7;
        float shore = (1. - smoothstep(.02, .38, depth)) * smoothstep(-.03, .15, depth);
        float foamPattern = .45 + .55 * sin(p.x * 3.2 + sin(p.y * 2.4) + time * 1.5);
        float foam = shore * smoothstep(.25, .8, foamPattern) * .46;
        color = mix(color, vec3(.87, .96, .9), foam);
        float underwater = step(cameraPosition.y, .62);
        color = mix(color, vec3(.18, .54, .59) + reflected * .28, underwater * .65);
        gl_FragColor = vec4(color, (mix(.77, .97, absorption) + foam * .05) * surfaceOpacity);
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
      if (player) uniforms.rippleOrigin.value.copy(player);
    },
    setWaves(value) {
      uniforms.waveStrength.value = THREE.MathUtils.clamp(Number(value) || 0, 0, 2);
    },
    setQuality(value) {
      const next = typeof value === 'boolean' ? (value ? 'low' : 'high') : value;
      if (!WATER_QUALITY[next]) throw new Error(`Unsupported water quality: ${value}`);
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
      const previousXR = renderer.xr.enabled;
      capturing = true;
      mesh.visible = false;
      renderer.shadowMap.autoUpdate = false;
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
      heightMap.dispose();
      mesh.geometry.dispose();
      material.dispose();
      mesh.removeFromParent();
    },
  };
}
