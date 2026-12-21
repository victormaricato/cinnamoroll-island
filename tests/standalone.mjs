import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';
import { standaloneHTML } from '../scripts/standalone.mjs';

const assets = fs.readdirSync('dist/assets');
const scripts = assets.filter((name) => name.endsWith('.js'));
const js = scripts.map((name) => fs.readFileSync(`dist/assets/${name}`, 'utf8')).join('\n');
assert.ok(js.includes('Como jogar'), 'production JS preserves the literal Portuguese help label');
assert.ok(js.includes('Estrelas de Açúcar'), 'production JS preserves accents in the story');
assert.ok(
  scripts.reduce(
    (total, name) => total + gzipSync(fs.readFileSync(`dist/assets/${name}`)).length,
    0,
  ) < 900_000,
  'production JavaScript stays below 900 KB gzip',
);
const fonts = assets.filter((name) => name.endsWith('.woff2'));
assert.equal(fonts.length, 6, 'six local Latin faces cover both families and weights 500–700');
for (const family of ['fredoka', 'nunito'])
  for (const weight of [500, 600, 700])
    assert.ok(fonts.some((name) => name.startsWith(`${family}-latin-${weight}-normal-`)));

const handlers = new Map();
const scope = 'https://cloudberry.test/subfolder/';
const oldCache = `pip-island:${scope}:old-version`;
const unrelatedCache = 'unrelated-application';
const stores = new Map([
  [oldCache, new Map()],
  [unrelatedCache, new Map()],
]);
const deleted = [];
const worker = fs.readFileSync('dist/sw.js', 'utf8');
const cacheAPI = {
  async open(name) {
    if (!stores.has(name)) stores.set(name, new Map());
    const entries = stores.get(name);
    return {
      async addAll(urls) {
        for (const url of urls) entries.set(url, { url, cached: true });
      },
      async match(url) {
        return entries.get(url);
      },
    };
  },
  async keys() {
    return [...stores.keys()];
  },
  async delete(name) {
    deleted.push(name);
    return stores.delete(name);
  },
  async match(url) {
    for (const entries of stores.values()) if (entries.has(url)) return entries.get(url);
  },
};
vm.runInNewContext(worker, {
  URL,
  caches: cacheAPI,
  Response,
  fetch: async () => {
    throw new Error('offline');
  },
  self: {
    registration: { scope },
    location: { href: `${scope}sw.js` },
    addEventListener: (name, handler) => handlers.set(name, handler),
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  },
});
async function lifecycle(name) {
  let pending;
  handlers.get(name)({
    waitUntil: (promise) => {
      pending = promise;
    },
  });
  await pending;
}
await lifecycle('install');
const currentCache = [...stores.keys()].find(
  (name) => name !== oldCache && name !== unrelatedCache,
);
assert.ok(currentCache, 'installation creates a cache identified by current build content');
for (const font of fonts)
  assert.ok(stores.get(currentCache).has(`${scope}assets/${font}`), `font cached: ${font}`);
assert.ok(stores.get(currentCache).has(`${scope}THIRD_PARTY_NOTICES.txt`));
await lifecycle('activate');
assert.deepEqual(
  deleted,
  [oldCache],
  'upgrade removes stale game cache without touching another application',
);
assert.ok(stores.has(unrelatedCache));
let fontResponse;
handlers.get('fetch')({
  request: { method: 'GET', url: `${scope}assets/${fonts[0]}` },
  respondWith: (promise) => {
    fontResponse = promise;
  },
});
assert.equal((await fontResponse).cached, true, 'cached fonts remain available while offline');

const destination = path.resolve('Cloudberry-Island.html');
const html = fs.readFileSync(destination, 'utf8');
assert.equal(
  html,
  standaloneHTML(path.resolve('dist')),
  'standalone matches the current production build',
);
assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+rel="(?:stylesheet|manifest|modulepreload)"/);
assert.match(html, /data:text\/plain;base64,/);
console.log(
  'Pacote: UTF-8, seis fontes locais, limite gzip, atualização do cache e HTML independente verificados.',
);

let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({
    offline: true,
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  const errors = [];
  const requests = [];
  const workers = [];
  context.on('serviceworker', (worker) => workers.push(worker.url()));
  const address = pathToFileURL(destination).href;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('request', (request) => {
    if (request.url() !== address && !request.url().startsWith('data:'))
      requests.push(request.url());
  });
  await page.goto(address);
  await page.locator('#loading').waitFor({ state: 'hidden' });
  assert.equal(await page.title(), 'Cinnamoroll e a Ilha Cloudberry');
  assert.equal(await page.locator('html').getAttribute('lang'), 'pt-BR');
  assert.equal(await page.evaluate(() => typeof window.__game), 'undefined');
  await page.locator('#start').click();
  await page.locator('#intro').waitFor({ state: 'visible' });
  await page.locator('#intro-skip').click();
  await page.locator('#hud').waitFor({ state: 'visible' });
  assert.match(await page.locator('#mission-label').innerText(), /Missão 1 de 5/);
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  assert.equal(
    await page.evaluate(
      () => document.fonts.check('600 20px Fredoka') && document.fonts.check('600 20px Nunito'),
    ),
    true,
  );
  assert.deepEqual(workers, [], 'standalone never creates a service worker');
  const captureDirectory = process.env.CAPTURE_DIR || 'screenshots';
  fs.mkdirSync(captureDirectory, { recursive: true });
  await page.screenshot({
    path: path.join(captureDirectory, 'standalone-offline.png'),
    animations: 'disabled',
  });
  assert.deepEqual(requests, [], 'standalone does not request any other file or network asset');
  assert.deepEqual(errors, [], 'standalone starts without browser errors');
  await context.close();
  console.log(
    'Chrome: arquivo local sem internet iniciou a introdução e a aventura sem requisições externas.',
  );
} catch (error) {
  console.error(`Falha na verificação do Chrome: ${error.message.split('\n')[0]}`);
  process.exitCode = 1;
} finally {
  await browser?.close();
}
