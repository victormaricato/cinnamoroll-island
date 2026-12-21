import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4176/?debug=1');
  await page.waitForFunction(() => window.__game);
  assert.equal(await page.locator('html').getAttribute('lang'), 'pt-BR');
  await page.locator('[data-open="help"]').first().click();
  assert.ok(await page.locator('#help').isVisible());
  for (const word of [
    'A história',
    'Seu objetivo',
    'WASD',
    'Espaço',
    'Shift',
    'Mocha',
    'Milk',
    'Chiffon',
    'Espresso',
    'Cappuccino',
  ])
    assert.ok((await page.locator('#help').innerText()).includes(word), word);
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#title').isVisible());
  await page.locator('#start').click();
  assert.ok(await page.locator('#intro').isVisible());
  assert.equal(await page.evaluate(() => window.__game.getState().playing), false);
  await page.locator('#intro-next').click();
  assert.match(await page.locator('#intro-count').innerText(), /2/);
  await page.locator('#intro-skip').click();
  assert.equal(await page.evaluate(() => window.__game.getState().introSeen), true);
  assert.ok(await page.locator('#hud').isVisible());
  await page.locator('#hint').waitFor({ state: 'visible' });
  await page.locator('#dismiss-hint').click();
  await page.locator('#hud-help').click();
  assert.equal(await page.evaluate(() => window.__game.getState().paused), true);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => window.__game.getState().paused), false);
  await page.locator('#pause-button').click();
  assert.ok(await page.locator('#journal-panel').isVisible());
  assert.match(await page.locator('#journal-content').innerText(), /Mocha/);
  await page.locator('[data-tab="settings"]').click();
  await page.locator('#sensitivity').fill('1.5');
  await page.locator('#sensitivity').dispatchEvent('input');
  await page.locator('#invert-camera').check();
  await page.locator('#reduced-motion').check();
  await page.locator('#quality').selectOption('high');
  await page.locator('#resume').click();
  await page.reload();
  await page.waitForFunction(() => window.__game);
  assert.match(await page.locator('#start').innerText(), /Continuar/);
  await page.locator('#start').click();
  assert.ok(await page.locator('#intro').isHidden());
  const state = await page.evaluate(() => window.__game.getState());
  assert.equal(state.settings.sensitivity, 1.5);
  assert.equal(state.settings.invert, true);
  assert.equal(state.settings.reducedMotion, true);
  await page.locator('#pause-button').click();
  await page.locator('#exit-title').click();
  assert.ok(await page.locator('#title').isVisible());
  await page.locator('[data-open="settings"]').click();
  assert.ok(await page.locator('#settings-panel').isVisible());
  await page.keyboard.press('Escape');
  await page.locator('[data-open="credits"]').first().click();
  assert.ok(await page.locator('#credits').isVisible());
  await page.keyboard.press('Escape');
  assert.deepEqual(errors, []);
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
  ]) {
    const mobile = await browser.newContext({
      viewport,
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    });
    const phone = await mobile.newPage();
    phone.on('pageerror', (e) => errors.push(e.message));
    phone.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await phone.goto(process.env.GAME_URL || 'http://127.0.0.1:4176/?debug=1');
    await phone.waitForFunction(() => window.__game);
    await phone.locator('#loading').waitFor({ state: 'hidden' });
    async function fits(selector) {
      assert.equal(
        await phone.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false,
      );
      const box = await phone.locator(selector).boundingBox();
      assert.ok(
        box &&
          box.x >= 0 &&
          box.y >= 0 &&
          box.x + box.width <= viewport.width + 1 &&
          box.y + box.height <= viewport.height + 1,
        `${selector} fits ${viewport.width}x${viewport.height}`,
      );
    }
    await fits('#start');
    await phone.locator('[data-open="help"]').first().tap();
    await fits('#help .paper');
    if (viewport.width < 600) {
      const cards = await phone
        .locator('.control-card')
        .evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect().top));
      assert.ok(cards[1] < cards[0], 'Mostre primeiro os comandos do celular em retrato');
    }
    await phone.locator('#help [data-close]').first().tap();
    await phone.locator('#start').tap();
    await fits('#intro .paper');
    await phone.locator('#intro-skip').tap();
    await fits('#pause-button');
    await fits('#hud-help');
    await fits('#touch-jump');
    await phone.locator('#pause-button').tap();
    await fits('#pause .paper');
    await phone.locator('[data-tab="settings"]').tap();
    await phone.locator('#quality').selectOption('low');
    await phone.locator('#resume').tap();
    await phone.reload();
    await phone.waitForFunction(() => window.__game);
    assert.match(await phone.locator('#saved-summary').innerText(), /Missão 1 de 5.*0\/5/);
    await fits('#start');
    await mobile.close();
  }
  assert.deepEqual(errors, []);
  await context.close();
  console.log('PASS: pt-BR, help, intro, hints, journal, settings, reload, title and credits');
} finally {
  await browser.close();
}
