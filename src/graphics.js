import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { qualityProfile, AdaptiveQuality } from './quality.js';

export function createGraphics(renderer, scene, camera, world, touch) {
  const controls = {
    sun: 2.0,
    exposure: 0.96,
    bloom: 0.16,
    fog: 0.0032,
    waves: 1,
    grass: 1,
    dof: 0.08,
  };
  scene.fog = new THREE.FogExp2('#a3d9e5', controls.fog);
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.info.autoReset = false;
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bokeh = new BokehPass(scene, camera, { focus: 9, aperture: 0.00008, maxblur: 0.002 });
  composer.addPass(bokeh);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), controls.bloom, 0.55, 0.8);
  composer.addPass(bloom);
  const grade = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      time: { value: 0 },
      underwater: { value: 0 },
      zone: { value: new THREE.Vector3(1, 1, 1) },
    },
    vertexShader:
      'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float time; uniform float underwater; uniform vec3 zone; varying vec2 vUv;
      void main(){ vec2 uv=vUv; uv.x+=sin(uv.y*24.+time*1.3)*.0015*underwater;
        vec2 edge=uv-.5;vec2 shift=edge*dot(edge,edge)*.0016;
        vec3 c=texture2D(tDiffuse,uv).rgb;
        c.r=texture2D(tDiffuse,uv+shift).r;c.b=texture2D(tDiffuse,uv-shift).b;
        float lum=dot(c,vec3(.2126,.7152,.0722));
        c=mix(vec3(lum),c,1.08);
        c=max(vec3(0.),c*1.025-.008);
        c*=mix(vec3(.94,1.,1.04),vec3(1.01,1.01,1.),smoothstep(.08,1.2,lum))*zone;
        c=mix(c,c*vec3(.58,.94,1.03)+vec3(.015,.055,.065),underwater*.65);
        c*=1.-smoothstep(.15,.65,dot(edge,edge))*.15;
        float grain=fract(sin(dot(gl_FragCoord.xy+mod(time,100.),vec2(12.9898,78.233)))*43758.5453)-.5;
        gl_FragColor=vec4(max(vec3(0.),c+grain*.0016),1.);
      }`,
  });
  composer.addPass(grade);
  composer.addPass(new OutputPass());
  // PMREM is baked once from a small, entirely procedural lighting environment.
  const environment = new THREE.Scene();
  environment.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(80, 16, 8),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader:
          'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec3 p;void main(){float h=smoothstep(-25.,60.,p.y);gl_FragColor=vec4(mix(vec3(.30,.33,.24),vec3(.58,.76,.88),h),1.);}',
      }),
    ),
  );
  const softbox = new THREE.Mesh(
    new THREE.SphereGeometry(10, 12, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 1.3) }),
  );
  softbox.position.set(-25, 35, 20);
  environment.add(softbox);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(environment, 0.08, 0.1, 150, { size: 128 });
  scene.environment = env.texture;
  scene.environmentIntensity = 0.28;
  pmrem.dispose();
  environment.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
  let shadowTime = -1,
    profile,
    requested = 'auto',
    underwater = false,
    width = innerWidth,
    height = innerHeight;
  const adaptive = new AdaptiveQuality();
  const gl = renderer.getContext(),
    extension = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = extension
    ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL)
    : gl.getParameter(gl.RENDERER);
  const lowGPU = /SwiftShader|llvmpipe|Intel.*HD|Mali-4|Adreno.*3\d\d/i.test(gpu);
  function resize(w = innerWidth, h = innerHeight) {
    width = w;
    height = h;
    if (!profile) return;
    renderer.setPixelRatio(profile.dpr);
    renderer.setSize(w, h);
    composer.setPixelRatio(profile.dpr * profile.scale);
    composer.setSize(w, h);
  }
  function apply(tier) {
    profile = qualityProfile(tier, touch, devicePixelRatio, lowGPU);
    for (const buffer of [composer.renderTarget1, composer.renderTarget2]) {
      if (buffer.samples !== profile.samples) {
        buffer.samples = profile.samples;
        buffer.dispose();
      }
    }
    world.setQuality(profile.tier);
    world.water?.setQuality(profile.tier);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    if (world.sun.shadow.mapSize.x !== profile.shadowSize) {
      world.sun.shadow.map?.dispose();
      world.sun.shadow.map = null;
      world.sun.shadow.mapSize.setScalar(profile.shadowSize);
    }
    world.sun.castShadow = true;
    Object.assign(world.sun.shadow.camera, {
      left: -24,
      right: 24,
      top: 24,
      bottom: -24,
      near: 1,
      far: 180,
    });
    world.sun.shadow.camera.updateProjectionMatrix();
    world.sun.shadow.bias = -0.00015;
    world.sun.shadow.normalBias = 0.035;
    bloom.enabled = profile.bloom;
    bokeh.enabled = profile.dof && controls.dof > 0;
    resize(width, height);
    tune();
  }
  function tune() {
    world.sun.intensity = controls.sun;
    renderer.toneMappingExposure = controls.exposure;
    bloom.strength = controls.bloom;
    scene.fog.density = controls.fog;
    world.water?.setWaves(controls.waves);
    world.grass.setDensity?.(controls.grass);
    bokeh.enabled = profile?.dof && controls.dof > 0;
    bokeh.uniforms.aperture.value = controls.dof * 0.001;
  }
  function setQuality(value) {
    requested = value;
    apply(value);
    adaptive.reset(profile.tier);
  }
  function render(dt, time, player, raw, isUnderwater = false) {
    underwater = isUnderwater;
    grade.uniforms.time.value = time;
    grade.uniforms.underwater.value = underwater ? 1 : 0;
    const grotto = Math.max(0, 1 - Math.hypot(player.x - 28, player.z + 56) / 18);
    const pond = Math.max(0, 1 - Math.hypot(player.x - 22, player.z - 3) / 24);
    const summit = Math.max(0, 1 - Math.hypot(player.x + 38, player.z + 54) / 22);
    grade.uniforms.zone.value.set(
      1 - 0.055 * grotto - 0.025 * pond + 0.015 * summit,
      1 + 0.015 * grotto - 0.015 * summit,
      0.99 + 0.04 * pond + 0.04 * grotto + 0.025 * summit,
    );
    const dusk = world.getDusk();
    scene.fog.color.set(underwater ? '#148f9b' : '#a3d9e5');
    if (!underwater) scene.fog.color.lerp(new THREE.Color('#b18bbf'), dusk);
    world.sun.intensity = controls.sun * (1 - dusk * 0.67);
    world.sun.color.set('#fff0d8').lerp(new THREE.Color('#ffb4bf'), dusk);
    scene.fog.density = underwater ? 0.065 : controls.fog;
    world.sun.position.set(player.x - 36, player.y + 18, player.z - 64);
    world.sun.target.position.copy(player);
    bokeh.uniforms.focus.value = camera.position.distanceTo(
      player.clone().add(new THREE.Vector3(0, 1.4, 0)),
    );
    if (time - shadowTime > 1 / profile.shadowHz) {
      renderer.shadowMap.needsUpdate = true;
      shadowTime = time;
    }
    renderer.info.reset();
    world.water?.render(renderer, scene, camera);
    composer.render(dt);
    if (raw > 0 && requested === 'auto' && !document.hidden) {
      const tier = adaptive.sample(raw);
      if (tier) apply(tier);
    }
  }
  function getState() {
    return {
      tier: profile.tier,
      requested,
      samples: composer.readBuffer.samples,
      dpr: renderer.getPixelRatio(),
      buffer: {
        width: Math.floor(composer.readBuffer.width),
        height: Math.floor(composer.readBuffer.height),
      },
      shadowSize: world.sun.shadow.mapSize.x,
      shadowHz: profile.shadowHz,
      bloom: bloom.enabled,
      controls: { ...controls },
      sunIntensity: world.sun.intensity,
      exposure: renderer.toneMappingExposure,
      bloomStrength: bloom.strength,
      fogDensity: scene.fog.density,
      dofAmount: controls.dof,
      dofEnabled: bokeh.enabled,
      dofAperture: bokeh.uniforms.aperture.value,
      grassDensity: world.grass.getState().density,
      grass: world.grass.getState(),
      water: world.water?.getState() || {},
      underwater,
      dusk: world.getDusk(),
      cameraY: camera.position.y,
      gpu,
      render: { ...renderer.info.render },
    };
  }
  function installTuner() {
    return createGraphicsTuner(controls, tune);
  }
  setQuality('auto');
  return { setQuality, resize, render, getState, installTuner, getTier: () => profile.tier };
}

export function createGraphicsTuner(controls, tune) {
  const panel = document.createElement('aside');
  panel.id = 'graphics-tuner';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Ajustes de luz e atmosfera');
  const heading = document.createElement('strong');
  heading.textContent = 'Luz e atmosfera';
  panel.append(heading);
  const specs = {
    sun: [0, 5, 0.05],
    exposure: [0.4, 1.8, 0.01],
    bloom: [0, 0.6, 0.01],
    fog: [0, 0.02, 0.001],
    waves: [0, 2, 0.05],
    grass: [0, 1, 0.05],
    dof: [0, 0.5, 0.01],
  };
  const labels = {
    sun: 'Luz do sol',
    exposure: 'Exposição',
    bloom: 'Brilho suave',
    fog: 'Névoa',
    waves: 'Ondas',
    grass: 'Vegetação',
    dof: 'Profundidade de campo (Ultra)',
  };
  for (const [key, [min, max, step]] of Object.entries(specs)) {
    const label = document.createElement('label');
    label.textContent = labels[key];
    const input = document.createElement('input');
    Object.assign(input, {
      id: `tune-${key}`,
      type: 'range',
      min,
      max,
      step,
      value: controls[key],
    });
    input.oninput = () => {
      controls[key] = Number(input.value);
      tune();
    };
    label.append(input);
    panel.append(label);
  }
  document.body.append(panel);
  addEventListener('keydown', (e) => {
    if (
      e.code === 'KeyG' &&
      !e.repeat &&
      (e.target.type === 'range' || !['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName))
    ) {
      panel.hidden = !panel.hidden;
      if (panel.hidden) document.activeElement?.blur();
    }
  });
  return panel;
}
