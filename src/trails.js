import * as THREE from 'three';

const CAPACITY = 160;
const STREAKS = 16;
const RIPPLES = 6;

export function createTrails(scene) {
  const positions = new Float32Array(CAPACITY * 3).fill(-10000);
  const colors = new Float32Array(CAPACITY * 3);
  const sizes = new Float32Array(CAPACITY);
  const opacity = new Float32Array(CAPACITY);
  const life = new Float32Array(CAPACITY);
  const duration = new Float32Array(CAPACITY);
  const velocity = new Float32Array(CAPACITY * 3);
  const geometry = new THREE.BufferGeometry();
  for (const [name, data, size] of [
    ['position', positions, 3],
    ['tint', colors, 3],
    ['size', sizes, 1],
    ['alpha', opacity, 1],
  ])
    geometry.setAttribute(
      name,
      new THREE.BufferAttribute(data, size).setUsage(THREE.DynamicDrawUsage),
    );
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { pixelRatio: { value: Math.min(globalThis.devicePixelRatio || 1, 1.5) } },
      vertexShader: `attribute vec3 tint; attribute float size; attribute float alpha;
      uniform float pixelRatio; varying vec3 vTint; varying float vAlpha;
      void main(){ vTint=tint;vAlpha=alpha; vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;gl_PointSize=pixelRatio*size*clamp(20./max(1.,-p.z),.25,2.); }`,
      fragmentShader: `varying vec3 vTint;varying float vAlpha;
      void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;
      gl_FragColor=vec4(vTint,vAlpha*pow(1.-r*r,2.));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    }),
  );
  points.name = 'movement-particles';
  points.frustumCulled = false;
  scene.add(points);

  const linePositions = new Float32Array(STREAKS * 6).fill(-10000);
  const lineLife = new Float32Array(STREAKS);
  const lineDirection = new Float32Array(STREAKS * 2);
  const lineGeometry = new THREE.BufferGeometry();
  lineGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(linePositions, 3).setUsage(THREE.DynamicDrawUsage),
  );
  const streaks = new THREE.LineSegments(
    lineGeometry,
    new THREE.LineBasicMaterial({
      color: '#d5f2ff',
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  streaks.frustumCulled = false;
  streaks.name = 'glide-streaks';
  scene.add(streaks);

  const rings = new THREE.InstancedMesh(
    new THREE.RingGeometry(0.94, 1, 32),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { tint: { value: new THREE.Color('#d6f7ff') } },
      vertexShader: `varying float fade;void main(){fade=instanceColor.r;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform vec3 tint;varying float fade;
      void main(){gl_FragColor=vec4(tint,fade*.42);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    }),
    RIPPLES,
  );
  rings.name = 'splash-ripples';
  rings.frustumCulled = false;
  rings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const rippleLife = new Float32Array(RIPPLES);
  const ripplePositions = new Float32Array(RIPPLES * 3);
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  transform.rotation.x = -Math.PI / 2;
  transform.scale.setScalar(0);
  transform.updateMatrix();
  for (let i = 0; i < RIPPLES; i++) {
    rings.setMatrixAt(i, transform.matrix);
    rings.setColorAt(i, color.setRGB(0, 0, 0));
  }
  scene.add(rings);
  let cursor = 0,
    streakCursor = 0,
    rippleCursor = 0,
    accumulator = 0,
    rippleTimer = 0;
  let lastX,
    lastZ,
    wasSwimming = false;
  const dust = new THREE.Color('#e5cc9e');
  const sparkle = new THREE.Color('#d8efff');

  function spawn(player, mode, t) {
    const i = cursor++ % CAPACITY,
      j = i * 3;
    const phase = i * 2.39996 + t;
    const spread = mode === 'glide' ? 1.5 : 0.38;
    positions[j] = player.x + Math.cos(phase) * spread;
    positions[j + 1] = player.y + (mode === 'glide' ? 1.9 : mode === 'swim' ? 0.35 : 0.1);
    positions[j + 2] = player.z + Math.sin(phase) * spread;
    velocity[j] = Math.cos(phase) * 0.22;
    velocity[j + 1] = mode === 'swim' ? 1.1 : 0.18;
    velocity[j + 2] = Math.sin(phase) * 0.22;
    life[i] = duration[i] = mode === 'glide' ? 0.7 : 0.55;
    sizes[i] = mode === 'dust' ? 13 : 8;
    (mode === 'dust' ? dust : sparkle).toArray(colors, j);
    if (mode === 'glide') {
      const k = streakCursor++ % STREAKS,
        at = k * 6;
      lineLife[k] = 0.28;
      for (let axis = 0; axis < 3; axis++)
        linePositions[at + axis] = linePositions[at + axis + 3] = positions[j + axis];
      const dx = player.x - (lastX ?? player.x),
        dz = player.z - (lastZ ?? player.z);
      const length = Math.hypot(dx, dz);
      lineDirection[k * 2] = length > 0.001 ? -dx / length : 0;
      lineDirection[k * 2 + 1] = length > 0.001 ? -dz / length : -1;
      linePositions[at + 3] += lineDirection[k * 2] * 0.65;
      linePositions[at + 5] += lineDirection[k * 2 + 1] * 0.65;
    }
  }

  return {
    points,
    streaks,
    rings,
    update(dt, t, player) {
      dt = Math.min(Math.max(dt, 0), 0.1);
      const distance = lastX === undefined ? 0 : Math.hypot(player.x - lastX, player.z - lastZ);
      const moving = distance > 0.012 && distance < 3;
      const mode = player.swimming
        ? 'swim'
        : player.gliding
          ? 'glide'
          : player.grounded && moving
            ? 'dust'
            : null;
      const rate = mode === 'glide' ? 24 : mode === 'swim' && moving ? 8 : mode === 'dust' ? 14 : 0;
      accumulator += dt * rate;
      while (accumulator >= 1) {
        spawn(player, mode, t);
        accumulator--;
      }
      rippleTimer -= dt;
      if (player.swimming && (!wasSwimming || (moving && rippleTimer <= 0))) {
        const i = rippleCursor++ % RIPPLES;
        rippleLife[i] = 1.4;
        ripplePositions.set([player.x, 0.57, player.z], i * 3);
        rippleTimer = 0.65;
        if (!wasSwimming) for (let n = 0; n < 12; n++) spawn(player, 'swim', t);
      }
      wasSwimming = !!player.swimming;
      lastX = player.x;
      lastZ = player.z;
      for (let i = 0; i < CAPACITY; i++) {
        life[i] = Math.max(0, life[i] - dt);
        opacity[i] = life[i] ? (life[i] / duration[i]) * 0.65 : 0;
        if (!life[i]) continue;
        for (let axis = 0; axis < 3; axis++) positions[i * 3 + axis] += velocity[i * 3 + axis] * dt;
      }
      for (const attribute of Object.values(geometry.attributes)) attribute.needsUpdate = true;
      for (let i = 0; i < STREAKS; i++) {
        lineLife[i] = Math.max(0, lineLife[i] - dt);
        if (!lineLife[i]) linePositions.fill(-10000, i * 6, i * 6 + 6);
        else {
          linePositions[i * 6] += lineDirection[i * 2] * dt * 0.8;
          linePositions[i * 6 + 2] += lineDirection[i * 2 + 1] * dt * 0.8;
          linePositions[i * 6 + 3] += lineDirection[i * 2] * dt * 1.3;
          linePositions[i * 6 + 5] += lineDirection[i * 2 + 1] * dt * 1.3;
        }
      }
      lineGeometry.attributes.position.needsUpdate = true;
      for (let i = 0; i < RIPPLES; i++) {
        rippleLife[i] = Math.max(0, rippleLife[i] - dt);
        transform.position.fromArray(ripplePositions, i * 3);
        transform.scale.setScalar(rippleLife[i] ? 0.35 + (1.4 - rippleLife[i]) * 1.2 : 0);
        transform.updateMatrix();
        rings.setMatrixAt(i, transform.matrix);
        rings.setColorAt(i, color.setRGB(rippleLife[i] / 1.4, 0, 0));
      }
      rings.instanceMatrix.needsUpdate = true;
      rings.instanceColor.needsUpdate = true;
      points.visible = life.some((value) => value > 0);
      streaks.visible = lineLife.some((value) => value > 0);
      rings.visible = rippleLife.some((value) => value > 0);
    },
    getState() {
      return {
        particles: life.filter((value) => value > 0).length,
        streaks: lineLife.filter((value) => value > 0).length,
        ripples: rippleLife.filter((value) => value > 0).length,
      };
    },
    dispose() {
      for (const object of [points, streaks, rings]) {
        scene.remove(object);
        object.geometry.dispose();
        object.material.dispose();
      }
    },
  };
}
