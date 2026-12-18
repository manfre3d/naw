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

This is an Angular 22 SSR portfolio site: the portfolio is one page (`/`), a single screen whose topics switch in place (see Stage below), plus two prerendered legal pages (`/privacy/`, `/terms/`). Links between these pages are plain `<a href>` (full page loads of prerendered HTML), not `routerLink`; in-page navigation is plain `#section` anchors: the hash is the active topic. The router uses no scroll options on purpose: with `scrollPositionRestoration` on, a hash click (a `popstate` for the router) would jump to the top.

### Data-driven rendering

All content lives in two JSON descriptor files at `src/`:
- `descriptor.en.json` — English content
- `descriptor.it.json` — Italian content

Each file contains a `sections` array. Every section has a `type` field (`HERO`, `SKILLS`, `EXPERIENCE`, `EDUCATION`, `PROJECTS`, `CONTACTS`, `HEADER`, `FOOTER`) that maps to a section component. To add, remove, or reorder sections, edit these JSON files — no component wiring required. The topics on the stage are the HEADER's `nav.navigationList` (label + `#id`), filtered to sections that exist; their order is the nav order.

The TypeScript interfaces for each section type live in `src/app/models/descriptor.model.ts`.

### Rendering pipeline

```
AppComponent (skip link + <router-outlet />)
  → HomeComponent ('' route): reads descriptor JSON via computed() from LanguageService, sets title/meta
  → StageComponent: header, topics, <main> with figure + one panel per section, footer (StageNav: the address)
      → StageFigureComponent (photo placeholder + HeroPortrait3dComponent, framed per topic)
      → DynamicSingleContainerComponent (per panel)
          → renders the matching section component via @switch on section.type
```

### Stage

The home page is one band the height of the visible screen under the header: topics in grid columns 1-2 (sticky) with the footer at the foot of that column, `<main>` in 3-12: the active topic's section in 3-7, the figure in 8-12 (sticky). On a desktop screen every topic fits without scrolling: write and space a section for that; one that still does not fit scrolls the page. Every section stays in the prerendered HTML; inactive panels are `hidden="until-found"` (find-in-page reaches them; `beforematch` switches to that topic). The address is the state (`StageNav`, `src/app/stage/stage-nav.service.ts`, provided by the stage): `#topic`, or `#topic/item` for a topic that shows one item at a time (Projects: one project; Experience: one client); `hashchange` sets it, unknown topics fall back to the first, unknown items to the topic's first, and any switch scrolls to the top. Such a topic keeps its other items in the HTML as `hidden="until-found"` too, and puts its own picture (the active screenshot over the row of thumbnails that picks the project; the career timeline, with role and client sectors) in `.section-aside` (`styles.scss`), which wide screens show in the figure's columns while the figure steps aside (`figureAway`). Skills instead widens its body over the figure's columns: the core skills in one row, and under them the areas beside the clients and projects, as linked lists (pointing at or focusing an item dims what it is not linked to, a click keeps it, and a status line says the links in words; stacked, tap only). Skills writes no evidence of its own: where a skill was used comes from the clients' `stack` (Experience) and the projects' `tags` (Projects), matched by name; the stage passes every panel to each section as `related` for that. Find-in-page inside an item fires `beforematch` on the item, then on its panel: `StageNav.go` updates the state at once, and the stage's `reveal` only switches topic, so the item's address survives. The figure stays mounted, so the 3D model loads once; its framing (and the model's turn) follows the topic. Stacked (`$stacked` in `src/app/stage/_layout.scss`: narrow portrait windows): topics become a sticky horizontal bar, the figure shows on Profile only, Profile fits the screen, and the footer follows the topic; the aside flows in place. Short landscape (`$short-landscape`) keeps the wide layout, sized down, with the footer below the band ($rail-footer).

### Legal pages

`LegalPageComponent` (lazy, routes `privacy` and `terms`, picked via route `data.doc`) renders `src/legal.{en,it}.json` (interfaces in `src/app/models/legal.model.ts`). It sets `robots: noindex`, its own canonical/`og:url`, and drops the home page's hreflang links; these pages stay out of `sitemap.xml`. The texts describe what the site actually does (GitHub Pages hosting logs, no cookies/analytics, `localStorage` for theme and language, email contact): if you add a third-party request, a form, analytics or a new storage key, update both privacy files and their `updated` date in the same change. The lang/theme toggles are `SiteControlsComponent`, shared by the header and the legal pages.

### Key services

- **`LanguageService`** (`src/app/services/language.service.ts`) — signal-based `en`/`it` language switch, persisted to `localStorage`. Initial lang auto-detected from `navigator.language`.
- **`ThemeService`** (`src/app/services/theme.service.ts`) — signal-based `light`/`dark` theme toggle, persisted to `localStorage`. Initial theme resolved from `localStorage` → `prefers-color-scheme`. Applies theme via `data-theme` attribute on `<html>` and updates the `theme-color` meta tag.

### Styling (v2)

Version 2 (`package.json` 2.0.0) replaces v1's petrol band and 3D portrait with a filmed scene: the subject on a steel beam above Rome at sunset, behind every topic. These rules are the v2 canon; v1's (solid band, no cards, no loops) no longer apply.

- SCSS throughout; design tokens (CSS custom properties) and global primitives live in `src/styles.scss`. One dark, warm palette taken from the scene: there is no light theme. Components never hard-code colour
- No CSS framework: `styles.scss` opens with a minimal reset; layout is plain flex/grid
- No third-party requests at runtime (keeps the privacy policy short and true). Icons: `<app-icon name="...">` (`src/app/icon/`). Line icons (24px grid, 1.5px stroke, `stroke: true` in `icons.ts`) are the v2 set; brand marks (GitHub) are filled and monochrome. Icons go only where they help recognise something (contact channels, external and download links, copy, the compact tab bar), always next to visible text and `aria-hidden`; never on titles, skills or decoration. Fonts: self-hosted via `@fontsource/*`, exposed as `--font-display` (Space Grotesk) / `--font-body` (Inter)
- Colour roles: `--color-text` / `--color-muted` for text; peach `--color-accent*` for links, actions and the active place (`--color-accent-text` for accent as text); gold `--color-gold` only for light: the ribbon beside section titles, the edge glint of cards, the picked item's outline, the timeline. Gold is never body text and never a fill
- Content sits in `.card` (translucent warm surface, 1px edge that catches the gold at the top-left, one glint on entrance). Stacks are `.tags` (squared, 4px radius, never pills). Section titles are `<app-section-title>` (h2 + gold ribbon + one-line lead). No purple, no gradients as decoration (the card edge and the scene scrims are the only gradients), no emoji, no em dashes in copy, no fake metrics
- Layout: one 12-column grid; every row is `max-width: var(--page-max)` with `padding-inline: var(--gutter)`. Type scale tokens `--text-xs` … `--text-2xl`, `--text-section`, `--text-display` (the surname only). Dates in the body face, semibold, tabular figures; no uppercase tracked labels, no eyebrows above titles
- `src/index.html` carries no theme script. No preloader: content is prerendered and must be visible on first paint (the scene's poster image paints first, the video takes over when it can play)

Motion (v2):
- The scene loops (the subject breathing, the sky) only on Profile, and always with a visible pause button. Outside Profile the scene is paused, dimmed and blurred behind the content. `prefers-reduced-motion: reduce` shows the poster still and changes outfit instantly
- Changing outfit plays a glow transition; the last click wins during a transition
- A topic's entrance: children rise in sequence (`.enter`, `--stagger` 50ms, ~0.5s in all), the ribbon draws, the cards glint once. Switching item inside a topic only fades (`.swap-in`, `--swap-duration`). The outfit switch glows once, 3.5s after load, as a hint
- No scroll reveals, no pointer-following effects, no typing/letter animations, no animation libraries. Every animation is off under reduced motion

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
