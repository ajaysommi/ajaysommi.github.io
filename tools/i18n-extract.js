// Collects every piece of text the site shows, keyed exactly as i18n.js looks
// it up, into i18n/source.json: the list the translations are made from.
// It walks each page on a desktop and a phone and opens everything that adds
// words (every landmark's card, the letters, the keepsakes, menus, sheets).
//
//   node tools/i18n-extract.js http://127.0.0.1:4410
//
// Needs Playwright (npm i playwright, or NODE_PATH pointing at one) and the
// site served locally. Uses the installed Google Chrome if there is one.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const SITE = (process.argv[2] || 'http://127.0.0.1:4410').replace(/\/$/, '');
const OUT = path.join(__dirname, '..', 'i18n', 'source.json');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch(fs.existsSync(CHROME) ? { executablePath: CHROME } : {});
  const all = new Map();    // key -> pages it was seen on
  const visit = async (name, url, opts, act) => {
    const ctx = await browser.newContext({ colorScheme: 'dark', ...opts });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    await page.addInitScript(() => { try { localStorage.setItem('site-lang', 'en'); } catch (e) {} });
    let count = 0;
    // what the page has collected so far is saved as it goes: a few spots
    // (the time machine, the bus stop) lead to other pages
    const snap = async () => {
      if (!page.url().includes(url)) return;
      const keys = await page.evaluate(() => window.SiteI18N ? window.SiteI18N.collected() : []).catch(() => []);
      keys.forEach((k) => { if (!all.has(k)) all.set(k, new Set()); if (!all.get(k).has(name)) { all.get(k).add(name); count++; } });
    };
    const open = async () => {
      await page.goto(SITE + '/' + url);
      await page.waitForFunction(() => window.SiteI18N, undefined, { timeout: 30000 });
      await page.evaluate(() => window.SiteI18N.collect());
    };
    await open();
    if (act) await act(page, snap, open);
    await wait(400);
    await snap();
    console.log(`${name.padEnd(16)} ${String(count).padStart(5)} pieces${errors.length ? '  ERRORS: ' + errors.join(' | ') : ''}`);
    await ctx.close();
  };
  const click = (page, sel) => page.locator(sel).first().dispatchEvent('click', undefined, { timeout: 2500 }).catch(() => {});
  const desktop = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };
  const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

  const townReady = (page) => page.waitForFunction(() => document.querySelector('#town')?._poke && !document.querySelector('#town.intro, html.is-loading'), undefined, { timeout: 60000 });
  await visit('town', 'index.html?lang=en', desktop, async (page, snap, open) => {
    await townReady(page);
    await wait(1500);
    // the places with a card (some spots on the street are links to other pages)
    const ids = await page.evaluate(() => Object.keys(JSON.parse(document.getElementById('town-data').textContent).roles)
      .filter((id) => document.querySelector(`.tw-hot[data-id="${id}"]`)));
    for (const id of ids) {
      if (!page.url().includes('index.html')) { await open(); await townReady(page); await wait(1200); }
      await snap();
      await click(page, `.tw-hot[data-id="${id}"]`);
      await wait(1400);
      // every letter in the mailbox, and a photo opened full size
      const letters = await page.locator('.tw-panel [data-letter]').count();
      for (let i = 0; i < letters; i++) { await click(page, `.tw-panel [data-letter="${i}"]`); await wait(150); }
      if (await page.locator('.tw-panel .tw-p-pics button, .tw-panel .tw-p-steps button').count()) {
        await click(page, '.tw-panel .tw-p-pics button, .tw-panel .tw-p-steps button');
        await wait(500); await page.keyboard.press('Escape'); await wait(300);
      }
      await click(page, '.tw-panel .tw-x');
      await wait(900);
    }
    for (const m of ['baby', 'trike']) {
      await click(page, `[data-memory="${m}"]`); await wait(1600);
      await click(page, '.tw-memory-close'); await wait(900);
    }
    for (const b of ['#twWx', '#twMenu']) { await click(page, b); await wait(300); await page.keyboard.press('Escape'); }
  });
  await visit('town-phone', 'index.html', phone, async (page) => {
    await wait(5000);
    await click(page, '#navToggle'); await wait(700); await page.keyboard.press('Escape'); await wait(300);
    // every tab of the tabbed layout
    const tabs = await page.locator('.mx-tabs button').count();
    for (let i = 0; i < tabs; i++) { await click(page, `.mx-tabs button >> nth=${i}`); await wait(500); }
    await click(page, '.recs-more'); await wait(500);
  });
  await visit('classic', 'classic.html', desktop, async (page) => {
    await wait(4500);
    await click(page, '#paletteBtn'); await wait(600); await page.keyboard.type('a'); await wait(400); await page.keyboard.press('Escape'); await wait(300);
    await click(page, '.recs-more'); await wait(600);
    await click(page, '#themeBtn'); await wait(500); await click(page, '#themeBtn'); await wait(500);
  });
  await visit('classic-phone', 'classic.html', phone, async (page) => {
    await wait(4500);
    await click(page, '#navToggle'); await wait(700); await page.keyboard.press('Escape');
  });
  await visit('resume', 'resume.html', desktop);
  await visit('404', '404.html', desktop);
  await browser.close();

  const list = [...all].map(([k, on]) => ({ k, on: [...on] }));
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(list, null, 1) + '\n');
  const words = list.reduce((n, { k }) => n + k.replace(/<\/?\d+\/?>/g, ' ').split(/\s+/).filter(Boolean).length, 0);
  console.log(`\n${list.length} unique pieces, about ${words} words -> ${path.relative(process.cwd(), OUT)}`);
})();
