// Checks the live page in a real browser:
//  - every language has exactly the same translation keys and the HTML uses no missing key
//  - the text written in index.html (what search engines and people without JavaScript read) is the Spanish copy
//  - first screen: the profile is seen in full (12 viewports)
//  - no horizontal overflow on phones, no JavaScript errors
//  - the visitor's browser language is picked up (unsupported ones fall back to English)
//  - printing the live page (Ctrl+P) stays on one page with all sections
//  - the cover letter (web text in its dialog, paper text in the printout) and the PDF options (photo, letter):
//    the choice is remembered, the right pre-rendered variant downloads, Ctrl+P follows the choice
//  - the personalised link (?para=Company) names the company in the letter, as plain text, and asks the PDF
//    with the letter from the on-demand renderer
//  - the phone top bar (language · PDF · menu): the menu reaches every secondary action, the PDF is one tap,
//    and a plain download offers the cover-letter variant
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, VARIANTS, variantName, loadTranslations, startServer, launch, newContext, pool, pdfText } from './lib.mjs';

const failures = [];
const fail = (message) => { failures.push(message); console.log(`✗ ${message}`); };

// ── Translations ────────────────────────────────────────────────
const { T } = loadTranslations();
const reference = Object.keys(T.es).sort().join();
for (const [lang, copy] of Object.entries(T)) {
  if (Object.keys(copy).sort().join() !== reference) fail(`translations: "${lang}" keys differ from "es"`);
  for (const [key, value] of Object.entries(copy)) {
    if (typeof value !== 'string' || !value.trim()) fail(`translations: ${lang}.${key} is empty`);
    if (/\d \d{3}\b/.test(value)) fail(`translations: ${lang}.${key} has a number that can end up on two lines (it needs a no-break space)`);
  }
}
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
for (const key of new Set([...html.matchAll(/data-i18n="([^"]+)"/g)].map(m => m[1]))) {
  if (!(key in T.es)) fail(`index.html uses missing key "${key}"`);
}
const unescape = text => text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\u00a0/g, ' ').trim();
for (const [, key, text] of html.matchAll(/data-i18n="([^"]+)"[^>]*>([^<]*)</g)) {
  if (!key.startsWith('aria_') && T.es[key] && unescape(text) !== unescape(T.es[key])) fail(`index.html: the text of "${key}" is not the Spanish one (${unescape(text).slice(0, 50)}…)`);
}
console.log(`translations: ${Object.keys(T).length} languages checked`);

// ── Browser checks ─────────────────────────────────────────────
const VIEWPORTS = [[1920, 1080], [1920, 890], [1536, 730], [1440, 800], [1366, 657], [1280, 640],
  [1024, 700], [768, 1024], [430, 932], [390, 844], [375, 667], [360, 640]];

const { server, origin } = await startServer();
const { browser, context } = await launch();
try {
  await pool(VIEWPORTS, async ([width, height]) => {
    const own = await newContext(browser);
    const page = await own.newPage();
    await page.setViewportSize({ width, height });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${origin}/?lang=es`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.documentElement.classList.contains('cv-loading'), null, { timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const box = selector => document.querySelector(selector).getBoundingClientRect();
      return {
        profileBottom: box('.profile').bottom,
        wrapperWidth: box('.wrapper').width
      };
    });
    const label = `${width}x${height}`;
    if (m.profileBottom > height) fail(`${label}: profile cut by the fold (bottom ${Math.round(m.profileBottom)})`);
    if (m.wrapperWidth > width + 1) fail(`${label}: page wider than the viewport (${Math.round(m.wrapperWidth)}px)`);
    if (errors.length) fail(`${label}: JavaScript errors: ${errors.join(' | ')}`);
    await own.close();
  });
  console.log(`first screen: ${VIEWPORTS.length} viewports checked`);

  for (const [locale, expected] of [['fr-FR', 'fr'], ['de-DE', 'de'], ['fi-FI', 'en'], ['es-ES', 'es']]) {
    const ctx = await browser.newContext({ locale });
    const page = await ctx.newPage();
    await page.goto(`${origin}/`, { waitUntil: 'networkidle' });
    const lang = await page.evaluate(() => document.documentElement.lang);
    if (lang !== expected) fail(`browser language ${locale}: page opened in "${lang}", expected "${expected}"`);
    await ctx.close();
  }
  console.log('language detection checked');

  for (const lang of ['es', 'en', 'ru']) {
    const page = await context.newPage();
    await page.setViewportSize({ width: 1366, height: 800 });
    await page.goto(`${origin}/?lang=${lang}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.documentElement.classList.contains('cv-loading'));
    const scrollBefore = await page.evaluate(() => {
      document.querySelector('.footer-link').focus({ preventScroll: true });
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
      return window.scrollY;
    });
    await page.evaluate(() => {
      delete window.PRINT_FIT; // Browser printing must measure this browser's font metrics.
      window.dispatchEvent(new Event('beforeprint'));
    });
    const mediaRestored = await page.evaluate(() =>
      document.body.style.width === '' &&
      document.querySelector('link[href="index.css"]').media === 'screen' &&
      document.querySelector('link[href="print.css"]').media === 'print');
    if (!mediaRestored) fail(`Ctrl+P (${lang}): temporary print styles leaked into the screen layout`);
    const { pages, text } = await pdfText(await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true }));
    const returnState = await page.evaluate(() => ({ y: window.scrollY, focused: document.activeElement.matches('.footer-link') }));
    if (Math.abs(returnState.y - scrollBefore) > 1 || !returnState.focused) fail(`Ctrl+P (${lang}): reading position or keyboard focus was lost`);
    if (pages !== 1) fail(`Ctrl+P (${lang}): ${pages} pages`);
    if (!text.includes('Capacitor') || !text.includes('UPV/EHU')) fail(`Ctrl+P (${lang}): sections missing from the printout`);
    await page.close();
  }
  console.log('browser printing (Ctrl+P) checked');

  // ── Cover letter + PDF options ──
  // (a fresh browser context each time: the chosen options are remembered in localStorage)
  await pool(['es', 'en', 'ar'], async lang => {
    const fresh = await newContext(browser, { acceptDownloads: true });
    const page = await fresh.newPage();
    await page.setViewportSize({ width: 1366, height: 800 });
    await page.goto(`${origin}/?lang=${lang}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.documentElement.classList.contains('cv-loading'));

    // The web letter lives in a dialog and uses its own text, adapted to the screen
    await page.click('#letter-btn');
    const web = await page.evaluate(() => {
      const dialog = document.getElementById('letter-dialog');
      return { open: dialog.open, text: dialog.innerText };
    });
    if (!web.open) fail(`letter (${lang}): the dialog did not open`);
    if (!web.text.includes(T[lang].letter_p1.slice(0, 40))) fail(`letter (${lang}): web text missing`);
    if (!web.text.includes(T[lang].letter_web_p2.slice(0, 40))) fail(`letter (${lang}): the web version of the second paragraph is missing`);
    if (web.text.includes(T[lang].letter_print_p2.slice(-40))) fail(`letter (${lang}): the paper wording leaked into the web letter`);
    await page.keyboard.press('Escape');
    if (await page.evaluate(() => document.getElementById('letter-dialog').open)) fail(`letter (${lang}): Escape did not close the dialog`);

    // The paper text is its own copy, hidden on screen
    const paper = await page.evaluate(() => {
      const el = document.getElementById('letter-print');
      return { shown: getComputedStyle(el).display !== 'none', text: el.textContent };
    });
    if (paper.shown) fail(`letter (${lang}): the paper letter is visible on screen`);
    if (!paper.text.includes(T[lang].letter_print_p2.slice(-40))) fail(`letter (${lang}): paper text missing`);

    // Options dialog: defaults, remembered choice
    await page.click('#print-opts-btn');
    const defaults = await page.evaluate(() => ({ photo: document.getElementById('opt-photo').checked, letter: document.getElementById('opt-letter').checked }));
    if (!defaults.photo || defaults.letter) fail(`PDF options (${lang}): defaults should be photo on, letter off`);
    await page.locator('label.opt-row:has(#opt-letter)').click();
    await page.locator('label.opt-row:has(#opt-photo)').click();
    const classes = await page.evaluate(() => [...document.documentElement.classList].filter(c => c.startsWith('opt-')).sort().join());
    if (classes !== 'opt-letter,opt-no-photo') fail(`PDF options (${lang}): classes after choosing are "${classes}"`);

    // The pre-rendered variant for that choice downloads
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#opt-download')]);
    const expectedName = `Eneko_Ruiz_CV_${lang.toUpperCase()}_Letter_NoPhoto.pdf`;
    if (download.suggestedFilename() !== expectedName) fail(`PDF options (${lang}): downloaded "${download.suggestedFilename()}", expected ${expectedName}`);
    const pdf = await pdfText(readFileSync(await download.path()));
    if (pdf.pages !== 2) fail(`PDF options (${lang}): the downloaded PDF has ${pdf.pages} pages, expected the letter + the CV`);

    // Reload: the choice is remembered, and Ctrl+P follows it
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.documentElement.classList.contains('cv-loading'));
    const kept = await page.evaluate(() => [...document.documentElement.classList].filter(c => c.startsWith('opt-')).sort().join());
    if (kept !== 'opt-letter,opt-no-photo') fail(`PDF options (${lang}): the choice was not remembered (${kept})`);
    // The main button downloads at once, with the remembered options
    const [quick] = await Promise.all([page.waitForEvent('download'), page.click('#print-btn')]);
    if (quick.suggestedFilename() !== expectedName) fail(`PDF button (${lang}): downloaded "${quick.suggestedFilename()}" without asking, expected ${expectedName}`);
    await fresh.close();
  });

  // Ctrl+P in every variant stays within its pages: the CV on one, the letter before it on another
  await pool(['es', 'de', 'ru', 'ar'].flatMap(lang => VARIANTS.map(variant => ({ lang, variant }))), async ({ lang, variant }) => {
    const fresh = await newContext(browser);
    const page = await fresh.newPage();
    await page.setViewportSize({ width: 1366, height: 800 });
    await page.goto(`${origin}/?lang=${lang}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.documentElement.classList.contains('cv-loading'));
    await page.evaluate(({ photo, letter }) => {
      document.getElementById('print-opts-btn').click();
      for (const [id, wanted] of [['opt-photo', photo], ['opt-letter', letter]]) {
        const box = document.getElementById(id);
        if (box.checked !== wanted) box.click();
      }
      document.getElementById('print-dialog').close();
      window.dispatchEvent(new Event('beforeprint'));
    }, variant);
    const { pages, text } = await pdfText(await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true }));
    const expected = variant.letter ? 2 : 1;
    if (pages !== expected) fail(`Ctrl+P (${lang}${variantName(variant)}): ${pages} pages, expected ${expected}`);
    // The letter repeats the contact line in its header: the email shows up twice with it, once without
    const emails = text.split('eneekoruiz@gmail.com').length - 1;
    if (emails !== (variant.letter ? 2 : 1)) fail(`Ctrl+P (${lang}${variantName(variant)}): the email appears ${emails} times, so the letter is ${variant.letter ? 'missing' : 'present though not chosen'}`);
    await fresh.close();
  });

  // ── Personalised link ──
  {
    const fresh = await browser.newContext({ viewport: { width: 1366, height: 800 } });
    const page = await fresh.newPage();
    await page.goto(`${origin}/?lang=es&para=${encodeURIComponent('Iberdrola <img src=x onerror=alert(1)>')}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.documentElement.classList.contains('cv-loading'));
    const letter = await page.evaluate(() => [...document.querySelectorAll('.cl-company')].map(p => ({ hidden: p.hidden, text: p.textContent, html: p.innerHTML })));
    if (letter.length !== 2 || letter.some(p => p.hidden || !p.text.includes('Iberdrola'))) fail(`personalised link: the letters do not name the company (${JSON.stringify(letter)})`);
    if (letter.some(p => /[<>]/.test(p.html))) fail('personalised link: markup from the link reached the page');
    // The PDF with the letter cannot be pre-rendered for a company: it comes from /api/pdf with the name
    await page.click('#print-opts-btn');
    await page.locator('label.opt-row:has(#opt-letter)').click();
    const [request] = await Promise.all([page.waitForRequest(/\/api\/pdf/), page.click('#opt-download')]);
    const asked = new URL(request.url());
    if (asked.searchParams.get('letter') !== '1' || !asked.searchParams.get('para')?.startsWith('Iberdrola')) fail(`personalised link: the PDF request was ${asked.search}`);
    await fresh.close();

    const plain = await browser.newContext();
    const plainPage = await plain.newPage();
    await plainPage.goto(`${origin}/?lang=es`, { waitUntil: 'networkidle' });
    if (await plainPage.evaluate(() => [...document.querySelectorAll('.cl-company')].some(p => !p.hidden))) fail('personalised link: the company sentence shows without ?para=');
    await plain.close();
  }

  // ── Phone top bar: language · PDF (one tap) · menu ──
  {
    const fresh = await browser.newContext({ acceptDownloads: true, viewport: { width: 390, height: 844 } });
    const page = await fresh.newPage();
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { value: async data => { window.__shared = data; } });
    });
    await page.goto(`${origin}/?lang=es`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.documentElement.classList.contains('cv-loading'));
    const visible = (selector) => page.evaluate((s) => getComputedStyle(document.querySelector(s)).display !== 'none', selector);
    for (const selector of ['#lang-trigger', '#print-btn', '#theme-btn', '#more-btn']) if (!(await visible(selector))) fail(`phone bar: ${selector} is not shown`);
    for (const selector of ['#print-opts-btn', '#letter-btn', '#photo-btn', '#share-btn']) if (await visible(selector)) fail(`phone bar: ${selector} crowds the bar`);
    if (await page.locator('#more-menu .mm-item').count() !== 4) fail('phone menu: must contain photo, PDF options, cover letter and share');
    const openMenu = async () => { await page.click('#more-btn'); await page.waitForTimeout(300); };
    const choose = (text) => page.locator('#more-menu .mm-item', { hasText: text }).click();
    await openMenu();
    await choose(T.es.btn_share);
    if (await page.evaluate(() => window.__shared?.url) !== page.url()) fail('phone share: the menu item did not share the current URL');
    await openMenu();
    if ((await page.getAttribute('#more-btn', 'aria-expanded')) !== 'true') fail('phone bar: the menu does not report itself open');
    await choose(T.es.letter_title);
    if (!(await page.evaluate(() => document.getElementById('letter-dialog').open))) fail('phone menu: the letter item did not open the letter');
    await page.keyboard.press('Escape');
    await openMenu();
    // "Photo" switches the opt-in portrait (off by default); the portrait opens the photo dialog
    const portrait = () => page.evaluate(() => { const el = document.getElementById('portrait-btn'); const r = el.getBoundingClientRect(); return { on: document.documentElement.classList.contains('show-portrait'), w: Math.round(r.width), shown: getComputedStyle(el).display !== 'none', pressed: document.getElementById('mm-photo').getAttribute('aria-pressed') }; });
    if ((await portrait()).shown) fail('portrait: shown by default, it must be opt-in');
    await choose(T.es.btn_photo);
    const shown = await portrait();
    if (!shown.on || !shown.shown || shown.w < 88 || shown.pressed !== 'true') fail(`portrait (phone): after switching on it is ${JSON.stringify(shown)}`);
    await page.click('#portrait-btn');
    if (!(await page.evaluate(() => document.getElementById('photo-dialog').open))) fail('portrait (phone): a click did not open the photo dialog');
    await page.keyboard.press('Escape');
    await openMenu();
    await choose(T.es.btn_photo);
    if ((await portrait()).shown) fail('portrait (phone): switching off did not hide it');
    await openMenu();
    await choose(T.es.opt_title);
    if (!(await page.evaluate(() => document.getElementById('print-dialog').open))) fail('phone menu: the options item did not open the PDF options');
    await page.keyboard.press('Escape');
    const theme = () => page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    const before = await theme();
    await page.click('#theme-btn');
    await page.waitForTimeout(900);   // the theme change plays a short transition
    if ((await theme()) === before) fail('phone bar: the theme button did not switch the theme');
    await openMenu();
    await page.mouse.click(20, 400);
    if ((await page.getAttribute('#more-btn', 'aria-expanded')) !== 'false') fail('phone menu: a tap outside did not close it');

    // The PDF button downloads at once cleanly without interruptions
    const [plain] = await Promise.all([page.waitForEvent('download'), page.click('#print-btn')]);
    if (plain.suggestedFilename() !== 'Eneko_Ruiz_CV_ES.pdf') fail(`phone PDF button: downloaded "${plain.suggestedFilename()}" instead of Eneko_Ruiz_CV_ES.pdf`);
    if (await page.locator('.pdf-snack').count() > 0) fail('phone PDF button: snackbar should not appear');
    if ((await page.evaluate(() => localStorage.getItem('cv-print-options'))) !== null) fail('phone menu: download changed the saved options');
    await fresh.close();

    const wide = await browser.newContext({ viewport: { width: 1366, height: 800 } });
    const desktop = await wide.newPage();
    await desktop.goto(`${origin}/?lang=es`, { waitUntil: 'networkidle' });
    if (await desktop.evaluate(() => document.getElementById('more-btn').getBoundingClientRect().width > 0)) fail('wide bar: the phone menu button is shown');
    const splitOk = await desktop.evaluate(() => {
      const p = document.getElementById('photo-btn').getBoundingClientRect();
      const l = document.getElementById('letter-btn').getBoundingClientRect();
      const d = document.getElementById('print-btn').getBoundingClientRect();
      return !document.querySelector('#photo-btn span') && !document.querySelector('#letter-btn span') &&
        p.left < l.left && Math.abs(l.left - (p.right - 1)) <= 1.5 && Math.abs(p.height - d.height) <= 1.5;
    });
    if (!splitOk) fail('wide bar: photo and letter buttons must form a single icon-only split pill aligned with the PDF pill');
    await desktop.click('#photo-btn');
    const big = await desktop.evaluate(() => document.getElementById('portrait-btn').getBoundingClientRect().width);
    if (big < 150) fail(`portrait (wide): only ${Math.round(big)}px wide`);
    await desktop.reload({ waitUntil: 'networkidle' });
    if (!(await desktop.evaluate(() => document.documentElement.classList.contains('show-portrait')))) fail('portrait: the choice was not remembered');
    await wide.close();
  }
  console.log('cover letter and PDF options checked');
} finally {
  await browser.close();
  server.close();
}

if (failures.length) {
  console.error(`\n${failures.length} web check(s) failed`);
  process.exit(1);
}
console.log('\nAll web checks OK.');
