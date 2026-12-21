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
  function geometry(segments) {
    const geo = new THREE.PlaneGeometry(230, 230, segments, segments);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position,
      colors = [];
    const grass = new THREE.Color('#71b981'),
      sand = new THREE.Color('#d8e4bc'),
      deep = new THREE.Color('#249d9c'),
      shade = new THREE.Color('#398b77');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i),
        h = terrainHeight(x, z);
      pos.setY(i, h);
      const c =
        h < 0.7
          ? sand.clone()
          : grass.clone().lerp(shade, Math.max(0, Math.sin(x * 0.14) * Math.cos(z * 0.13)) * 0.82);
      const grotto = 1 - THREE.MathUtils.smoothstep(Math.hypot(x - 28, z + 56), 4, 11);
      c.lerp(new THREE.Color('#26344e'), grotto);
      if (h < -0.8) c.lerp(deep, 0.4);
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }
  const high = geometry(112),
    low = geometry(56);
  const mesh = new THREE.Mesh(
    high,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
  );
  const cloudWindTime = { value: 0 };
  mesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.cloudWindTime = cloudWindTime;
    shader.vertexShader =
      'varying vec2 cloudPosition;varying float meadowHeight;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ncloudPosition = (modelMatrix * vec4(position, 1.)).xz;meadowHeight=position.y;',
    );
    shader.fragmentShader =
      'uniform float cloudWindTime;varying vec2 cloudPosition;varying float meadowHeight;\n' +
      shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
float cloudShape = sin(cloudPosition.x * .045 + cloudWindTime * .08) * sin(cloudPosition.y * .035 + cloudWindTime * .04);
float cloudShade = smoothstep(.1, .75, cloudShape);
diffuseColor.rgb *= 1. - 0.08 * cloudShade;
float meadow = smoothstep(.7, 1.25, meadowHeight);
float moss = sin(cloudPosition.x * .63 + sin(cloudPosition.y * .42)) * sin(cloudPosition.y * .71);
diffuseColor.rgb *= 1. - meadow * .13 * smoothstep(-.25, .8, moss);
vec2 cell = floor(cloudPosition * 3.2);
float seed = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
vec2 fleckPosition = fract(cloudPosition * 3.2) - vec2(.3 + seed * .4, .5);
float fleckShape = length(fleckPosition * vec2(1., 2.6));
float fleck = (1. - smoothstep(.075, .075 + max(fwidth(fleckShape), .025), fleckShape)) * step(.72, seed);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.22, 1.13, .93), fleck * meadow * .65);`,
    );
  };
  mesh.userData.updateWind = (time) => {
    cloudWindTime.value = time;
  };
  mesh.userData.setQuality = (quality) => {
    mesh.geometry = quality === 'low' ? low : high;
  };
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}
