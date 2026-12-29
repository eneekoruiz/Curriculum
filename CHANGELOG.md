# Changelog

All notable changes to this project will be documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.9.1] - 2026-12-29

### Fixed
- **Every date in the order of its language.** Experience and training were always month/year, while the degree is year/month in Basque, Chinese, Japanese and Korean. They now follow the degree's, and the PDF check fails if both orders are in one PDF.
- "600 000" could end up on two lines in the languages that separate thousands with a space. Checked too.
- The caption of the QR code broke words in half in Japanese and Korean.
- In the Arabic cover letter the contact line was on the left, away from the rest of the header.
- The Permissions-Policy header named `interest-cohort`, which no browser has any more, and the console complained on every visit.

### Changed
- Chinese, Japanese, Korean and Arabic PDFs use a typeface of their own language (Yu Gothic, Malgun Gothic…): Japanese and Korean had been built with a Chinese one.

## [2.9.0] - 2026-12-28

### Added
- **Personalised link for each application:** `…/?para=Iberdrola` adds one sentence naming the company to the cover letter ("Me encantaría aportar todo esto en Iberdrola."), on the web and in the PDF with the letter, in all 23 languages. The link is made by hand when applying; nothing is detected. The name is reduced to plain text (letters, digits and a few name characters, 40 at most). That PDF cannot be pre-rendered, so it comes from `/api/pdf`, which now accepts `para`.
- **Vercel Web Analytics** (page views, no cookies), loaded on the production domain only. It counts once it is switched on in the Vercel dashboard (Project → Analytics).

### Changed
- **Fonts are self-hosted** (`fonts/`): Bricolage Grotesque and Manrope as variable woff2 files per script subset, the two Latin ones preloaded. No request to Google any more, so no visitor IP leaves the site (German courts have ruled embedded Google Fonts a GDPR breach); one less third-party connection, and the Content-Security-Policy no longer allows Google's domains.

### Removed
- `foto.jpg` from the Service Worker pre-cache (the page does not use it; every visitor downloaded 96 KB for nothing).
- The Google Fonts workaround in the build and check scripts.

## [2.8.0] - 2026-12-27

### Changed
- **Same paper, ink and sand as the portfolio**, on screen, in the dark theme and in the PDF. The dark theme no longer turns blue, and the page is one flat colour from edge to edge (the central column used to show against the sides).
- **Shorter entrance.** The two-second overlay is gone: the name is written in sand and settles into ink while the rest comes in, about a second in all. Without it for visitors who prefer reduced motion.
- **Contras 2**: the project links to the new version and says what changed.
- The nutritionist's and the designer's projects are named after what they are.
- Demo buttons are quieter than the titles, technologies are easier to read and the bullets are the same everywhere, also on paper.
- Menus without lines between their rows; round theme button; footer in normal case.
- The tab icon is the same monogram as the app icon, and iPhone gets a real icon for the home screen.

### Fixed
- The bullets of the internship were cut on the left in the PDF.

## [2.7.1] - 2026-12-23

### Changed
- Client projects show the client's real name, with what they do next to it.

## [2.7.0] - 2026-12-22

### Changed
- **First screen redesigned.** Name as large as the page allows, then the role, and the place in the opposite corner (under the role on phones). The list of technologies under the name is gone: it is in the skills section. With the photo on, the portrait is as tall as name, role and place together and sits on a warm backdrop, about twice as big as before.
- **"Experiencia profesional" always starts below the first screen**, with and without the photo, on phones, tablets and desktop. The layout check fails if the title shows.
- **Role is "Full Stack & DevSecOps Developer"** in the 23 languages, page metadata, social card and vCard. The evidence is in the page: a line in Recordatorios Élite about its pipeline (tests, dependency review, CodeQL, Gitleaks) and both tools in the skills.
- **Contact details are one open piece** in the CV's own style: email and phone large, the profiles underneath. A mouse click copies the address; a tap opens the mail app or the dialler.
- Client projects are a list with their stack, one sentence, the live site and the case study in the portfolio.
- Profile, experience, projects and cover letter are shorter and plainer in the 23 languages.
- Languages and the course share the left edge and text size of the other sections; on phones each language is a row.
- Social card without a photo.

### Fixed
- Changing the theme twice in a row could crash the tab in Chrome (two view transitions at once). Visitors who prefer reduced motion no longer get the circular reveal.
- Pulling down at the very top no longer drags the page.
- With wide text spacing, the email and the project buttons went past the edge of a 320 px screen.
- In Arabic, the separators in the printed languages row and the punctuation of the course line were on the wrong side.
- S3 removed from Recordatorios Élite: the app no longer uses it.

### Tooling
- The PDF build, accessibility, layout and web checks run several pages at once, each with its own stored preferences.
- New check: the text written in index.html is the Spanish copy.

## [2.6.0] - 2026-12-19

### Changed
- **Role line is "Full Stack Developer · React, TypeScript, Node.js"** (was "Software Engineer · Full Stack and DevOps"); DevOps is now backed by a project instead of claimed in the title.
- **New experience entry: client projects (04/2026 – 08/2026)** — beauty salon bookings, nutritionist site with Stripe, content editor for an athlete, events magazine with Sanity, designer portfolio. Clients kept anonymous.
- Internship says what the company does (software for music studios) and that the tech team was the intern and his supervisor; the vague "proposed technical alternatives" bullet is gone.
- Personal projects: password manager (PBKDF2 600k, WebAuthn PRF, tests), reminders app (offline-first, incremental sync, SSE, shared lists) and Ayudándonos (private by default, irregular cycles/PCOS, PDF reports). The salon moved to client work.
- The project about this résumé is shown on the web only: in a PDF that someone else forwards it would make no sense. The ATS check fails if it leaks into a PDF.
- Section order ends with education → courses → languages; the ATS reading-order check follows it.
- Profile, thesis line and cover letter rewritten with concrete facts in all 23 languages; course shows hours and date.
- Skills: C#, .NET, SQL Server, Azure and Docker no longer bold; added C, Framer Motion, Three.js, Sanity, Stripe and an AI row (PyTorch, Hugging Face, embeddings, used in the thesis). The thesis line says it includes AI.
- Languages: English and Basque show "Verifiable, available on request". The official verification codes are not published, since they open the certificate with personal data.
- Social card text matches the new role.

### Fixed
- Timeline bullets used physical left margins, so in Arabic (RTL) the bullets fell outside the page.
- README listed 3 languages and a stale demo URL.

## [2.5.0] - 2026-11-11

### Changed
- **Section order: profile → experience → projects → skills → education → languages.** The strongest material (internship and projects) is now in the first half of the page and of the PDF; the ATS reading-order check follows the new order.
- Profile rewritten as three factual sentences (stack, internship and published apps, graduation date) in all 23 languages. Role line is "Full Stack and DevOps" (no "Cloud").
- Each project is two one-line bullets instead of a paragraph; the internship bullets start with a verb (es, en).
- Skills and project stacks are plain text (main skills in bold) instead of pills and boxed tags. Removed the skills that added least: Bash, C, Vite, HTML5/CSS3, REST APIs and Git.
- Dark theme accent is the portfolio's blue; the light theme and the PDF keep the gold.

### Removed
- High school and the list of degree subjects.

## [2.4.1] - 2026-10-19

### Changed
- On wide screens the PDF button and its options button are one capsule with two halves ("Download PDF | options"), so the options read as part of the download. They are still two buttons; on phones the options live in the menu as before.

## [2.4.0] - 2026-10-19

### Changed
- **Top bar on phones and tablets (up to 920 px): language · PDF · menu.** The seven same-looking icons are gone. The PDF button is the single highlighted action and still downloads in one tap, with the saved options. A "⋯" menu with full labels holds the rest: cover letter, PDF with letter, PDF options, photo, share and theme. Items are 48 px tall (WCAG target size) and the menu closes with Escape or a tap outside. Wide screens keep the full bar with labels.
- The PDF button uses a download icon (it used to show a printer) and the short label "PDF" on phones.
- **The photo is opt-in on the page.** Nothing is shown by default. "Photo" (bar on wide screens, menu on phones) switches a large portrait on and the choice is remembered: ~220 px above the contacts on wide screens, 132 px at the top on phones. A click on it opens the photo dialog. The PDF keeps its own photo option.

### Added
- After a PDF without the cover letter, a short offer appears ("Want it with the cover letter?") with a one-tap download of the letter variant. It does not change the saved options.
- "Download PDF with cover letter" in the menu: the same shortcut at any time.
- Checks: the phone bar and its menu (every item, Escape, tap outside, the two downloads and the offer), the menu's size and position at all 18 screen sizes, and WCAG with the menu and every dialog open.

### Fixed
- WCAG 2.5.3 (Label in Name): the language selector, email, phone, contact card and letter buttons had an `aria-label` that did not contain their visible text, so voice control ("click Español") could not reach them. The accessible name now starts with the visible text. A newer axe-core flagged it in CI; the checks now run against it.

### Removed
- The inline `style` of the PDF options button (blocked by the production Content-Security-Policy) and the "icons only" breakpoint it needed.

## [2.3.0] - 2026-10-10

### Added
- Cover letter ("Carta de presentación") in all 23 languages, with two texts adapted to where it is read: the web shows it in a dialog (`#letter-btn`) and mentions this very site as proof of the care put into the work; paper and PDF use their own wording, which points to the QR code in the header instead.
- PDF options dialog: clicking the download button now asks whether to include the photo and the cover letter (choice remembered). Four pre-rendered variants per language: `Eneko_Ruiz_CV_XX.pdf`, `_NoPhoto`, `_Letter` and `_Letter_NoPhoto` (92 files). The letter is its own A4 page before the CV; the CV page keeps its one-page fit. "Print" uses the browser's native printing with the same options (desktop only); Ctrl+P follows the saved choice.
- `/api/pdf` accepts `photo=0` and `letter=1`, so the on-demand fallback produces the same variants.
- Checks: the options and the letter are exercised end to end (dialogs, remembered choice, downloaded variant, Ctrl+P in all four variants), both dialogs are audited for WCAG and fit every screen size, and the build verifies each variant's page count and reading order.

### Changed
- The header photo is now `foto-small.jpg` (360 px, 18 KB), which the PDF embeds as it is: each PDF went from ~1 MB to ~90 KB, well under the size limits of application portals.
- `print-zoom.js` now exports `PRINT_FIT` (scale and role-line size per language, with and without the photo, plus the letter's scale) instead of `PRINT_ZOOM` / `PRINT_ROLE`.

### Fixed
- `--c-subtle` (hover and background of the photo dialog) was never defined; it now uses `--c-surface`.

## [2.2.2] - 2026-10-08

### Fixed
- Eliminated awkward mid-word line breaks and orphaned word wraps across all 23 languages (enforced `nowrap` on language levels, refined French `Natif` and Czech `Rodilý`, and scaled mobile certificates).
- Re-rendered all 23 language PDFs with 100% 1-page compliance and full ATS pass.

## [2.2.1] - 2026-10-08

### Changed
- Enlarged print profile headshot from 16mm to 28mm (~1.65× the QR code) with contemporary circular avatar framing (`border-radius: 50%`) for clear, recognizable facial detail.
- Re-centered portrait framing with natural headroom, full neck, polo shirt collar, and shoulders, eliminating tight chin crop and clothing logos.
- Re-architected print header into an executive 2-row grid layout: top row features the 28mm circular portrait, unconstrained single-line role title, and interactive QR code; bottom row features a dedicated full-width contacts bar.

## [2.2.0] - 2026-10-08

### Added
- Profile photo modal (`#photo-btn` / `#photo-dialog`): accessible interactive dialog to view the professional headshot on demand without cluttering the editorial web layout.
- Headshot integrated in print layout and pre-rendered PDFs (`16mm` portrait with subtle border mirroring the interactive QR code), preserving strict 1-page A4 format and ATS keyword extraction across all 23 languages.

## [2.1.1] - 2026-10-07

### Fixed
- The "PDF downloaded" notice was always in Spanish; it now uses the visitor's language.
- The official-certificate wording is back under both C1 levels ("Certificado oficial Cambridge" / "Certificado oficial HABE") in all 23 languages.
- PDF: the technology lists no longer glue a middle dot to the next word (`·TypeScript`), which broke keyword matching in ATS parsers; they are comma-separated.
- PDF: the role line no longer splits onto two lines. It is measured during the page fit and shrunk only where needed (stored per language in `print-zoom.js`, also used by Ctrl+P and `api/pdf.js`).
- Service Worker: the page's code (HTML, JS, CSS, JSON) is now network-first, so the first visit after a deployment no longer mixes new HTML with old scripts and the cache version no longer has to be bumped by hand. Offline still works.
- An unsupported `?lang=` (for example the removed Hebrew) now follows the same fallback as no `?lang=`: saved choice, browser language, English.

### Added
- `check-api-pdf`: runs `api/pdf.js` with its own Chromium, as Vercel does (CI, Linux only), so a Dependabot upgrade of `puppeteer-core` or `@sparticuz/chromium` cannot break the PDF fallback unnoticed.
- `check-headers`: loads the page under the production security headers from `vercel.json` and uses every control; any Content-Security-Policy violation fails the build.

### Security
- Removed the unused `cdn.jsdelivr.net` from the `script-src` of the Content-Security-Policy.

## [2.1.0] - 2026-10-05

### Added
- `.env*` exclusion in `.gitignore` to prevent secret leakage in any future extensions.
- Comprehensive deterministic verification pipeline validating 23 pre-rendered PDFs, 12 first-screen viewports, 18 responsive layouts, and WCAG 2.1 AA accessibility with 0 violations.

### Changed
- **Languages Section (UX / Content Architecture)**:
  - Cleaned Spanish language chip: "Nativo" is now scaled to match "C1" optically (26px mobile / 38-42px desktop) and cleanly centered, completely removing placeholder dashes or redundant subtitles.
  - Eradicated redundant repetitions ("Nativo / Lengua materna", "Ama-hizkuntza / Ama-hizkuntza", "Langue maternelle / Langue maternelle") across all 23 language sets in `translations.js`.
- **Mobile First-Screen Craft & Breathing Room**:
  - Increased spacing between contacts (LinkedIn, GitHub, etc.) and "Perfil profesional" on mobile with a clean dividing border and comfortable 36px touch targets.
  - Added dedicated compact media query for short screens (<=660px) ensuring zero vertical clipping.
- **SEO & i18n Technical Compliance**:
  - Removed ghost `he` (Hebrew) alternate link and `he_IL` locale from `index.html`, `sitemap.xml`, and `api/pdf.js`, strictly aligning metadata to the 23 active supported languages.
  - Rebuilt all 23 language PDFs with updated layout and synchronized SHA-1 source hashes.
  - Bumped Service Worker cache to `eneko-cv-cache-v23`.

### Removed
- Removed experimental scroll cue / chevron and obsolete motion tests to preserve minimal, high-craft aesthetics.
