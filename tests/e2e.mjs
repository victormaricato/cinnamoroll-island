import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PNG } from 'pngjs';
const base = 'http://127.0.0.1:4173',
  errors = [],
  requests = [];
let browser, server;
fs.mkdirSync('screenshots', { recursive: true });
async function waitServer() {
  for (let i = 0; i < 80; i++) {
    try {
      const r = await fetch(base);
      if (r.ok) return;
    } catch {}
    if (server.exitCode !== null) throw Error('Production preview exited before becoming ready.');
    await new Promise((r) => setTimeout(r, 100));
  }
  throw Error('Production preview did not start on localhost:4173.');
}
async function capture(page, name) {
  await page.waitForTimeout(350);
  await page.screenshot({ path: `screenshots/${name}.png`, animations: 'disabled' });
  const canvas = await page.locator('#world').screenshot();
  const png = PNG.sync.read(canvas);
  const colors = new Set();
  let min = 255,
    max = 0;
  for (let i = 0; i < png.data.length; i += 4 * 97) {
    const r = png.data[i],
      g = png.data[i + 1],
      b = png.data[i + 2];
    colors.add((r >> 3) * 1024 + (g >> 3) * 32 + (b >> 3));
    min = Math.min(min, r, g, b);
    max = Math.max(max, r, g, b);
  }
  assert.ok(
    colors.size > 70,
    `${name}: canvas must have rendered scene detail, got ${colors.size} colors`,
  );
  assert.ok(max - min > 80, `${name}: canvas has meaningful contrast`);
}
function monitor(page) {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`${m.text()} ${m.location().url}`);
  });
  page.on('request', (r) => {
    if (!r.url().startsWith(base) && !r.url().startsWith('data:')) requests.push(r.url());
  });
}
const state = (p) => p.evaluate(() => window.__game.getState());
async function waypoint(page, kind, index = 0) {
  await page.evaluate(
    ({ kind, index }) => window.__game.teleport(window.__game.waypoint(kind, index)),
    { kind, index },
  );
  await page.waitForTimeout(180);
}
async function closeDialogue(page, touch = false) {
  for (let i = 0; i < 12 && (await state(page)).dialogue; i++) {
    if (touch) await page.locator('#advance').tap();
    else await page.keyboard.press('KeyE');
    await page.waitForTimeout(35);
  }
  assert.equal((await state(page)).dialogue, false);
}
async function introduce(page, i, touch = false) {
  await waypoint(page, 'npc', i);
  if (touch) await page.locator('#touch-interact').tap();
  else await page.keyboard.press('KeyE');
  assert.equal((await state(page)).dialogue, true, `dialogue opens for quest ${i}`);
  assert.equal((await state(page)).talked[i], true);
  await closeDialogue(page, touch);
}
async function gather(page, i, touch = false) {
  await waypoint(page, 'star', i);
  if (touch) await page.locator('#touch-interact').tap();
  else await page.keyboard.press('KeyE');
  assert.equal((await state(page)).stars[i], true, `real collection trigger for star ${i}`);
}
try {
  server = spawn(
    process.execPath,
    [
      'node_modules/vite/bin/vite.js',
      'preview',
      '--host',
      '127.0.0.1',
      '--port',
      '4173',
      '--strictPort',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );
  let output = '';
  server.stdout.on('data', (d) => (output += d));
  server.stderr.on('data', (d) => (output += d));
  server.on('error', (e) => errors.push(e.message));
  try {
    await waitServer();
  } catch (e) {
    throw Error(`${e.message}\n${output}`);
  }
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  monitor(page);
  await page.goto(base + '/?debug=1');
  await page.waitForFunction(() => window.__game);
  await page.waitForTimeout(600);
  await capture(page, '01-title');
  assert.equal(await page.locator('#start').isVisible(), true);
  await page.locator('#start').click();
  assert.equal((await state(page)).playing, true);
  const before = (await state(page)).player;
  await page.keyboard.down('KeyW');
  await page.waitForFunction(
    (pos) => {
      const p = window.__game.getState().player;
      return Math.hypot(p.x - pos.x, p.z - pos.z) > 1;
    },
    before,
    { timeout: 4500 },
  );
  await page.keyboard.up('KeyW');
  const after = (await state(page)).player;
  assert.ok(Math.hypot(after.x - before.x, after.z - before.z) > 1, 'W moves Pip');
  await page.keyboard.press('Space');
  await page.waitForFunction((floor) => window.__game.getState().player.y > floor + 0.3, after.y, {
    timeout: 4500,
  });
  assert.ok((await state(page)).player.y > after.y + 0.3, 'Space jumps');
  await page.keyboard.press('Space');
  assert.equal((await state(page)).player.fluttered, true, 'second jump flutters');
  await waypoint(page, 'npc', 0);
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(700);
  await capture(page, '02-meadow');
  await closeDialogue(page);
  await gather(page, 0);
  await introduce(page, 1);
  assert.equal((await state(page)).glide, true);
  await waypoint(page, 'updraft');
  await page.waitForFunction(() => window.__game.getState().player.y > 7);
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyD');
  await page.waitForFunction(() => window.__game.getState().player.gliding);
  await page.evaluate(() => window.__game.setView(0.6, 0.3, 12));
  await capture(page, '03-glide');
  await page.keyboard.up('ShiftLeft');
  await page.keyboard.up('KeyD');
  await waypoint(page, 'pond');
  await page.waitForFunction(() => window.__game.getState().player.swimming);
  await capture(page, '04-pond');
  await gather(page, 1);
  await introduce(page, 2);
  await waypoint(page, 'star', 2);
  await page.evaluate(() => window.__game.setView(0.15, 0.25, 14));
  await capture(page, '05-waterfall');
  await page.keyboard.press('KeyE');
  assert.equal((await state(page)).stars[2], true);
  await introduce(page, 3);
  await waypoint(page, 'star', 3);
  await page.evaluate(() => window.__game.setView(0.1, 0.25, 10));
  await capture(page, '06-grotto');
  await page.keyboard.press('KeyE');
  assert.equal((await state(page)).stars[3], true);
  await introduce(page, 4);
  await waypoint(page, 'root');
  await page.evaluate(() => window.__game.setView(0.6, 0.35, 14));
  await capture(page, '07-rootwall');
  await gather(page, 4);
  await waypoint(page, 'lantern');
  await page.keyboard.press('KeyE');
  assert.equal((await state(page)).finale, true);
  assert.equal(await page.locator('#finale').isVisible(), true);
  assert.equal(await page.locator('#hud').isVisible(), false, 'hide stale objectives at finale');
  await capture(page, '08-summit');
  await page.locator('#free-roam').click();
  assert.equal(await page.locator('#hud').isVisible(), true, 'restore free roam controls');
  assert.equal(await page.locator('#finale').isVisible(), false);
  await page.reload();
  await page.waitForFunction(() => window.__game);
  assert.match(await page.locator('#start').textContent(), /Continue/);
  await page.locator('#start').click();
  assert.equal((await state(page)).finale, true);
  assert.deepEqual((await state(page)).stars, [true, true, true, true, true]);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#pause').isVisible(), true);
  await page.locator('#resume').click();
  assert.equal((await state(page)).paused, false);
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  const phone = await mobile.newPage();
  monitor(phone);
  await phone.goto(base + '/?debug=1');
  await phone.waitForFunction(() => window.__game);
  await capture(phone, '09-mobile-title');
  await phone.locator('#start').tap();
  assert.equal(await phone.locator('#touch-controls').isVisible(), true);
  const pm = (await state(phone)).player;
  // Chrome's touch protocol produces trusted pointer events and pointer capture.
  const touchSession = await mobile.newCDPSession(phone);
  const joy = phone.locator('#joystick');
  const bounds = await joy.boundingBox();
  await touchSession.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: bounds.x + 58, y: bounds.y + 22, id: 9 }],
  });
  await phone.waitForFunction(
    (pos) => {
      const p = window.__game.getState().player;
      return Math.hypot(p.x - pos.x, p.z - pos.z) > 1;
    },
    pm,
    { timeout: 4500 },
  );
  await touchSession.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.ok(
    Math.hypot((await state(phone)).player.x - pm.x, (await state(phone)).player.z - pm.z) > 1,
    'touch joystick moves',
  );
  await phone.locator('#touch-jump').tap();
  await phone.waitForFunction(() => !window.__game.getState().player.grounded, null, {
    timeout: 4500,
  });
  assert.equal((await state(phone)).player.grounded, false, 'touch jump');
  await introduce(phone, 0, true);
  await gather(phone, 0, true);
  await introduce(phone, 1, true);
  await waypoint(phone, 'updraft');
  await phone.waitForFunction(() => window.__game.getState().player.y > 5);
  const glide = phone.locator('#touch-glide'),
    gb = await glide.boundingBox();
  await touchSession.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: gb.x + 20, y: gb.y + 20, id: 11 }],
  });
  await phone.waitForFunction(() => window.__game.getState().player.gliding);
  await capture(phone, '10-mobile-play');
  await touchSession.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.equal(
    await phone.evaluate(() => document.documentElement.scrollHeight > innerHeight),
    false,
    'mobile does not scroll',
  );
  await phone.setViewportSize({ width: 844, height: 390 });
  await phone.waitForTimeout(200);
  assert.equal(await phone.locator('#touch-jump').isVisible(), true);
  assert.equal(
    await phone.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    false,
  );
  await mobile.close();
  await context.close();
  const offline = await browser.newContext();
  const offPage = await offline.newPage();
  monitor(offPage);
  await offPage.goto(base);
  await offPage.evaluate(() => navigator.serviceWorker.ready);
  await offPage.reload();
  await offPage.waitForFunction(() => navigator.serviceWorker.controller !== null);
  assert.equal(
    await offPage.evaluate(() => typeof window.__game),
    'undefined',
    'debug API absent without explicit flag',
  );
  await offline.setOffline(true);
  await offPage.reload();
  await offPage.locator('#loading').waitFor({ state: 'hidden', timeout: 12000 });
  await offPage.locator('#start').click();
  await offPage.locator('#title').waitFor({ state: 'hidden' });
  await offline.close();
  assert.deepEqual(errors, [], 'no console or page errors');
  assert.deepEqual(requests, [], 'no remote runtime requests');
  console.log(
    'PASS: desktop journey, five real quest triggers, actual glide, finale, save/continue, mobile controls, offline shell, and 10 nonblank screenshots.',
  );
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  if (server && server.exitCode === null) {
    server.kill('SIGTERM');
    await Promise.race([once(server, 'exit'), new Promise((r) => setTimeout(r, 3000))]);
  }
}
