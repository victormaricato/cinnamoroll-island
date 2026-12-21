import { chromium } from 'playwright';
import { writeJsonOutput } from './output.mjs';
const base = process.env.GAME_URL || 'http://127.0.0.1:4176/?debug=1';
const output = process.env.BENCHMARK_OUTPUT || 'tmp-llm/cinn11/benchmark.json';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];
try {
  for (const touch of [false, true]) {
    const context = await browser.newContext({
      viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      isMobile: touch,
      hasTouch: touch,
    });
    const page = await context.newPage();
    await page.goto(base);
    await page.waitForFunction(() => window.__game);
    await page.locator('#start').click();
    if (await page.locator('#intro').isVisible()) await page.locator('#intro-skip').click();
    for (const requested of process.env.QUICK ? ['auto'] : ['auto', 'high', 'low']) {
      await page.keyboard.press('Escape');
      await page.locator('[data-tab="settings"]').click();
      await page.locator('#quality').selectOption(requested);
      await page.locator('#resume').click();
      for (const zone of ['start', 'pond']) {
        await page.evaluate((z) => {
          window.__game.teleport(window.__game.waypoint(z));
          window.__game.setView(0, 0.32, 9);
        }, zone);
        await page.waitForTimeout(process.env.QUICK ? 2000 : 8000);
        const measured = await page.evaluate(
          (duration) =>
            new Promise((resolve) => {
              const samples = [],
                calls = [],
                triangles = [];
              let last = performance.now(),
                start = last;
              function frame(t) {
                samples.push(t - last);
                last = t;
                const r = window.__game.getState().render;
                calls.push(r.calls);
                triangles.push(r.triangles);
                if (t - start < duration) requestAnimationFrame(frame);
                else {
                  samples.sort((a, b) => a - b);
                  const graphics = window.__game.getGraphics();
                  resolve({
                    seconds: (t - start) / 1000,
                    frames: samples.length,
                    fps: (samples.length * 1000) / (t - start),
                    meanMs: (t - start) / samples.length,
                    p50Ms: samples[Math.floor(samples.length * 0.5)],
                    p95Ms: samples[Math.floor(samples.length * 0.95)],
                    meanCalls: calls.reduce((a, b) => a + b) / calls.length,
                    meanTriangles: triangles.reduce((a, b) => a + b) / triangles.length,
                    graphics,
                  });
                }
              }
              requestAnimationFrame(frame);
            }),
          process.env.QUICK ? 4000 : 8000,
        );
        const row = {
          device: touch ? 'Chrome touch emulation' : 'Chrome desktop',
          viewport: touch ? '390x844' : '1440x900',
          requested,
          zone,
          ...measured,
        };
        results.push(row);
        console.log(
          `${row.device} ${requested} ${zone}: ${row.fps.toFixed(1)} FPS, p95 ${row.p95Ms.toFixed(1)} ms`,
        );
        writeJsonOutput(output, results);
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
}
