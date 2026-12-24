// Opens the real games online from the hub on this computer. Needs the internet, so it isn't part of npm test.
// Run with: npm run test:live
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { ROOT, serve } from './serve.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const games = JSON.parse(await readFile(path.join(ROOT, 'games.json'), 'utf8'));

for (const { name, link } of games) {
  test(`Play opens the live ${name} in the same tab, and Back returns to the hub`, async () => {
    const site = await serve();
    const browser = await chromium.launch();
    try {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
      const page = await context.newPage();
      const problems = [];
      page.on('pageerror', (error) => problems.push(error.message));
      page.on('response', (response) => { if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`); });
      await page.goto(site.url);
      await page.tap(`[aria-label="Play ${name}"]`);
      await page.waitForURL(link);
      await page.waitForLoadState('networkidle');
      assert.equal(page.url(), link);
      assert.equal(await page.title(), name);
      assert.ok(await page.locator('button:visible').count() > 0, 'the game shows its buttons');
      assert.equal(context.pages().length, 1);
      await page.goBack();
      await page.waitForURL(site.url);
      await page.locator('.slot').nth(games.length - 1).waitFor();
      assert.deepEqual(problems, []);
    } finally {
      await browser.close();
      site.close();
    }
  });
}
