# Curriculum Vitae Interactivo

Currículum vítae web interactivo y generador de PDF desarrollado en HTML5 semántico, CSS moderno y JavaScript vanilla, con soporte multiidioma y maquetación de impresión profesional A4.

- **Demo en vivo:** [eneko-ruiz-curriculum.vercel.app](https://eneko-ruiz-curriculum.vercel.app)

## Características y Valor Técnico

- **Arquitectura Vanilla Ultraligera:** Cero dependencias pesadas de framework para el frontend; carga instantánea y máxima compatibilidad en cualquier navegador.
- **Soporte Multiidioma (i18n):** Selector dinámico de idioma en tiempo real (23 idiomas, incluido árabe RTL) gestionado mediante diccionarios locales y atributos `data-i18n`.
- **Maquetación Tipográfica A4:** Reglas CSS avanzadas bajo `@media print` para asegurar saltos de página limpios, márgenes proporcionales y ajuste exacto a formato A4 estándar para selección de personal.
- **Generación de PDF en la Nube:** Endpoint serverless en Vercel (`api/pdf.js`) que renderiza y descarga el CV en PDF vectorial utilizando Puppeteer Core y Chromium headless (`@sparticuz/chromium`).

## Stack Técnico

- **Frontend:** HTML5 semántico, CSS3 moderno (Variables CSS, Flexbox/Grid, print styles), JavaScript (ES6+)
- **Generador de PDF:** Node.js, `puppeteer-core`, `@sparticuz/chromium`

## Puesta en Marcha Local

```bash
git clone https://github.com/eneekoruiz/Curriculum.git
cd Curriculum

# Servir localmente con cualquier servidor estático
npx serve .
# o con Python
python -m http.server 8080
```

## Enlace personalizado por candidatura

Añade `?para=` con el nombre de la empresa al enlace que envías, por ejemplo
`https://eneko-ruiz-curriculum.vercel.app/?para=Iberdrola`. La carta de presentación (web y PDF con carta)
incluirá una frase con ese nombre. Se combina con el idioma: `?lang=en&para=Iberdrola`.
