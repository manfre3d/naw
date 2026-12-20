# manfredipiraino.com

The portfolio of Manfredi Piraino, full stack software engineer, drawn as a comic book: one screen, six topics, and a 3D scene above Rome rendered live in the browser.

**[Open the site](https://manfredipiraino.com)** · [LinkedIn](https://www.linkedin.com/in/manfredi-piraino) · [Other projects](https://github.com/manfre3d)

[![The home page: a comic-style Manfredi Piraino sitting on a steel beam above Rome](src/assets/og_image_mp.jpg)](https://manfredipiraino.com)

## What to look at

- **The 3D scene** is raw WebGL2, with no 3D library. The engine is a separate 32 kB chunk (11 kB compressed), loaded after the first render. Without WebGL2, with data saving on or if a file fails, a still picture of the same scene stays in its place. Code in [`src/app/scene/engine`](src/app/scene/engine).
- **The pages** swap in place with view transitions, and the address is the state: `#projects/double-o-agent` opens that project, and the Back button works.
- **The content** is data. Two JSON files, [English](src/descriptor.en.json) and [Italian](src/descriptor.it.json), hold every text; a section's `type` picks the component that draws it. Each language has its own prerendered address, [`/`](https://manfredipiraino.com/) and [`/it/`](https://manfredipiraino.com/it/).
- **The skills page** writes no claims of its own: pick a technology and it lights up the clients and projects that list it.
- **Day and night** are two sets of design tokens, switched by the visitor.
- **Accessibility and privacy:** keyboard navigation, a pause button, `prefers-reduced-motion` respected. No cookies, no analytics, nothing stored, no third-party requests.

| Projects | Skills, at night |
|---|---|
| ![The Projects page, with one project open](docs/readme/projects.webp) | ![The Skills page at night, with Angular picked](docs/readme/skills.webp) |

## Stack

Angular 22 (standalone components, signals, prerendering), TypeScript, SCSS without a CSS framework, WebGL2. Deployed to GitHub Pages by GitHub Actions on every push to `master`.

## Run it

Node 24, the version the deploy uses.

```bash
npm ci
npm start          # development server on http://localhost:4200
npm run build      # production build in dist/naw
npx ng test --watch=false --browsers=ChromeHeadless   # unit tests

node tools/browser/tour.mjs   # after a build: goes through the site in a real Chrome
```

The other checks, and the scripts that prepare the 3D models and the icons, are in [`tools/`](tools/README.md).

## Where things are

| Path | What it holds |
|---|---|
| `src/descriptor.{en,it}.json` | All the content |
| `src/app/stage` | The single screen: navigation, address, page transitions |
| `src/app/scene` | The 3D scene and its controls |
| `src/app/{hero,projects,experience,skills,education,contacts}` | One component per topic |
| `src/styles.scss` | Design tokens, day and night, and shared styles |
| `tools` | Browser checks, scene and icon scripts |

## Rights

The code is public to read. The texts, the CV and the design are protected by copyright: see the [terms of use](https://manfredipiraino.com/terms/). The 3D models were generated with [Meshy](https://www.meshy.ai) and then reworked; fonts and libraries keep their own licences.
