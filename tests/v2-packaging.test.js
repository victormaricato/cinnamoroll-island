import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { freshState, loadGame, QUESTS, pondWaypoint } from '../src/quests.js';

const read = (path) => fs.readFileSync(path, 'utf8');
const restore = (save) => loadGame({ getItem: () => JSON.stringify(save) });

test('v2 new players receive an unseen intro and accessible preference defaults', () => {
  const state = freshState();
  assert.equal(state.introSeen, false);
  assert.deepEqual(state.hints, []);
  assert.equal(state.settings.sensitivity, 1);
  assert.equal(state.settings.invert, false);
  assert.equal(state.settings.reducedMotion, false);
  assert.equal(state.settings.vibration, true);
});

test('v1 saves keep progression and migrate without replaying the introduction', () => {
  const old = freshState();
  delete old.introSeen;
  delete old.hints;
  old.settings = { music: 0.2, fx: 0.4, quality: 'high' };
  old.talked[0] = true;
  old.stars[0] = true;
  const restored = restore(old);
  assert.equal(restored.version, 1);
  assert.deepEqual(restored.stars, old.stars);
  assert.equal(restored.introSeen, true);
  assert.deepEqual(restored.hints, []);
  assert.equal(restored.settings.sensitivity, 1);
});

test('v2 preferences and onboarding reject malformed and oversized persisted values', () => {
  const state = freshState();
  state.introSeen = 'false';
  state.hints = ['move', 'camera', 'move', {}, 'x'.repeat(80)];
  Object.assign(state.settings, {
    sensitivity: 100,
    invert: 'yes',
    reducedMotion: true,
    vibration: null,
  });
  const restored = restore(state);
  assert.equal(restored.introSeen, false);
  assert.deepEqual(restored.hints, ['move', 'camera']);
  assert.equal(restored.settings.sensitivity, 2);
  assert.equal(restored.settings.invert, false);
  assert.equal(restored.settings.reducedMotion, true);
  assert.equal(restored.settings.vibration, true);
});

test('all five quest locations and guidance are Brazilian Portuguese', () => {
  assert.deepEqual(
    QUESTS.map((quest) => quest.place),
    ['Campo do Café', 'Lago do Leite', 'Cachoeira Sussurro', 'Gruta de Cristal', 'Raiz de Canela'],
  );
  assert.match(QUESTS[0].lines.join(' '), /cinco Estrelas de Açúcar/);
  assert.match(QUESTS[0].lines.join(' '), /Lanterna do Festival/);
  assert.equal(pondWaypoint({ x: 12, y: 2, z: 12 }).label, 'Corrente de ar');
  assert.equal(pondWaypoint({ x: 13, y: 10, z: 6 }).label, 'Suba com a brisa');
});

test('PWA metadata and canvas signs use Portuguese and preserve relative scope', () => {
  const manifest = JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(manifest.name, 'Cinnamoroll e a Ilha Cloudberry');
  assert.equal(manifest.lang, 'pt-BR');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  const world = read('src/world.js');
  assert.match(world, /CAFÉ DO MOCHA/);
  const quests = read('src/quests.js');
  assert.ok(quests.includes('o padeiro do café') && quests.includes('a sonhadora do lago'));
  assert.ok(quests.includes('o pintor da raiz'));
  assert.doesNotMatch(world, /BAKERY & BUNS|FRESH FROM THE CLOUDS|EAR-LIFT/);
  assert.match(read('vite.config.js'), /charset:\s*['"]utf8['"]/);
});

test('standalone generator embeds local assets, omits PWA hooks and keeps notices', () => {
  const standalone = read('scripts/standalone.mjs');
  assert.match(standalone, /Cloudberry-Island\.html/);
  assert.match(standalone, /data:/);
  assert.match(standalone, /manifest/);
  assert.match(standalone, /serviceWorker/);
  assert.match(standalone, /LICENSE/);
});

test('standalone assembly embeds font and icon bytes and removes external entry points', async () => {
  const { standaloneHTML } = await import('../scripts/standalone.mjs');
  const files = {
    'index.html':
      '<html><head><link rel="manifest" href="./manifest.webmanifest"><link rel="icon" href="./icons/icon.png"><link rel="stylesheet" crossorigin href="./assets/game.css"><script type="module" crossorigin src="./assets/game.js"></script></head><body><h1>Como jogar</h1><a href="./THIRD_PARTY_NOTICES.txt">Licenças</a></body></html>',
    'assets/game.css': '@font-face{font-family:Nunito;src:url(./nunito.woff2)}body{color:#704b37}',
    'assets/game.js': 'document.body.dataset.loaded="sim";',
    'assets/nunito.woff2': 'font-test-bytes',
    'icons/icon.png': 'icon-test-bytes',
    'THREE-LICENSE.txt': 'THREE MIT notice',
    'THIRD_PARTY_NOTICES.txt': 'Combined notices',
    'licenses/FREDOKA-LICENSE.txt': 'FREDOKA SIL notice',
    'licenses/NUNITO-LICENSE.txt': 'NUNITO SIL notice',
  };
  const html = standaloneHTML('/virtual/dist', (file) => {
    const name = file.replace('/virtual/dist/', '');
    assert.ok(Object.hasOwn(files, name), `only expected local asset: ${name}`);
    return Buffer.from(files[name]);
  });
  assert.match(html, /data:font\/woff2;base64,Zm9udC10ZXN0LWJ5dGVz/);
  assert.match(html, /data:image\/png;base64,aWNvbi10ZXN0LWJ5dGVz/);
  assert.match(html, /data:text\/plain;base64,Q29tYmluZWQgbm90aWNlcw==/);
  assert.match(html, /__CLOUDBERRY_STANDALONE__=true/);
  assert.match(html, /document.body.dataset.loaded="sim"/);
  assert.match(html, /THREE MIT notice[\s\S]*FREDOKA SIL notice[\s\S]*NUNITO SIL notice/);
  assert.doesNotMatch(html, /<link[^>]+(?:manifest|stylesheet)|<script[^>]+src=/);
});

test('distribution includes linked third-party notices in the offline cache', () => {
  const notices = read('public/THIRD_PARTY_NOTICES.txt');
  assert.match(notices, /Three.js[\s\S]*Permission is hereby granted/);
  assert.match(notices, /Fredoka[\s\S]*SIL OPEN FONT LICENSE/);
  assert.match(notices, /Nunito[\s\S]*SIL OPEN FONT LICENSE/);
  assert.match(read('scripts/cache.mjs'), /THIRD_PARTY_NOTICES\.txt/);
});
