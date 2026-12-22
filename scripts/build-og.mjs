// Renders the social preview card (og.png, 1200×630) shown when the CV link is shared
// on LinkedIn, WhatsApp, Slack or email. Words only: no photo.
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT, launch } from './lib.mjs';

// Same look as the CV: white page, the name as wide as the page, gold role line, thin rules.
const CARD = `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Manrope:wght@400..700&display=block" rel="stylesheet">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 1200px; height: 630px; overflow: hidden; }
  body {
    padding: 70px 84px 60px;
    background: #ffffff;
    color: #1e293b;
    font-family: 'Manrope', Arial, sans-serif;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  h1, .role, .main { font-family: 'Bricolage Grotesque', sans-serif; }
  h1 {
    margin-left: -7px;
    font-size: 123px; line-height: 1; letter-spacing: -0.02em; white-space: nowrap;
    font-weight: 500; color: #020617;
  }
  h1 b { font-weight: 800; }
  .role { margin-top: 26px; font-size: 50px; font-weight: 600; letter-spacing: -0.01em; white-space: nowrap; color: #8a6532; }
  .cols { display: grid; grid-template-columns: 1fr 1.12fr .96fr; border-top: 2px solid #cbd5e1; padding-top: 34px; }
  .col { padding: 0 30px; border-left: 2px solid #cbd5e1; }
  .col:first-child { padding-left: 0; border-left: 0; }
  .col:last-child { padding-right: 0; }
  .main { font-size: 29px; font-weight: 700; line-height: 1.2; white-space: nowrap; color: #020617; }
  .sub { margin-top: 10px; font-size: 23px; line-height: 1.35; color: #475569; }
</style></head>
<body>
  <div>
    <h1><b>Eneko</b> Ruiz Mollón</h1>
    <p class="role">Desarrollador Full Stack y DevSecOps</p>
  </div>
  <div class="cols">
    <div class="col">
      <p class="main">Experiencia real</p>
      <p class="sub">Prácticas en una startup y&nbsp;5&nbsp;proyectos para clientes</p>
    </div>
    <div class="col">
      <p class="main">Ingeniería Informática</p>
      <p class="sub">En la UPV/EHU, termino en&nbsp;marzo de 2027</p>
    </div>
    <div class="col">
      <p class="main">Idiomas</p>
      <p class="sub">Inglés C1 y euskera C1, español nativo</p>
    </div>
  </div>
</body></html>`;

const { browser, context } = await launch({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
try {
  const page = await context.newPage();
  await page.setContent(CARD, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await writeFile(join(ROOT, 'og.png'), await page.screenshot({ type: 'png' }));
  console.log('og.png written (1200×630)');
} finally {
  await browser.close();
}
