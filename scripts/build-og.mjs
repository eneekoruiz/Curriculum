// Renders the social preview card (og.png, 1200×630) shown when the CV link is shared
// on LinkedIn, WhatsApp, Slack or email.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT, launch } from './lib.mjs';

const photo = `data:image/jpeg;base64,${(await readFile(join(ROOT, 'foto-small.jpg'))).toString('base64')}`;

// Same look as the printed CV: white page, gold role line, dark rule, plain columns.
const CARD = `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Manrope:wght@400..700&display=block" rel="stylesheet">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 1200px; height: 630px; overflow: hidden; }
  body {
    padding: 72px 84px 56px;
    background: #ffffff;
    color: #1e293b;
    font-family: 'Manrope', Arial, sans-serif;
    display: flex;
    flex-direction: column;
  }
  .head { display: flex; align-items: center; gap: 40px; }
  .photo {
    width: 176px; height: 176px; border-radius: 50%; object-fit: cover;
    border: 2px solid #d8c3a3; flex: none;
  }
  h1 {
    font-family: 'Bricolage Grotesque', sans-serif;
    font-size: 76px; line-height: 1; letter-spacing: -0.02em;
    font-weight: 500; color: #0f172a;
  }
  h1 b { font-weight: 800; }
  .role {
    margin-top: 14px;
    font-family: 'Bricolage Grotesque', sans-serif;
    font-size: 30px; font-weight: 600; color: #8a6532;
  }
  .loc { margin-top: 8px; font-size: 20px; color: #475569; }
  hr { margin: 44px 0 30px; border: 0; border-top: 3px solid #0f172a; }
  .cols { display: grid; grid-template-columns: repeat(3, 1fr); }
  .col { padding: 0 26px; border-left: 1px solid #cbd5e1; }
  .col:first-child { padding-left: 0; border-left: 0; }
  .label { font-size: 17px; font-weight: 700; color: #475569; }
  .main {
    margin-top: 8px;
    font-family: 'Bricolage Grotesque', sans-serif;
    font-size: 25px; font-weight: 700; line-height: 1.2; white-space: nowrap; color: #0f172a;
  }
  .sub { margin-top: 6px; font-size: 18px; color: #475569; }
  .url { margin-top: auto; font-size: 17px; color: #8a6532; font-weight: 600; }
</style></head>
<body>
  <div class="head">
    <img class="photo" src="${photo}" alt="">
    <div>
      <h1><b>Eneko</b> Ruiz Mollón</h1>
      <p class="role">Desarrollador Full Stack · React · TypeScript · Node.js</p>
      <p class="loc">Rentería (Gipuzkoa) · Presencial, híbrido, remoto o con traslado</p>
    </div>
  </div>
  <hr>
  <div class="cols">
    <div class="col">
      <p class="label">Experiencia</p>
      <p class="main">Prácticas Full Stack</p>
      <p class="sub">y 5 proyectos para clientes en 2026</p>
    </div>
    <div class="col">
      <p class="label">Formación</p>
      <p class="main">Ingeniería Informática</p>
      <p class="sub">UPV/EHU · fin previsto en 2027</p>
    </div>
    <div class="col">
      <p class="label">Idiomas</p>
      <p class="main">Inglés C1 · Euskera C1</p>
      <p class="sub">Cambridge · HABE</p>
    </div>
  </div>
  <p class="url">eneko-ruiz-curriculum.vercel.app</p>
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
