// Shared helpers for the CV build/check scripts.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { chromium } from 'playwright';

export const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/** Printable A4 area at 96 dpi: 210mm − 2×13mm wide (see @page in print.css). */
export const PRINT_VIEWPORT = { width: 695, height: 1051 };

/** Loads T (copy) and M (language metadata) from translations.js. */
export function loadTranslations() {
  const context = {};
  vm.createContext(context);
  vm.runInContext(`${readFileSync(join(ROOT, 'translations.js'), 'utf8')}\nthis.T = T; this.M = M;`, context);
  return { T: context.T, M: context.M, langs: Object.keys(context.M) };
}

/** The four PDFs every language ships: with/without the photo, with/without the cover letter before the CV. */
export const VARIANTS = [
  { photo: true, letter: false },
  { photo: false, letter: false },
  { photo: true, letter: true },
  { photo: false, letter: true }
];

export const variantName = ({ photo, letter }) => `${letter ? '_Letter' : ''}${photo ? '' : '_NoPhoto'}`;

export const pdfPath = (lang, variant = VARIANTS[0]) =>
  join(ROOT, 'pdf', `Eneko_Ruiz_CV_${lang.toUpperCase()}${variantName(variant)}.pdf`);

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.pdf': 'application/pdf',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.xml': 'application/xml', '.txt': 'text/plain'
};

/**
 * The security headers Vercel sends in production (vercel.json), minus the two that only make sense on
 * https (HSTS, upgrade-insecure-requests), so a local http server can serve the page the way visitors get it.
 */
export function productionHeaders() {
  const config = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));
  const headers = Object.fromEntries(config.headers.find(h => h.source === '/(.*)').headers.map(h => [h.key, h.value]));
  delete headers['Strict-Transport-Security'];
  headers['Content-Security-Policy'] = headers['Content-Security-Policy'].replace(/;?\s*upgrade-insecure-requests;?/, ';');
  return headers;
}

/** Minimal static server for the repo root (no caching, no directory listing). Optional extra response headers. */
export async function startServer({ headers = {} } = {}) {
  const server = createServer(async (req, res) => {
    try {
      let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (path.endsWith('/')) path += 'index.html';
      const file = normalize(join(ROOT, path));
      if (!file.startsWith(ROOT)) throw new Error('outside root');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store', ...headers });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { server, origin: `http://127.0.0.1:${server.address().port}` };
}

/** A browser context of its own: preferences (theme, photo, letter) are not shared with any other one. */
export const newContext = (browser, contextOptions = {}) => browser.newContext(contextOptions);

/** Chromium + a first context. */
export async function launch(contextOptions = {}) {
  // CV_CHROMIUM_PATH: use a preinstalled Chromium instead of Playwright's bundled one
  const browser = await chromium.launch(process.env.CV_CHROMIUM_PATH ? { executablePath: process.env.CV_CHROMIUM_PATH } : {});
  return { browser, context: await newContext(browser, contextOptions) };
}

/**
 * Runs `work` over `items`, a few at a time, and resolves to the results in the order of `items`.
 * CV_JOBS sets how many (default: one per CPU core, up to 4).
 */
export async function pool(items, work, jobs = Number(process.env.CV_JOBS) || Math.min(4, availableParallelism())) {
  const results = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(jobs, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await work(items[index], index);
    }
  }));
  return results;
}

/** Plain text of every page of a PDF, in content-stream order (what ATS parsers read). */
export async function pdfText(buffer) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = pdfjs.getDocument({ data: new Uint8Array(buffer), useSystemFonts: false, verbosity: 0 });
  try {
    const doc = await task.promise;
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const content = await (await doc.getPage(i)).getTextContent();
      pages.push(content.items.map(item => item.str + (item.hasEOL ? '\n' : '')).join(''));
    }
    return { pages: doc.numPages, text: pages.join('\n') };
  } finally {
    await task.destroy();
  }
}

