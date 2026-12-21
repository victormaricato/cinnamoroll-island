import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonOutput } from './output.mjs';
const output = process.env.CAPTURE_DIR || 'screenshots/cinematic';
const base = process.env.GAME_URL || 'http://127.0.0.1:4176/?debug=1';
fs.mkdirSync(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [],
  report = [];
async function capture(p, name) {
  await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(output, name + '.png') });
  report.push({
    name,
    graphics: await p.evaluate(() => window.__game.getGraphics()),
    state: await p.evaluate(() => window.__game.getState().render),
  });
}
async function waypoint(p, kind, index = 0) {
  await p.evaluate(
    ({ kind, index }) => window.__game.teleport(window.__game.waypoint(kind, index)),
    { kind, index },
  );
  await p.waitForTimeout(250);
}
async function talk(p, i) {
  await waypoint(p, 'npc', i);
  if (i === 0) {
    // Frame both friends side by side rather than hiding Mocha behind an ear.
    await p.evaluate(() => {
      window.__game.setView(-0.74, 0.2, 9.2, { x: -0.85, y: -0.62, z: -0.85 });
      window.__game.face(-1.15);
    });
  }
  await p.keyboard.press('KeyE');
  if (i === 0) {
    await p.waitForFunction(() =>
      document.querySelector('#dialogue-text').textContent.endsWith('Açúcar.'),
    );
    await capture(p, '18-dialogue');
  }
  for (let j = 0; j < 12 && (await p.evaluate(() => window.__game.getState().dialogue)); j++) {
    await p.keyboard.press('KeyE');
    await p.waitForTimeout(30);
  }
}
async function gather(p, i) {
  await waypoint(p, 'star', i);
  await p.keyboard.press('KeyE');
}
try {
  const c = await browser.newContext({
    viewport: { width: 1600, height: 1000 },
    deviceScaleFactor: 1,
  });
  const p = await c.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await p.goto(base);
  await p.waitForFunction(() => window.__game);
  await capture(p, '01-title');
  await p.locator('[data-open="help"]').first().click();
  await capture(p, '14-como-jogar');
  await p.keyboard.press('Escape');
  await p.locator('#start').click();
  if (await p.locator('#intro').isVisible()) {
    await capture(p, '15-intro');
    await p.locator('#intro-skip').click();
  }
  await p.keyboard.press('Escape');
  await capture(p, '16-diario');
  await p.locator('[data-tab="settings"]').click();
  await capture(p, '17-ajustes');
  await p.locator('#quality').selectOption('high');
  await p.locator('#resume').click();
  await waypoint(p, 'npc', 0);
  await p.evaluate(() => {
    const a = window.__game.waypoint('npc', 0);
    window.__game.teleport(a.x - 6.6, a.y, a.z - 0.2);
    window.__game.face(-0.3);
    window.__game.setView(-0.22, 0.32, 11.8, { x: 2.45, y: 0.5, z: -0.75 });
  });
  await capture(p, '02-meadow');
  await talk(p, 0);
  await gather(p, 0);
  await talk(p, 1);
  await waypoint(p, 'updraft');
  await p.waitForFunction(() => window.__game.getState().player.y > 13);
  await p.keyboard.down('ShiftLeft');
  await p.evaluate(() => {
    window.__game.teleport(22, 12, 3);
    window.__game.face(0.5);
    window.__game.setView(0.55, 0.65, 14, { x: 0, y: -1.5, z: 0 });
  });
  await capture(p, '03-glide');
  await p.keyboard.up('ShiftLeft');
  await waypoint(p, 'pond');
  await p.evaluate(() => {
    window.__game.face(0);
    window.__game.setView(0.35, 0.18, 8);
  });
  await capture(p, '04-swimming');
  await p.keyboard.press('Escape');
  await p.locator('[data-tab="settings"]').click();
  await p.locator('#swim-camera').selectOption('underwater');
  await p.locator('#resume').click();
  await capture(p, '05-underwater');
  await p.keyboard.press('Escape');
  await p.locator('[data-tab="settings"]').click();
  await p.locator('#swim-camera').selectOption('surface');
  await p.locator('#resume').click();
  await gather(p, 1);
  await talk(p, 2);
  await waypoint(p, 'star', 2);
  await p.evaluate(() => {
    window.__game.teleport(44, 2, -27);
    window.__game.face(0);
    window.__game.setView(0.3, 0.22, 18, { x: 1, y: 3, z: -4 });
  });
  await capture(p, '06-waterfall');
  await gather(p, 2);
  await talk(p, 3);
  await waypoint(p, 'star', 3);
  await p.evaluate(() => {
    window.__game.face(0);
    window.__game.setView(0.45, 0.25, 10);
  });
  await capture(p, '07-grotto');
  await gather(p, 3);
  await talk(p, 4);
  await waypoint(p, 'root');
  await p.evaluate(() => window.__game.setView(0.6, 0.35, 15, { x: 0, y: 2, z: 0 }));
  await capture(p, '08-root-wall');
  await gather(p, 4);
  await waypoint(p, 'lantern');
  await p.keyboard.press('KeyE');
  await capture(p, '21-finale');
  await p.locator('#free-roam').click();
  await p.evaluate(() => {
    window.__game.teleport(-38, 18, -48.5);
    window.__game.face(0);
    window.__game.setView(0.2, 0.26, 18, { x: 0, y: 1, z: -4 });
  });
  await capture(p, '09-festival');
  await c.close();
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  const phone = await mobile.newPage();
  phone.on('pageerror', (e) => errors.push(e.message));
  phone.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await phone.goto(base);
  await phone.waitForFunction(() => window.__game);
  await capture(phone, '10-mobile-title');
  await phone.locator('[data-open="help"]').first().tap();
  await capture(phone, '19-mobile-help');
  await phone.locator('#help [data-close]').first().tap();
  await phone.locator('#start').tap();
  if (await phone.locator('#intro').isVisible()) await phone.locator('#intro-skip').tap();
  await capture(phone, '11-mobile-play');
  await phone.setViewportSize({ width: 844, height: 390 });
  await capture(phone, '20-mobile-landscape');
  await mobile.close();
  const qualityContext = await browser.newContext({
    viewport: { width: 1600, height: 1000 },
    deviceScaleFactor: 1,
  });
  const qualityPage = await qualityContext.newPage();
  qualityPage.on('pageerror', (e) => errors.push(e.message));
  qualityPage.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await qualityPage.goto(base);
  await qualityPage.waitForFunction(() => window.__game);
  await qualityPage.locator('#start').click();
  if (await qualityPage.locator('#intro').isVisible())
    await qualityPage.locator('#intro-skip').click();
  for (const [index, tier] of ['auto', 'low'].entries()) {
    await qualityPage.keyboard.press('Escape');
    await qualityPage.locator('[data-tab="settings"]').click();
    await qualityPage.locator('#quality').selectOption(tier);
    await qualityPage.locator('#resume').click();
    await waypoint(qualityPage, 'pond');
    await qualityPage.evaluate(() => {
      window.__game.face(0);
      window.__game.setView(0.35, 0.18, 8);
    });
    if (tier === 'auto') await qualityPage.waitForTimeout(6500);
    await capture(qualityPage, `${12 + index}-pond-${tier}`);
  }
  await qualityContext.close();
  writeJsonOutput(
    output.startsWith('screenshots')
      ? 'tmp-llm/cinn11/final-capture-data.json'
      : path.join(output, 'capture-data.json'),
    { report, errors },
  );
  if (errors.length) throw Error(errors.join('\n'));
  console.log(`Captured ${report.length} cinematic views in ${output}`);
} finally {
  await browser.close();
}
