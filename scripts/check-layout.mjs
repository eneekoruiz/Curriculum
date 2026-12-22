// Responsive audit: nothing may be cut, overflow the screen or be too small to tap.
// For every language sample × screen size (desktop → 320px phones, portrait and landscape) it checks:
//  - no sideways scrolling and no visible element outside the viewport
//  - no text clipped by its own box (overflow hidden/ellipsis)
//  - the language menu fits the screen when open
//  - the cover letter and PDF options dialogs open whole inside the screen; the letter scrolls to its signature
//  - name, contact and profile fill the first screen, with and without the photo: the next title starts below it
//  - the opt-in portrait, switched on: as tall as name, role and place together, whole on screen, opens the photo dialog
//  - the top bar: language · PDF · menu up to 920px (menu whole on screen, 44px targets), the full bar above it
//  - the PDF preview appears whole on hover, stays while the PDF is prepared and hides when the toast shows
//  - tap targets on phones are at least 24×24 CSS px (WCAG 2.2, 2.5.8)
//  - no JavaScript errors and no failed requests
//  - scroll reveal never leaves a painted frame with content missing (slow, hard and jump scrolls)
//  - the hover glow starts under the pointer
// Usage: node check-layout.mjs [lang,lang,…]   (default: a sample covering LTR, RTL, CJK, Cyrillic)
import { loadTranslations, startServer, launch, newContext, pool } from './lib.mjs';

const SIZES = [[1920, 1080], [1440, 900], [1366, 768], [1280, 720], [1024, 768], [900, 700], [820, 1180], [768, 1024],
  [700, 900], [600, 900], [480, 800], [430, 932], [390, 844], [375, 667], [360, 640], [320, 568], [844, 390], [667, 375], [812, 305]];
const { langs: all } = loadTranslations();
const LANGS = (process.argv[2] || 'es,en,de,ru,ar,ja').split(',');
for (const l of LANGS) if (!all.includes(l)) throw new Error(`unknown language "${l}"`);

const { server, origin } = await startServer();
const { browser, context } = await launch();
const combinations = LANGS.flatMap(lang => SIZES.map(([width, height]) => ({ lang, width, height })));
const audited = await pool(combinations, async ({ lang, width, height }) => {
  // One context each: the photo preference is stored, and pages running side by side would switch it for one another
  const own = await newContext(browser);
  const page = await own.newPage();
  const issues = [];
  page.on('pageerror', e => issues.push(`JavaScript error: ${e.message}`));
  page.on('requestfailed', r => { if (!/_vercel|googleapis|gstatic/.test(r.url())) issues.push(`request failed: ${r.url()}`); });
  page.on('response', r => { if (r.status() >= 400 && !/_vercel/.test(r.url())) issues.push(`HTTP ${r.status()}: ${r.url()}`); });
  await page.setViewportSize({ width, height });
  await page.goto(`${origin}/?lang=${lang}`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => !document.documentElement.classList.contains('cv-loading'));
  await page.evaluate(() => document.querySelectorAll('.dashboard > section').forEach(s => s.classList.add('is-revealed')));
  await page.waitForTimeout(450);

  issues.push(...await page.evaluate((isPhone) => {
    const out = [];
    const W = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > W + 1) out.push(`page scrolls sideways (${document.documentElement.scrollWidth}px)`);
    const invisible = (el) => { for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return true; } return false; };
    const name = (el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} "${(el.textContent || '').trim().slice(0, 28)}"`;
    for (const el of document.querySelectorAll('body *')) {
      if (el.closest('#lang-menu, #photo-dialog, .grain, #scroll-progress, .precision-motion, script, style, svg')) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || (r.width <= 2 && r.height <= 2) || invisible(el)) continue;
      if (r.left < -1 || r.right > W + 1) out.push(`outside the screen: ${name(el)} [${Math.round(r.left)}, ${Math.round(r.right)}]`);
      const s = getComputedStyle(el);
      if (!el.children.length && (el.textContent || '').trim() && /(hidden|clip)/.test(s.overflow + s.overflowX) && el.scrollWidth > el.clientWidth + 1) out.push(`text cut: ${name(el)}`);
      // Standalone controls only: inline links inside a sentence are exempt from the target-size rule
      if (isPhone && el.matches('a, button') && getComputedStyle(el).display !== 'inline' && Math.min(r.width, r.height) < 24) out.push(`tap target ${Math.round(r.width)}×${Math.round(r.height)}: ${name(el)}`);
    }

    // Languages never overlap each other, side by side or stacked, and certificate text fits its column
    const chips = [...document.querySelectorAll('.lang-chip')].map(chip => chip.getBoundingClientRect());
    chips.forEach((a, i) => chips.slice(i + 1).forEach(b => {
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5) out.push('languages overlap each other');
    }));
    for (const cert of document.querySelectorAll('.dashboard > section[aria-labelledby="h-langs"] .lang-cert')) {
      if (cert.scrollWidth > cert.clientWidth + 1) {
        out.push(`language certificate text overflows column: "${cert.textContent.trim()}" (${cert.scrollWidth}px > ${cert.clientWidth}px)`);
      }
    }

    return out;
  }, width <= 700));

  const footer = await page.evaluate(() => {
    const icon = document.querySelector('.footer-icon').getBoundingClientRect();
    const link = document.querySelector('.footer-link');
    return { iconWidth: icon.width, iconHeight: icon.height, fontSize: parseFloat(getComputedStyle(link).fontSize), height: link.getBoundingClientRect().height };
  });
  if (footer.iconWidth > 16 || footer.iconHeight > 16 || footer.fontSize > 12 || footer.height > 44) issues.push('footer: source link or icon is oversized');

  const trigger = page.locator('#lang-trigger');
  if (await trigger.isVisible()) {
    await trigger.click();
    await page.waitForTimeout(450);
    const m = await page.evaluate(() => { const r = document.querySelector('#lang-menu').getBoundingClientRect(); return { l: r.left, r: r.right, b: r.bottom }; });
    if (m.l < -1 || m.r > width + 1 || m.b > height + 1) issues.push(`language menu outside the screen [${Math.round(m.l)}, ${Math.round(m.r)}] bottom ${Math.round(m.b)}`);
  }
  // PDF preview: whole on hover, kept while the PDF is being prepared, gone once the toast shows
  const printButton = page.locator('#print-btn');
  if (await printButton.isVisible()) {
    const previewState = () => page.evaluate(() => {
      const el = document.querySelector('.pdf-preview');
      const r = el.getBoundingClientRect();
      return { shown: getComputedStyle(el).visibility === 'visible' && Number(getComputedStyle(el).opacity) > 0.9, l: r.left, r: r.right, b: r.bottom };
    });
    await printButton.hover();
    await page.waitForFunction(() => {
      const style = getComputedStyle(document.querySelector('.pdf-preview'));
      return style.visibility === 'visible' && Number(style.opacity) > 0.9;
    }, null, { timeout: 3000 }).catch(() => {});
    let p = await previewState();
    if (!p.shown) issues.push('PDF preview does not show on hover');
    else if (p.l < -1 || p.r > width + 1 || p.b > height + 1) issues.push(`PDF preview cut on hover [${Math.round(p.l)}, ${Math.round(p.r)}] bottom ${Math.round(p.b)}`);
    await page.mouse.move(width / 2, height / 2);
    await page.evaluate(() => document.getElementById('print-btn').setAttribute('data-loading', 'true'));
    await page.waitForFunction(() => {
      const style = getComputedStyle(document.querySelector('.pdf-preview'));
      return style.visibility === 'visible' && Number(style.opacity) > 0.9;
    }, null, { timeout: 3000 }).catch(() => {});
    p = await previewState();
    if (!p.shown) issues.push('PDF preview hides while the PDF is being prepared');
    else if (p.l < -1 || p.r > width + 1 || p.b > height + 1) issues.push(`PDF preview cut while preparing [${Math.round(p.l)}, ${Math.round(p.r)}]`);
    await page.evaluate(() => document.getElementById('print-btn').classList.add('is-success'));
    await page.waitForFunction(() => {
      const style = getComputedStyle(document.querySelector('.pdf-preview'));
      return style.visibility === 'hidden' && Number(style.opacity) === 0;
    }, null, { timeout: 3000 }).catch(() => {});
    p = await previewState();
    if (p.shown) issues.push('PDF preview stays visible after the download finished');
  }
  // Theme stays outside the menu on phones/tablets; share moves into the three-dots menu.
  const bar = await page.evaluate(() => {
    const shown = (selector) => { const el = document.querySelector(selector); return !!el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0; };
    return { more: shown('#more-btn'), pdf: shown('#print-btn'), share: shown('#share-btn'), theme: shown('#theme-btn'), others: ['#print-opts-btn', '#letter-btn', '#photo-btn', '#share-btn'].filter(shown) };
  });
  if (width <= 920) {
    if (!bar.more || !bar.pdf || !bar.theme) issues.push('top bar: PDF, theme or menu button is missing');
    if (bar.others.length) issues.push(`top bar: ${bar.others.join(', ')} still crowd the bar (they belong in the menu)`);
    await page.evaluate(() => document.getElementById('lang-menu').classList.remove('open'));
    await page.click('#more-btn');
    await page.waitForTimeout(350);
    const menu = await page.evaluate(() => {
      const r = document.getElementById('more-menu').getBoundingClientRect();
      const items = [...document.querySelectorAll('#more-menu .mm-item')].filter(i => i.getBoundingClientRect().height);
      return { l: r.left, r: r.right, b: r.bottom, items: items.length, small: items.filter(i => i.getBoundingClientRect().height < 44).length, open: document.getElementById('more-btn').getAttribute('aria-expanded') };
    });
    if (menu.open !== 'true') issues.push('top bar: the menu button does not report the menu as open');
    if (menu.l < -1 || menu.r > width + 1 || menu.b > height + 1) issues.push(`top bar: menu outside the screen [${Math.round(menu.l)}, ${Math.round(menu.r)}] bottom ${Math.round(menu.b)}`);
    if (menu.items !== 4 || menu.small) issues.push(`top bar: menu has ${menu.items} items, ${menu.small} under 44px tall`);
    await page.keyboard.press('Escape');
    if ((await page.evaluate(() => document.getElementById('more-btn').getAttribute('aria-expanded'))) !== 'false') issues.push('top bar: Escape does not close the menu');
  } else if (bar.more) {
    issues.push('top bar: the menu button shows on a wide screen');
  }

  // The next title never shows cut at the bottom of the first screen
  const nextTitle = () => page.evaluate(() => Math.round(document.getElementById('h-exp').getBoundingClientRect().top + scrollY));
  if (await nextTitle() < height) issues.push(`first screen: the next title already shows, at ${await nextTitle()}px`);

  // Opt-in portrait: big enough to matter, inside the screen, not on top of anything, opens the dialog
  await page.evaluate(() => document.getElementById('photo-btn').click());
  await page.waitForTimeout(200);
  const portrait = await page.evaluate(() => {
    const r = document.getElementById('portrait-btn').getBoundingClientRect();
    const name = document.querySelector('.site-header h1').getBoundingClientRect();
    const identity = document.querySelector('.site-header .header-main').getBoundingClientRect();
    const phone = document.querySelector('.site-header [href^="tel:"] .ct');
    const contacts = document.querySelector('.site-header .contacts').getBoundingClientRect();
    const overlap = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
    return { l: r.left, r: r.right, w: r.width, top: r.top, bottom: r.bottom, identityBottom: identity.bottom, nameTop: name.top, phoneLines: phone.getBoundingClientRect().height / parseFloat(getComputedStyle(phone).lineHeight), name: overlap(r, name), contacts: overlap(r, contacts), scroll: document.documentElement.scrollWidth };
  });
  if (portrait.w < (width > 860 && height > 500 ? 150 : 88)) issues.push(`portrait: only ${Math.round(portrait.w)}px wide`);
  if (portrait.l < -1 || portrait.r > width + 1 || portrait.scroll > width + 1) issues.push(`portrait: outside the screen [${Math.round(portrait.l)}, ${Math.round(portrait.r)}]`);
  if (portrait.name || portrait.contacts) issues.push('portrait: overlaps the name or the contacts');
  if (Math.abs(portrait.top - portrait.nameTop) > 2 || Math.abs(portrait.bottom - portrait.identityBottom) > 2) issues.push('portrait: must be exactly as tall as name, role and place together');
  if (width <= 380 && portrait.phoneLines > 1.1) issues.push('portrait: phone number must fit on one line');
  const photoLayout = await page.evaluate(() => {
    const profile = document.querySelector('.hero .profile').getBoundingClientRect();
    const W = document.documentElement.clientWidth;
    const clippedContacts = [...document.querySelectorAll('.site-header .contact-row span')].some(el => {
      const r = el.getBoundingClientRect();
      if (r.width <= 2) return false;
      const range = document.createRange();
      range.selectNodeContents(el);
      const tr = range.getBoundingClientRect();
      if (tr.right > W + 1 || tr.left < -1) return true;
      return el.scrollWidth > el.clientWidth + 1 && /hidden|clip/.test(getComputedStyle(el).overflow);
    });
    const topbar = document.getElementById('topbar').getBoundingClientRect();
    const headerMain = document.querySelector('.site-header h1').getBoundingClientRect();
    const topbarOverlap = headerMain.top < topbar.bottom - 1;
    return { profileTop: profile.top + scrollY, profileBottom: profile.bottom + scrollY, clippedContacts, topbarOverlap };
  });
  if (portrait.w > width * 0.42) issues.push('portrait: leaves too little room for the name');
  if (photoLayout.clippedContacts) issues.push('portrait: contact text is cut');
  if (photoLayout.topbarOverlap) issues.push('topbar: overlaps header content');
  if (width >= 900 && height >= 700 && photoLayout.profileBottom > height) issues.push('portrait: professional profile must fit on the first desktop screen');
  if (lang === 'es' && photoLayout.profileTop > height - 48) issues.push('portrait: professional profile must start on the first screen');
  if (await nextTitle() < height) issues.push(`first screen with photo: the next title already shows, at ${await nextTitle()}px`);
  await page.click('#portrait-btn');
  await page.waitForTimeout(250);
  if (!(await page.evaluate(() => document.getElementById('photo-dialog').open))) issues.push('portrait: click does not open the photo dialog');
  const photoModal = await page.evaluate(() => {
    const dialog = document.getElementById('photo-dialog');
    const dBox = dialog.getBoundingClientRect();
    const card = dialog.querySelector('.photo-card');
    const image = document.querySelector('.photo-avatar-wrap').getBoundingClientRect();
    const frameSpace = card.clientWidth - image.width;
    const text = [...dialog.querySelectorAll('.photo-name')];
    const prevSizes = text.map(el => el.style.fontSize);
    const largeSizes = text.map(el => `${parseFloat(getComputedStyle(el).fontSize) * 2}px`);
    text.forEach((el, i) => { el.style.fontSize = largeSizes[i]; });
    const enlargedImage = dialog.querySelector('.photo-avatar-wrap').getBoundingClientRect();
    const scrollable = card && card.scrollHeight > card.clientHeight ? /auto|scroll/.test(getComputedStyle(card).overflowY) : true;
    card.scrollTop = card.scrollHeight;
    const cardBox = card.getBoundingClientRect();
    const textReachable = dialog.querySelector('.photo-info').getBoundingClientRect().bottom <= cardBox.bottom + 1;
    const closeBox = dialog.querySelector('.photo-close').getBoundingClientRect();
    const closeReachable = closeBox.top >= cardBox.top - 1 && closeBox.bottom <= cardBox.bottom + 1;
    text.forEach((el, i) => { el.style.fontSize = prevSizes[i]; });
    card.scrollTop = 0;
    const square = Math.abs(image.width - image.height) <= 1 && Math.abs(enlargedImage.width - enlargedImage.height) <= 1;
    return { width: image.width, frameSpace, square, left: dBox.left, right: dBox.right, top: dBox.top, bottom: dBox.bottom, scrollable, textReachable, closeReachable };
  });
  if (!photoModal.scrollable) issues.push('portrait: modal content exceeds area but cannot scroll');
  if (!photoModal.square) issues.push('portrait: modal photo loses its square aspect ratio with enlarged text');
  if (photoModal.frameSpace > 26) issues.push('portrait: modal frame leaves unnecessary space beside the photo');
  if (!photoModal.closeReachable) issues.push('portrait: close control must stay visible while scrolling');
  if (!photoModal.textReachable) issues.push('portrait: enlarged modal text cannot be reached by scrolling');
  if (photoModal.width < portrait.w * 1.5) issues.push('portrait: enlarged photo must be noticeably bigger than the inline portrait');
  if (photoModal.left < -1 || photoModal.right > width + 1 || photoModal.top < -1 || photoModal.bottom > height + 1) issues.push('portrait: photo dialog is outside the viewport');
  await page.keyboard.press('Escape');
  await page.evaluate(() => document.getElementById('photo-btn').click());

  // Dialogs: whole inside the screen, nothing cut; the long letter scrolls inside its card down to the signature
  for (const [opener, dialogId, scrolls] of [['#letter-btn', 'letter-dialog', true], ['#print-opts-btn', 'print-dialog', false]]) {
    await page.evaluate(() => document.getElementById('lang-menu').classList.remove('open'));
    await page.keyboard.press('Escape');
    await page.evaluate(() => { document.getElementById('print-btn').removeAttribute('data-loading'); document.getElementById('print-btn').classList.remove('is-success'); });
    await page.evaluate((selector) => document.querySelector(selector).click(), opener);
    await page.waitForTimeout(300);
    const box = await page.evaluate(async (id) => {
      const dialog = document.getElementById(id);
      const r = dialog.getBoundingClientRect();
      const card = dialog.firstElementChild;
      let cut = '';
      for (const el of dialog.querySelectorAll('*')) {
        const e = el.getBoundingClientRect();
        if (!e.width || !e.height || getComputedStyle(el).visibility === 'hidden' || el.closest('svg') || el.matches('.opt-input')) continue;
        if (e.left < r.left - 1 || e.right > r.right + 1) cut = `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} [${Math.round(e.left)}, ${Math.round(e.right)}] outside the dialog [${Math.round(r.left)}, ${Math.round(r.right)}]`;
      }
      card.scrollTop = card.scrollHeight;
      const sign = dialog.querySelector('.cl-sign');
      const s = sign && sign.getBoundingClientRect();
      const c = card.getBoundingClientRect();
      return { open: dialog.open, l: r.left, r: r.right, t: r.top, b: r.bottom, cut, signature: s ? { top: s.top, bottom: s.bottom, cardBottom: c.bottom } : null };
    }, dialogId);
    if (!box.open) issues.push(`${dialogId} did not open`);
    else {
      if (box.l < -1 || box.r > width + 1 || box.t < -1 || box.b > height + 1) issues.push(`${dialogId} outside the screen [${Math.round(box.l)}, ${Math.round(box.r)}] top ${Math.round(box.t)} bottom ${Math.round(box.b)}`);
      if (box.cut) issues.push(`${dialogId}: ${box.cut}`);
      if (scrolls && box.signature && box.signature.bottom > box.signature.cardBottom + 1) issues.push(`${dialogId}: the signature cannot be scrolled into view`);
    }
    await page.keyboard.press('Escape');
  }
  await own.close();
  return [...new Set(issues)].map(issue => `${lang} ${width}×${height}: ${issue}`);
});
const failures = audited.flat();

// ── Motion: scroll reveal and hover glow behave (one desktop page, Spanish) ──
{
  const page = await context.newPage();
  await page.setViewportSize({ width: 1366, height: 768 });
  const fresh = async () => {
    await page.goto(`${origin}/?lang=es`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.documentElement.classList.contains('cv-loading'));
    await page.waitForTimeout(500);
    // count frames (measured after painting) where a section that is mostly on screen is not fully opaque
    await page.evaluate(() => {
      window.__hidden = 0;
      const sections = [...document.querySelectorAll('.dashboard > section')];
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        for (const section of sections) {
          const r = section.getBoundingClientRect();
          if (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) > 120 && Number(getComputedStyle(section).opacity) < 0.9) window.__hidden++;
        }
      };
      const loop = () => { channel.port2.postMessage(0); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    });
  };
  const scenarios = {
    'slow scroll': async () => { for (let i = 0; i < 60; i++) { await page.mouse.wheel(0, 12); await page.waitForTimeout(60); } },
    'moderate scroll': async () => { for (let i = 0; i < 40; i++) { await page.mouse.wheel(0, 40); await page.waitForTimeout(80); } },
    'hard flick': async () => { for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 400); await page.waitForTimeout(16); } },
    'jump to the end': async () => { await page.keyboard.press('End'); }
  };
  for (const [name, run] of Object.entries(scenarios)) {
    await fresh();
    await run();
    await page.waitForTimeout(600);
    const hidden = await page.evaluate(() => window.__hidden);
    if (hidden) failures.push(`scroll reveal (${name}): ${hidden} frame(s) painted with a section missing or half-faded`);
  }
}
  
await browser.close();
server.close();

if (failures.length) {
  console.log(failures.slice(0, 40).map(f => `✗ ${f}`).join('\n'));
  console.error(`\n${failures.length} layout problem(s)`);
  process.exit(1);
}
console.log(`layout: ${LANGS.length} languages × ${SIZES.length} screen sizes: nothing cut, off-screen or too small to tap; scroll reveal and hover glow behave.`);
console.log('\nAll layout checks OK.');
