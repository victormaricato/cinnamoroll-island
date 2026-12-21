import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4176/?debug=1');
  await page.waitForFunction(() => window.__game);
  await page.locator('#start').click();
  if (await page.locator('#intro').isVisible()) await page.locator('#intro-skip').click();
  assert.ok(
    await page.evaluate(() => typeof window.__game.getGraphics === 'function'),
    'graphics diagnostics exposed on loopback debug',
  );
  assert.equal(
    await page.evaluate(
      () =>
        document.querySelector('#world').getContext('webgl2').getContextAttributes()
          .preserveDrawingBuffer,
    ),
    false,
    'frame presentation does not retain an expensive drawing buffer',
  );
  assert.ok(
    (await page.evaluate(() => window.__game.pixels())) > 4080,
    'debug pixels still reads actual scene color',
  );
  const read = () => page.evaluate(() => window.__game.getGraphics());
  async function quality(tier) {
    await page.keyboard.press('Escape');
    await page.locator('[data-tab="settings"]').click();
    await page.locator('#quality').selectOption(tier);
    await page.locator('#resume').click();
    await page.waitForTimeout(400);
    return read();
  }
  const low = await quality('low'),
    high = await quality('high'),
    ultra = await quality('ultra');
  assert.equal(low.tier, 'low');
  assert.equal(high.tier, 'high');
  assert.equal(ultra.tier, 'ultra');
  assert.equal(low.shadowSize, 1024);
  assert.equal(low.shadowHz, 10);
  assert.equal(high.shadowHz, 20);
  assert.equal(high.shadowSize, 2048);
  assert.ok(low.buffer.width < high.buffer.width, 'low actually shrinks render buffers');
  assert.equal(low.samples, 0);
  assert.equal(high.samples, 2);
  assert.equal(ultra.samples, 4);
  assert.equal(low.bloom, false);
  assert.equal(low.dofEnabled, false);
  assert.equal(ultra.dofEnabled, true);
  assert.equal(high.bloom, true);
  assert.ok(high.water.reflections, 'high uses planar reflection target');
  assert.equal(low.water.reflections, false);
  await page.keyboard.press('KeyG');
  assert.equal(await page.locator('#graphics-tuner').isVisible(), true);
  for (const [control, value] of Object.entries({
    sun: 1.4,
    exposure: 0.8,
    bloom: 0.15,
    fog: 0.007,
    waves: 0.5,
    grass: 0.3,
    dof: 0.2,
  })) {
    await page.locator(`#tune-${control}`).fill(String(value));
    await page.locator(`#tune-${control}`).dispatchEvent('input');
    assert.equal((await read()).controls[control], value, `${control} changes live graphics`);
  }
  const tuned = await read();
  assert.equal(tuned.sunIntensity, 1.4);
  assert.equal(tuned.exposure, 0.8);
  assert.equal(tuned.bloomStrength, 0.15);
  assert.equal(tuned.fogDensity, 0.007);
  assert.equal(tuned.water.waves, 0.5);
  assert.ok(tuned.grassDensity <= 0.3);
  assert.ok(tuned.grass.count < ultra.grass.count * 0.4);
  assert.equal(tuned.dofAmount, 0.2);
  assert.equal(tuned.dofAperture, 0.0002);
  await page.locator('#tune-sun').focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(
    (await read()).sunIntensity,
    1.45,
    'range keyboard input adjusts sun without moving the player',
  );
  await page.keyboard.press('KeyG');
  assert.equal(
    await page.locator('#graphics-tuner').isVisible(),
    false,
    'G closes tuner while a slider is focused',
  );
  await page.keyboard.press('Escape');
  await page.locator('[data-tab="settings"]').click();
  await page.locator('#swim-camera').selectOption('underwater');
  await page.locator('#resume').click();
  await page.evaluate(() => window.__game.teleport(window.__game.waypoint('pond')));
  await page.waitForFunction(() => window.__game.getGraphics().underwater);
  assert.ok((await read()).cameraY < 0.55);
  await quality('low');
  await quality('high');
  assert.deepEqual(errors, []);
  console.log(
    'PASS cinematic: real quality buffers/shadows/water, all seven live tuner controls, switching and underwater camera.',
  );
} finally {
  await browser.close();
}
