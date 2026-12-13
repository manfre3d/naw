# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start            # dev server at http://localhost:4200
npm run build        # production build → dist/naw/
ng test              # Karma/Jasmine unit tests (all)
ng test --include='**/foo.spec.ts'  # single spec file
```

Deployment is automatic: push to `master` triggers the GitHub Actions workflow, which builds with `--base-href=/naw/` and deploys to GitHub Pages.

## Architecture

This is an Angular 22 SSR portfolio site: the portfolio is one scroll-based page (`/`), plus two prerendered legal pages (`/privacy/`, `/terms/`). Links between these pages are plain `<a href>` (full page loads of prerendered HTML), not `routerLink`; in-page navigation is plain `#section` anchors. The router uses no scroll options on purpose: with `scrollPositionRestoration` on, a hash click (a `popstate` for the router) would jump to the top.

### Data-driven rendering

All content lives in two JSON descriptor files at `src/`:
- `descriptor.en.json` — English content
- `descriptor.it.json` — Italian content

Each file contains a `sections` array. Every section has a `type` field (`HERO`, `SKILLS`, `EXPERIENCE`, `EDUCATION`, `PROJECTS`, `CONTACTS`, `HEADER`, `FOOTER`) that maps to a section component. To add, remove, or reorder sections, edit these JSON files — no component wiring required.

The TypeScript interfaces for each section type live in `src/app/models/descriptor.model.ts`.

### Rendering pipeline

```
AppComponent (skip link + <router-outlet />)
  → HomeComponent ('' route): reads descriptor JSON via computed() from LanguageService, sets title/meta
  → DynamicContainerComponent (loops over sections[])
      → DynamicSingleContainerComponent (per section)
          → renders the matching section component via @switch on section.type
```

`DynamicSingleContainerComponent` also registers each section with `ScrollAnimationService` for scroll-reveal via `IntersectionObserver`.

### Legal pages

`LegalPageComponent` (lazy, routes `privacy` and `terms`, picked via route `data.doc`) renders `src/legal.{en,it}.json` (interfaces in `src/app/models/legal.model.ts`). It sets `robots: noindex`, its own canonical/`og:url`, and drops the home page's hreflang links; these pages stay out of `sitemap.xml`. The texts describe what the site actually does (GitHub Pages hosting logs, no cookies/analytics, `localStorage` for theme and language, email contact): if you add a third-party request, a form, analytics or a new storage key, update both privacy files and their `updated` date in the same change. The lang/theme toggles are `SiteControlsComponent`, shared by the header and the legal pages.

### Key services

- **`LanguageService`** (`src/app/services/language.service.ts`) — signal-based `en`/`it` language switch, persisted to `localStorage`. Initial lang auto-detected from `navigator.language`.
- **`ThemeService`** (`src/app/services/theme.service.ts`) — signal-based `light`/`dark` theme toggle, persisted to `localStorage`. Initial theme resolved from `localStorage` → `prefers-color-scheme`. Applies theme via `data-theme` attribute on `<html>` and updates the `theme-color` meta tag.
- **`ScrollAnimationService`** (`src/app/services/scroll-animation.service.ts`) — registers sections with `IntersectionObserver`; respects `prefers-reduced-motion`.

### Styling

- SCSS throughout; design tokens (CSS custom properties, light + `[data-theme="dark"]` blocks) and global styles live in `src/styles.scss`
- No CSS framework — `styles.scss` opens with a minimal reset (Bootstrap-reboot essentials); layout is plain flex/grid
- No third-party requests at runtime (keeps the privacy policy short and true). Icons: `<app-icon name="...">` (`src/app/icon/`), inline SVG paths from Font Awesome Free; add a new icon to `icons.ts` from the FA package rather than loading a kit. Fonts: self-hosted via `@fontsource/*` (latin subset, only the weights in use), registered in `angular.json` → `styles`, exposed as `--font-display` / `--font-body` / `--font-mono`
- Accent used as text must be `--color-accent-text` (AA contrast), never raw `--color-accent`
- Layout: one 12-column grid. Every row (header, hero, sections, footer) is `max-width: var(--page-max)` with `padding-inline: var(--gutter)`. Sections are `.section-wrapper > h2.section-title + .section-body` (title in 3 columns, sticky under the header while its section scrolls, content in 9, stacked below 860px); vertical rhythm comes from `--section-space`. Projects is the one exception: title on its own row, then each project as screenshot in 7 columns and text in 5
- Type scale tokens `--text-xs` … `--text-2xl` (ratio 1.25), `--text-section` (section titles) and `--text-display` (the hero surname only). Monospace (`--font-mono`) only for dates; no uppercase tracked labels, no eyebrows above titles
- Content sits on the page background, with two exceptions: the hero and the closing contacts + footer band sit on the solid petrol `.band` (`--color-band-*` tokens, same in both themes; white focus ring). No other bands, and no cards, chips, shadows, gradients or decorative washes. Shared primitives in `styles.scss`: `.btn-primary` / `.btn-outline`, `.section-title` / `.section-body`. Third-party logos sit on `--color-logo-plate` so they stay visible in dark mode
- The sticky header takes the band surface (`--color-band-bg`, band text and focus) while the hero band is under it, and switches to the frosted `--color-header-bg` glass once the page scrolls past the hero (`HeaderComponent`, IntersectionObserver on `#home`)
- `src/index.html` carries a pre-paint theme script (sets `data-theme` before hydration to avoid a flash) — keep it in sync with `ThemeService`. No preloader: content is prerendered and must be visible on first paint
- Motion is restrained on purpose: one short scroll-reveal per section, hover feedback, and the 3D hero portrait (still at rest, turns only while dragged, rendered on demand). No pointer-following effects, infinite loops, typing/letter animations, or animation libraries

### 3D assets

The hero portrait (`src/assets/models/portrait.glb`) is lazy-loaded and decoded with `MeshoptDecoder` + `KHR_mesh_quantization` + `EXT_texture_webp` (all supported by the pinned three.js). Optimize any new/replacement model before committing — keep the geometry, shrink the textures:

```bash
npx @gltf-transform/cli optimize in.glb out.glb \
  --compress meshopt --texture-compress webp --texture-size 2048 --no-simplify
```

The photo (`src/assets/portrait-cutout.webp`) is a transparent render of the same model and scene: it paints with the prerendered page as the placeholder while the model loads, cross-fades into the canvas, and stays as the fallback (no WebGL, reduced motion, load error). Keep it in sync: re-render it with `tools/portrait-fallback/` after changing either.

`--no-simplify` preserves fine detail (face/hair); the size win comes from texture resize + WebP + Meshopt. The model is lazy-loaded, so it never counts against the `initial` bundle budget — but keep it lean.

### Subagents

- **`DocsExplorer`** (`.claude/agents/DocsExplorer.md`) — documentation lookup specialist. Use proactively when needing up-to-date docs for any library or framework used in this project (Angular, Bootstrap, etc.). Fetches via Context7 MCP first, falls back to web search.
- **`SiteAuditor`** (`.claude/agents/SiteAuditor.md`) — read-only quality audit (bundle budgets, dead assets, a11y/SEO invariants). Use before deploys or after UI/content/dependency changes; checklists live in the `site-quality-audit` skill.

### Skills

Invoke the matching skill before the work it covers.

Project skills (`.claude/skills/`):
- **`modern-best-practice-angular-components`** — writing or refactoring components (signals, `input()`/`output()`, native control flow, `afterNextRender`, no needless lifecycle hooks). The codebase is already fully on these patterns; match them.
- **`scss-best-practices`** — component SCSS and `styles.scss` tokens (naming, token discipline, dark mode, responsive, a11y). Colour stays in tokens; components never hard-code it.
- **`threejs-3d-animations`** — the `hero-portrait-3d` component (scene setup, RAF loops, SSR guards, GPU disposal, reduced-motion bails).
- **`site-quality-audit`** — before deploys / after UI/content/dependency changes (bundle budgets, dead or oversized assets, a11y/SEO/i18n). Backs the `SiteAuditor` subagent.

Built-in skills that fit this repo:
- **`frontend-design`** — before any visual redesign or new UI direction (palette, type, layout, one signature element). Ground choices in the subject; avoid templated defaults.
- **`artifact-design`** — when producing a self-contained HTML preview/mockup as an Artifact (e.g. comparing palettes or hero layouts before touching component code).
- **`run`** / **`verify`** — drive the running app (dev server on `:4200`) to confirm a change works, not just that it compiles.

### Improvement roadmap

Prioritized, measured improvement backlog: `.claude/plan.md` (baseline bundle numbers, P0–P2 items). Check it before starting optimization or modernization work.

### SSR / prerendering

The app uses `@angular/ssr` with prerendering enabled (`angular.json` → `prerender: true`). SSR-safe code must guard browser APIs with `isPlatformBrowser(PLATFORM_ID)` — both services already do this as reference examples.
