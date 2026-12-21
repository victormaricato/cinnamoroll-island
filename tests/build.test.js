import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { QUESTS } from '../src/quests.js';
test('introduction names the Star Festival lantern and its five lost Sugar Stars', () => {
  const title = fs.readFileSync('index.html', 'utf8').match(/class="tagline">([\s\S]*?)<\/p>/)[1];
  assert.match(
    title.replace(/<br\s*\/>/g, ''),
    /Sugar Stars\.\s+Help Cinnamoroll/,
    'mobile keeps sentence spacing',
  );
  for (const text of [title, QUESTS[0].lines[0]]) {
    assert.match(text, /Star Festival lantern/);
    assert.match(text, /lost its five Sugar Stars/);
  }
});
test('all original illustrated icons have the required dimensions and opaque artwork', () => {
  for (const size of [180, 512, 1024]) {
    const image = PNG.sync.read(fs.readFileSync(`public/icons/icon-${size}.png`));
    assert.equal(image.width, size);
    assert.equal(image.height, size);
    assert.ok(image.data.some((v, i) => i % 4 !== 3 && v > 200));
    for (let i = 3; i < image.data.length; i += 4) assert.equal(image.data[i], 255);
  }
});
test('manifest is standalone and all asset paths support a subdirectory', () => {
  const manifest = JSON.parse(fs.readFileSync('public/manifest.webmanifest', 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.ok(manifest.icons.every((i) => !i.src.startsWith('/')));
  const config = fs.readFileSync('vite.config.js', 'utf8');
  assert.match(config, /base:\s*['"]\.\/['"]/);
});
