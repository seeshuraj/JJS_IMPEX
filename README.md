# IndoAfric

Website for IndoAfric, exporters of Raw Cashew Nut in shell from Guinea. Live at https://www.indoafric.com.

## Structure

- `index.html` – single-page site (no build step)
- `css/site.css` – all styles; design tokens live in `:root`
- `js/main.js` – smooth scroll, scroll animations, grade switcher, language picker
- `js/src/globe.js` – 3D globe: sea lanes round the Cape, container ships, zoom into Guinea
- `js/src/nut.js` – 3D raw cashew in the grades section
- `js/dist/` – built 3D modules with only the three.js parts they use (served to visitors)
- `js/assistant.js` – "Ask IndoAfric" product assistant (answers only from the facts in the file)
- `js/quote-form.js` – quote form (delivered by Web3Forms) and the Conakry location map
- `js/config.js` – contact email, phones, WhatsApp number, Web3Forms access key
- `js/vendor/` – self-hosted GSAP + ScrollTrigger, Lenis
- `fonts/` – self-hosted Big Shoulders and Instrument Sans (SIL Open Font License)
- `images/brand/` – vector logo, favicons, social share image
- `images/web/` – resized WebP photos used by the page (originals stay in `images/`)

## Local preview

```sh
python3 -m http.server 8080
```

## Editing the 3D scenes

Edit `js/src/*.js`, then rebuild `js/dist/` (Node 18+):

```sh
npm i --no-save three@0.170.0 esbuild@0.24
node build.mjs
```

## Deploy

Render static site, publishing the repo root. Every commit to `main` deploys automatically.
