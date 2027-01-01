// Run against the local preview with Playwright installed.
// node tools/check-town-intro.js http://127.0.0.1:8791
// Set CHROME_CHANNEL=chrome for installed Chrome and WEBKIT_PATH for a custom WebKit.
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const url = process.argv[2] || 'http://127.0.0.1:8791/';

async function check(engine, options) {
  const browser = await engine.launch(options);
  try {
    const page = await browser.newPage({
      viewport: { width: 1420, height: 830 }, deviceScaleFactor: 2, reducedMotion: 'no-preference'
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('https://**/*', route => route.abort());
    if (engine === chromium) {
      const session = await page.context().newCDPSession(page);
      await session.send('Emulation.setCPUThrottlingRate', { rate: 6 });
      await session.send('Network.enable');
      await session.send('Network.setCacheDisabled', { cacheDisabled: true });
      // Cross the old seven-second cutoff before the picker even runs.
      await page.route('**/i18n.js*', async route => {
        await new Promise(resolve => setTimeout(resolve, 8200));
        await route.continue();
      }, { times: 1 });
    }
    // Keep a photo from an initially offscreen stop pending until the
    // loader has acknowledged the delay. The street itself can load.
    let releasePhoto;
    const pendingPhoto = new Promise(resolve => { releasePhoto = resolve; });
    await page.route('**/toyota-sign-800.webp*', async route => {
      await pendingPhoto;
      await route.continue();
    }, { times: 1 });
    await page.addInitScript(busy => {
      localStorage.setItem('site-lang', 'es');
      if (busy) setInterval(() => {
        const deadline = performance.now() + 24;
        while (performance.now() < deadline) { /* simulate a busy main thread */ }
      }, 42);
      const report = window.introTest = { heights: [], lostMark: false };
      document.addEventListener('animationend', event => {
        if (event.animationName === 'm-line-fill') report.filled = performance.now();
      });
      function sample() {
        const loader = document.getElementById('pageLoader');
        if (loader?.classList.contains('is-flying')) {
          report.wink ??= performance.now();
          const a = loader.querySelector('.mk-a');
          // Stop sampling before the intentional shrink into the header.
          if (performance.now() - report.wink > 450) return;
          report.heights.push(loader.querySelector('.mk-dot circle').getBoundingClientRect().height);
          if (!a.querySelector('path').getBoundingClientRect().width || getComputedStyle(a).opacity === '0') {
            report.lostMark = true;
          }
        }
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    }, engine === webkit);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    const choices = page.locator('.lang-pick.is-ready .lang-entry');
    await choices.first().waitFor();
    assert.equal(await choices.count(), 6);
    await page.waitForTimeout(8000);
    assert(await page.evaluate(() => window.SiteI18N.holding && !window.introTest.filled));
    await page.locator('.lang-pick [lang=en]').focus();
    await page.keyboard.press('Enter');
    try {
      await page.locator('.town-load-note.visible').waitFor({ timeout: 6000 });
      assert(await page.evaluate(() => !window.introTest.filled && !window.introTest.wink),
        'Bar finished before dealership art arrived');
    } finally {
      releasePhoto();
    }
    await page.waitForFunction(() => !document.documentElement.classList.contains('is-loading') &&
      !document.querySelector('#town.intro'));
    const { heights, filled, wink, lostMark } = await page.evaluate(() => window.introTest);
    assert(wink > filled, 'Wink must follow the completed bar');
    assert(!lostMark, 'AJ collapsed during wink');
    const closed = heights.findIndex(h => h < heights[0] * .15);
    assert(closed > 0 && heights.slice(closed).some(h => h > heights[0] * .9), 'Missing close or reopen');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await choices.first().waitFor();
    assert.deepEqual(errors, []);
    console.log(engine.name(), 'passed', heights.length, 'wink samples,', Math.round(wink - filled), 'ms after fill');
  } finally {
    await browser.close();
  }
}

(async () => {
  await check(chromium, { channel: process.env.CHROME_CHANNEL });
  await check(webkit, { executablePath: process.env.WEBKIT_PATH });
})().catch(error => { console.error(error); process.exitCode = 1; });
