import * as THREE from 'three';
import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/fredoka/latin-700.css';
import '@fontsource/nunito/latin-500.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-700.css';
import './style.css';
import { Menus } from './menus.js';
import { startLoading } from './loading.js';
import { createWorld } from './world.js';
import { terrainHeight } from './terrain.js';
import { createCinnamoroll, createFriend } from './character.js';
import { starMesh, cloud, random } from './art.js';
import {
  QUESTS,
  pondWaypoint,
  freshState,
  currentQuest,
  talkTo,
  collectStar,
  finishFestival,
  saveGame,
  loadGame,
  SAVE_KEY,
} from './quests.js';
import { stepMotion, jump, platformGround } from './physics.js';
import { Input } from './input.js';
import { AudioGarden } from './audio.js';
import { Dialogue } from './dialogue.js';
import { UI } from './ui.js';
import { FollowCamera, underwaterPosition } from './camera.js';
import { createGraphics } from './graphics.js';
import { createAtmosphere } from './atmosphere.js';
import { createTrails } from './trails.js';
import { createStream } from './stream.js';
const finishLoading = startLoading();
await Promise.all([
  document.fonts.load('600 24px Fredoka'),
  document.fonts.load('600 24px Nunito'),
]);
const $ = (s) => document.querySelector(s),
  canvas = $('#world');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  alpha: false,
  preserveDrawingBuffer: false,
  powerPreference: 'high-performance',
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#91bbb8', 85, 220);
const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 650);
const world = createWorld(scene);
const atmosphere = createAtmosphere(scene);
const trails = createTrails(scene);
const stream = createStream(scene);
const pip = createCinnamoroll();
scene.add(pip.root);
const titleCloud = cloud(scene, 8, 6.8, 15, 1.6);
const follow = new FollowCamera(camera),
  audio = new AudioGarden(),
  dialogue = new Dialogue(audio),
  ui = new UI();
let saved = loadGame(),
  state = saved || freshState(),
  playing = false,
  paused = false,
  finaleOpen = false,
  elapsed = 0,
  saveTimer = 0,
  dryTimer = 0,
  previousSwimming = false,
  swimCamera = false,
  visualTime = 0;
audio.music = state.settings.music;
audio.fx = state.settings.fx;
const player = {
  x: 0,
  y: 2,
  z: 16,
  vy: 0,
  grounded: true,
  fluttered: false,
  gliding: false,
  swimming: false,
};
const friends = QUESTS.map((q, i) => {
  const g = createFriend(i);
  const [x, , z] = q.npc;
  g.position.set(x, terrainHeight(x, z), z);
  scene.add(g);
  return g;
});
const starObjects = QUESTS.map((q) => {
  const [x, y, z] = q.star,
    g = new THREE.Group(),
    star = starMesh('#ffe297', 0.6);
  star.castShadow = true;
  g.add(star);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.018, 5, 40),
    new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.65 }),
  );
  ring.rotation.x = 0.6;
  g.add(ring);
  g.position.set(x, (y || terrainHeight(x, z)) + 1.25, z);
  scene.add(g);
  return g;
});
const targetMarker = new THREE.Group();
const markerStar = starMesh('#fff4bd', 0.25);
targetMarker.add(markerStar);
scene.add(targetMarker);
const particleCount = 100,
  particlePos = new Float32Array(particleCount * 3),
  particleLife = new Float32Array(particleCount),
  particleVel = Array.from({ length: particleCount }, () => new THREE.Vector3());
particlePos.fill(-999);
const particleGeo = new THREE.BufferGeometry();
particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
const particles = new THREE.Points(
  particleGeo,
  new THREE.PointsMaterial({ color: '#e9fff3', size: 0.13, transparent: true, opacity: 0.8 }),
);
particles.frustumCulled = false;
scene.add(particles);
let particleIndex = 0;
function burst(x, y, z, n = 18) {
  for (let j = 0; j < n; j++) {
    const i = particleIndex++ % particleCount;
    particlePos.set([x, y, z], i * 3);
    particleLife[i] = 0.5 + Math.random() * 0.5;
    particleVel[i].set((Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4);
  }
}
function checkpoint() {
  const i = currentQuest(state);
  if (i === 5) return { x: -38, y: 18, z: -50 };
  if (i === 0) return { x: 0, y: terrainHeight(0, 16), z: 16 };
  const [x, , z] = QUESTS[i].npc;
  return { x: x + 2, y: terrainHeight(x + 2, z + 2), z: z + 2 };
}
function persist() {
  if (playing) state.position = { x: player.x, y: player.y, z: player.z };
  if (!saveGame(state) && !ui.saveWarning) {
    ui.saveWarning = true;
    ui.toast('Não foi possível salvar neste navegador. Sua aventura continua aberta.');
  }
}
function refresh() {
  ui.refresh(state);
  starObjects.forEach((g, i) => (g.visible = !state.stars[i]));
}
function setQuality() {
  graphics.setQuality(state.settings.quality);
}

function start() {
  if (playing) return;
  playing = true;
  if (!audio.userMuted) audio.unlock();
  audio.music = state.settings.music;
  audio.fx = state.settings.fx;
  const pos = saved ? state.position : checkpoint();
  Object.assign(player, pos, { vy: 0, grounded: true });
  pip.root.scale.setScalar(1);
  titleCloud.visible = false;
  follow.snap();
  ui.showPlay(input.touch);
  canvas.tabIndex = 0;
  canvas.focus({ preventScroll: true });
  refresh();
  ui.bindHints(state, persist);
  setQuality();
  ui.toast(saved ? 'Que bom ter você de volta!' : 'Mocha espera você no café. Siga a estrelinha.');
  if (state.finale) gatherFriends();
  persist();
}
function setPaused(value) {
  paused = value;
  input.clear();
  if (paused && playing) persist();
  syncLayers();
}
function pause(force) {
  if (!playing || finaleOpen || dialogue.active) return;
  if (force === false) menus.closeAll();
  else if (menus.active) menus.close();
  else menus.open('pause');
}
function syncLayers() {
  const visible = playing && !paused && !finaleOpen && !dialogue.active;
  canvas.inert = paused || dialogue.active || finaleOpen;
  $('#hud').hidden = !visible;
  $('#touch-controls').hidden = !visible || !input.touch;
}
function target() {
  const i = currentQuest(state);
  if (i === 5)
    return {
      x: -38,
      y: 18,
      z: -54,
      label: state.finale ? 'Lanterna do Festival' : 'Lanterna do Cume',
    };
  if (!state.talked[i]) {
    const p = friends[i].position;
    return { x: p.x, y: p.y, z: p.z, label: QUESTS[i].name };
  }
  if (i === 1) {
    const waypoint = pondWaypoint(player);
    if (waypoint) return waypoint;
  }
  const g = starObjects[i];
  return { x: g.position.x, y: g.position.y - 1.25, z: g.position.z, label: 'Estrela de Açúcar' };
}
function near(x, y, z, r = 3) {
  return Math.hypot(player.x - x, player.z - z) < r && Math.abs(player.y - y) < 3.5;
}
function interaction() {
  if (!playing || paused || finaleOpen) return;
  if (menus?.active) return;
  if (dialogue.active) {
    dialogue.advance();
    return;
  }
  const i = currentQuest(state);
  for (let j = 0; j < friends.length; j++) {
    const f = friends[j];
    if (near(f.position.x, f.position.y, f.position.z, 3.5)) {
      let q = QUESTS[j];
      if (j > i)
        q = {
          ...q,
          lines: [
            'Tem um amigo esperando por você na trilha. Siga a estrelinha e depois volte para um abraço!',
          ],
        };
      else if (state.stars[j])
        q = {
          ...q,
          lines: [
            state.finale
              ? 'Olhe só essa luz, Cinnamoroll! Vou guardar esta noite no coração.'
              : 'Uma estrelinha voltou para casa. Seus amigos estão torcendo por você!',
          ],
        };
      else {
        talkTo(state, j);
        audio.sfx('quest');
        refresh();
        persist();
      }
      dialogue.open(q, () => {
        syncLayers();
        canvas.focus({ preventScroll: true });
        refresh();
        if (j === 1 && state.glide)
          ui.toast('Orelhas prontas para voar! Segure Shift ou Planar no ar.');
      });
      syncLayers();
      return;
    }
  }
  if (i < 5 && state.talked[i]) {
    const s = starObjects[i].position;
    if (near(s.x, s.y - 1.25, s.z, 2.7) && collectStar(state, i)) {
      audio.sfx('star');
      if (state.settings.vibration) navigator.vibrate?.(35);
      burst(s.x, s.y, s.z, 35);
      refresh();
      persist();
      ui.toast(
        i === 4
          ? 'As cinco estrelas! Leve todas até a lanterna no Cume.'
          : `Estrela de Açúcar ${i + 1} de 5 · Mais um pouquinho de luz!`,
      );
      return;
    }
  }
  if (i === 5 && near(-38, 18, -54, 3.5) && !state.finale) {
    finishFestival(state);
    audio.sfx('star');
    refresh();
    gatherFriends();
    persist();
    finaleOpen = true;
    $('#hud').hidden = true;
    $('#touch-controls').hidden = true;
    ui.prompt('');
    menus.open('finale');
    $('#free-roam').focus();
    input.clear();
  }
}
function doJump() {
  if (menus?.active) return;
  if (dialogue.active) {
    dialogue.advance();
    return;
  }
  if (!playing || paused || finaleOpen) return;
  const kind = jump(player);
  if (kind) {
    audio.sfx(kind);
    burst(player.x, player.y + 0.1, player.z, 8);
  }
}
const input = new Input(canvas, {
  interact: interaction,
  jump: doJump,
  pause,
  orbit: (x, y) => {
    if (playing && !paused && !dialogue.active)
      follow.orbit(
        x * state.settings.sensitivity,
        y * state.settings.sensitivity * (state.settings.invert ? -1 : 1),
      );
  },
  zoom: (d) => {
    if (playing && !paused && !dialogue.active) follow.zoom(d);
  },
});
const graphics = createGraphics(renderer, scene, camera, world, input.touch);
$('#swim-camera').onchange = (event) => {
  swimCamera = event.target.value === 'underwater';
};
const menus = new Menus({
  getState: () => ({ state, playing, saved }),
  start,
  setPaused,
  save: () => saveGame(state),
  audio,
  clear: () => input.clear(),
  exit: () => {
    persist();
    saved = state;
    playing = false;
    paused = false;
    finaleOpen = false;
    $('#finale').hidden = true;
    $('#title').hidden = false;
    titleCloud.visible = true;
    syncLayers();
  },
});
$('#start').onclick = () => {
  if (!audio.userMuted) audio.unlock();
  menus.begin();
};
$('#title-sound').onclick = () => {
  audio.toggle();
  $('#title-sound').innerHTML =
    `<svg class="icon" aria-hidden="true"><use href="#icon-sound" /></svg> ${audio.enabled ? 'Som ligado' : 'Som desligado'}`;
  $('#title-sound').setAttribute('aria-label', audio.enabled ? 'Desativar som' : 'Ativar som');
};
$('#pause-button').onclick = () => pause();
$('#resume').onclick = () => menus.closeAll();
$('#recover').onclick = () => {
  Object.assign(player, checkpoint(), { vy: 0, grounded: true });
  follow.snap();
  pause(false);
  persist();
  ui.toast('De volta à trilha, com carinho e segurança.');
};
$('#music').oninput = (e) => {
  state.settings.music = audio.music = Number(e.target.value);
  persist();
};
$('#fx').oninput = (e) => {
  state.settings.fx = audio.fx = Number(e.target.value);
  audio.sfx('dialogue');
  persist();
};
$('#quality').onchange = (e) => {
  state.settings.quality = e.target.value;
  setQuality();
  persist();
};
let resetArmed = false;
$('#reset').onclick = () => {
  if (!resetArmed) {
    resetArmed = true;
    $('#reset-note').textContent =
      'Tem certeza? Toque novamente para apagar esta aventura e recomeçar.';
    setTimeout(() => {
      resetArmed = false;
      $('#reset-note').textContent = '';
    }, 5000);
    return;
  }
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {}
  location.reload();
};
for (const [id, key] of [
  ['sensitivity', 'sensitivity'],
  ['invert-camera', 'invert'],
  ['reduced-motion', 'reducedMotion'],
  ['vibration', 'vibration'],
]) {
  const control = $('#' + id);
  control.oninput = () => {
    state.settings[key] = control.type === 'checkbox' ? control.checked : Number(control.value);
    document.body.classList.toggle('reduced-motion', state.settings.reducedMotion);
    persist();
  };
}
document.body.classList.toggle('reduced-motion', state.settings.reducedMotion);
$('#free-roam').onclick = () => {
  menus.closeAll();
  finaleOpen = false;
  $('#finale').hidden = true;
  canvas.inert = false;
  canvas.focus({ preventScroll: true });
  ui.showPlay(input.touch);
  ui.toast('A ilha é sua. Obrigado por viver esta aventura!');
};
function gatherFriends() {
  friends.forEach((f, i) => {
    const a = Math.PI + 0.15 + (i * (Math.PI - 0.3)) / 4;
    f.position.set(-38 + Math.cos(a) * 5.5, 18, -54 + Math.sin(a) * 4.3);
    f.rotation.y = Math.atan2(-38 - f.position.x, -47 - f.position.z);
  });
}
function groundAt(p, previousY) {
  return platformGround(p, previousY, terrainHeight(p.x, p.z), world.platforms);
}
function updatePlay(dt) {
  if (paused || finaleOpen) return;
  const move = dialogue.active ? { x: 0, z: 0, glide: false } : input.read(follow.yaw);
  const old = { x: player.x, y: player.y, z: player.z };
  const ground = groundAt(player, player.y);
  player.swimming = ground < 0.45 && player.y < 1;
  move.updraft = state.glide && Math.hypot(player.x - 13, player.z - 6) < 3.6 && player.y < 18;
  stepMotion(player, move, dt, player.swimming ? 0.5 : ground, state.glide);
  for (const c of world.colliders) {
    const dx = player.x - c.x,
      dz = player.z - c.z,
      n = Math.hypot(dx, dz),
      r = c.r + 0.38;
    if (n < r && player.y < terrainHeight(player.x, player.z) + 2.1) {
      player.x = c.x + (dx / (n || 1)) * r;
      player.z = c.z + (dz / (n || 1)) * r;
    }
  }
  const nextGround = groundAt(player, old.y);
  if (player.y < nextGround && old.y >= nextGround - 0.6) {
    player.y = nextGround;
    player.vy = 0;
    player.grounded = true;
    player.fluttered = false;
  }
  if (Math.hypot(player.x, player.z) > 100 || player.y < -12 || !Number.isFinite(player.y)) {
    Object.assign(player, checkpoint(), { vy: 0 });
    follow.snap();
    ui.toast('A brisa trouxe você de volta à trilha.');
  }
  if (player.swimming && !previousSwimming) {
    audio.sfx('splash');
    burst(player.x, 0.8, player.z, 25);
  }
  if (!player.swimming && previousSwimming) {
    dryTimer = 0.8;
    audio.sfx('dry');
    burst(player.x, player.y + 1, player.z, 28);
  }
  previousSwimming = player.swimming;
  dryTimer = Math.max(0, dryTimer - dt);
  const speed = Math.hypot(player.x - old.x, player.z - old.z) / dt;
  if (speed > 0.15) {
    const angle = Math.atan2(player.x - old.x, player.z - old.z);
    pip.root.rotation.y +=
      Math.atan2(Math.sin(angle - pip.root.rotation.y), Math.cos(angle - pip.root.rotation.y)) *
      Math.min(1, dt * 12);
  }
  pip.root.position.set(player.x, player.y, player.z);
  pip.update(elapsed, dt, {
    speed,
    grounded: player.grounded,
    gliding: player.gliding,
    swimming: player.swimming,
    drying: dryTimer > 0,
    talking: dialogue.active,
  });
  follow.update(dt, player, speed > 0.1 ? Math.atan2(move.x, move.z) : null, world.cameraObstacles);
  const tar = target();
  targetMarker.position.set(tar.x, tar.y + 3.7 + Math.sin(elapsed * 3) * 0.2, tar.z);
  targetMarker.rotation.y = elapsed;
  ui.compass(player, tar, follow.yaw, tar.label);
  let prompt = '';
  if (!dialogue.active) {
    for (let i = 0; i < friends.length; i++) {
      const p = friends[i].position;
      if (near(p.x, p.y, p.z, 3.5))
        prompt = `${input.touch ? 'Falar' : 'E'} · Falar com ${QUESTS[i].name}`;
    }
    const qi = currentQuest(state);
    if (qi < 5 && state.talked[qi]) {
      const p = starObjects[qi].position;
      if (near(p.x, p.y - 1.25, p.z, 2.7))
        prompt = `${input.touch ? 'Pegar' : 'E'} · Recolher Estrela de Açúcar`;
    }
    if (qi === 5 && near(-38, 18, -54, 3.5) && !state.finale)
      prompt = `${input.touch ? 'Acender' : 'E'} · Acender a Lanterna do Festival`;
  }
  ui.prompt(prompt);
  let loc = 'Campo do Café';
  if (player.x > 10 && player.z > -15) loc = 'Lago do Leite';
  if (player.x > 30 && player.z < -18) loc = 'Cachoeira Sussurro';
  if (player.z < -44 && player.x > 10) loc = 'Gruta de Cristal';
  if (player.x < -22 && player.z < -32) loc = player.y > 14 ? 'Cume' : 'Raiz de Canela';
  ui.location(loc);
  saveTimer += dt;
  if (saveTimer > 3) {
    saveTimer = 0;
    persist();
  }
}
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect > 1.9 ? 40 : 48;
  camera.updateProjectionMatrix();
  graphics.resize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();
setQuality();
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000,
    dt = Math.min(0.04, raw || 0.016);
  last = now;
  elapsed += dt;
  if (!state.settings.reducedMotion) visualTime += dt;
  audio.update({
    position: playing ? player : null,
    finale: state.finale,
    moving:
      playing &&
      !paused &&
      !finaleOpen &&
      !dialogue.active &&
      Math.hypot(input.read(follow.yaw).x, input.read(follow.yaw).z) > 0.1,
    grounded: player.grounded,
    underwater: player.swimming && swimCamera,
  });
  dialogue.update(dt);
  ui.update(dt);
  if (playing) updatePlay(dt);
  else {
    const mobile = innerWidth < 600;
    const landscape = innerWidth / innerHeight > 1.9;
    pip.root.position.set(8, 7.95 + Math.sin(visualTime * 0.7) * 0.13, 15);
    // Keep the full ear span inside tall portrait viewports throughout the idle sway.
    const portraitScale = Math.min(1.55, (2.85 * innerWidth) / innerHeight);
    pip.root.scale.setScalar(mobile ? portraitScale : landscape ? 1.65 : 2.2);
    pip.root.rotation.y = 0.12 + Math.sin(visualTime * 0.35) * 0.1;
    pip.update(visualTime, dt, { grounded: false, airborne: true });
    titleCloud.position.y = (mobile ? 5.85 : 6.58) + Math.sin(visualTime * 0.7) * 0.13;
    if (mobile) {
      camera.position.set(8, 12.5, 35);
      camera.lookAt(8, 9.75, 14);
    } else {
      camera.position.set(11, 13, 35);
      camera.lookAt(-2.8, 7.6, 1);
    }
  }
  starObjects.forEach((g, i) => {
    g.rotation.y = elapsed * 0.9;
    g.children[0].position.y = Math.sin(elapsed * 2 + i) * 0.15;
  });
  friends.forEach((g, i) => {
    g.userData.setDetail(camera.position.distanceTo(g.position), graphics.getTier());
    g.userData.animate?.(elapsed);
    g.scale.y = 1 + Math.sin(elapsed * 2 + i) * 0.025;
    if (
      playing &&
      !state.finale &&
      Math.hypot(player.x - g.position.x, player.z - g.position.z) < 7
    )
      g.rotation.y = Math.atan2(player.x - g.position.x, player.z - g.position.z);
  });
  for (let i = 0; i < particleCount; i++) {
    if (particleLife[i] > 0) {
      particleLife[i] -= dt;
      particleVel[i].y -= dt * 8;
      particlePos[i * 3] += particleVel[i].x * dt;
      particlePos[i * 3 + 1] += particleVel[i].y * dt;
      particlePos[i * 3 + 2] += particleVel[i].z * dt;
    } else particlePos[i * 3 + 1] = -999;
  }
  particleGeo.attributes.position.needsUpdate = true;
  world.update(dt, visualTime, pip.root.position, state.finale);
  atmosphere.update(visualTime, world.getDusk());
  stream.update(visualTime);
  if (playing) trails.update(dt, elapsed, player);
  const underwater = playing && player.swimming && swimCamera;
  if (underwater) {
    camera.position.copy(underwaterPosition(player, follow.yaw, camera.aspect, elapsed));
    camera.lookAt(player.x, 0.95, player.z);
  }
  graphics.render(dt, visualTime, pip.root.position, raw, underwater);
  finishLoading();
}
requestAnimationFrame(frame);

addEventListener('pagehide', () => {
  if (playing) persist();
});
const debug =
  new URLSearchParams(location.search).get('debug') === '1' &&
  ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
if (debug) {
  graphics.installTuner();
  function screenBounds(object) {
    const box = new THREE.Box3(),
      point = new THREE.Vector3();
    object.updateWorldMatrix(true, true);
    object.traverse((mesh) => {
      if (!mesh.isMesh || !mesh.visible) return;
      const positions = mesh.geometry.attributes.position;
      for (let i = 0; i < positions.count; i++)
        box.expandByPoint(
          point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld).project(camera),
        );
    });
    return {
      left: ((box.min.x + 1) * innerWidth) / 2,
      right: ((box.max.x + 1) * innerWidth) / 2,
      top: ((1 - box.max.y) * innerHeight) / 2,
      bottom: ((1 - box.min.y) * innerHeight) / 2,
    };
  }
  window.__game = {
    getGraphics: () => graphics.getState(),
    getPresentation() {
      const frustum = new THREE.Frustum().setFromProjectionMatrix(
        new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      );
      const ray = new THREE.Raycaster(),
        point = new THREE.Vector3();
      return {
        pip: screenBounds(pip.body),
        mocha: screenBounds(friends[0]),
        bodyPitch: pip.body.rotation.x,
        heading: pip.root.rotation.y,
        cameraYaw: follow.yaw,
        glider: pip.glider.visible,
        drying: dryTimer > 0,
        shakeAngle: pip.body.rotation.z,
        droplets:
          !particles.frustumCulled || frustum.intersectsObject(particles)
            ? particleLife.filter((life, i) => {
                if (life <= 0 || !frustum.containsPoint(point.fromArray(particlePos, i * 3)))
                  return false;
                ray.ray.origin.copy(camera.position);
                ray.ray.direction.subVectors(point, camera.position);
                ray.far = ray.ray.direction.length();
                ray.ray.direction.normalize();
                return ray.intersectObject(pip.body, true).length === 0;
              }).length
            : 0,
      };
    },
    getState: () =>
      structuredClone({
        ...state,
        player,
        playing,
        paused,
        dialogue: dialogue.active,
        quest: currentQuest(state),
        render: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles },
      }),
    teleport(x, y, z) {
      if (typeof x === 'object') ({ x, y, z } = x);
      Object.assign(player, { x, y: y ?? terrainHeight(x, z), z, vy: 0, grounded: false });
      follow.snap();
    },
    waypoint(kind, index = 0) {
      let p;
      if (kind === 'npc') {
        p = friends[index].position;
        return { x: p.x + 1.7, y: p.y, z: p.z + 1.7 };
      }
      if (kind === 'star') {
        p = starObjects[index].position;
        return { x: p.x, y: p.y - 1.25, z: p.z };
      }
      if (kind === 'lantern') return { x: -38, y: 18, z: -52 };
      if (kind === 'pond') return { x: 22, y: 0.5, z: 3 };
      if (kind === 'updraft') return { x: 13, y: 2, z: 6 };
      if (kind === 'root') return { x: -29, y: 2, z: -48 };
      return checkpoint();
    },
    face(yaw) {
      pip.root.rotation.y = yaw;
    },
    setView(yaw, pitch = 0.32, distance = 9, offset = { x: 0, y: 0, z: 0 }) {
      follow.yaw = yaw;
      follow.pitch = pitch;
      follow.distance = distance;
      follow.offset.set(offset.x, offset.y, offset.z);
      follow.snap();
    },
    pixels() {
      graphics.render(0, elapsed, pip.root.position, 0, playing && player.swimming && swimCamera);
      const w = renderer.domElement.width,
        h = renderer.domElement.height,
        gl = renderer.getContext(),
        data = new Uint8Array(4 * 16);
      let i = 0;
      for (const [x, y] of [
        [0.2, 0.2],
        [0.5, 0.5],
        [0.8, 0.8],
        [0.3, 0.7],
      ]) {
        gl.readPixels(Math.floor(w * x), Math.floor(h * y), 2, 2, gl.RGBA, gl.UNSIGNED_BYTE, data);
        i += data.reduce((a, b) => a + b, 0);
      }
      return i;
    },
  };
}
if (
  'serviceWorker' in navigator &&
  !debug &&
  !globalThis.__CLOUDBERRY_STANDALONE__ &&
  /^https?:$/.test(location.protocol)
)
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
