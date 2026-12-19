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
  → StageComponent: top bar, <main> with the scene + one panel per section, compact tab bar + segment, footer under Contacts (StageNav: the address)
      → SceneComponent (filmed scene: posters, loops, outfit transitions, pause; SceneDirector drives playback, SceneState holds the outfit)
      → DynamicSingleContainerComponent (per panel)
          → renders the matching section component via @switch on section.type
```

### Stage

The home page is one screen: the scene is a fixed layer behind everything (`app-scene`, `position: fixed`, inside `<main>`). Wide, the photo is a full-height block on the right (`--scene-w`: half the screen, less where the text needs 38rem) on a clean edge, and the text sits on the plain ground beside it; compact, it is a band under the top bar. No veil or fade over the photo. The active topic sits in one column (`left: var(--stage-x)`, max 860px); the bars are fixed and the page itself scrolls only when a topic is taller than the screen. Wide and tall (`$rail`: at least 1000x600): the top bar holds the brand (left) and the IT/EN switch (right); a fixed left column holds the topics (`nav.rail`, `aria-current="page"`) and, at its foot, the footer with the profiles and the email from Contacts; topics and the hero text start at `--content-x`, past that column. Other wide screens: the top bar holds brand, topics and the IT/EN switch. Compact (`$stacked` in `src/app/stage/_layout.scss`): the top bar keeps brand and IT/EN, and a bottom tab bar (`stage/tab-bar/`) holds the topics; the HEADER's `nav.mergeOnCompact` folds Education into the Skills tab, with a segment above the panel to switch between the two. Bar heights are `--header-h` / `--tabbar-h` (0 on wide). The footer (copyright + legal links) shows under Contacts only, except in the left column.

Profile (`HERO`) is the full screen (`--stage-h`); its panel lets clicks through to the scene (`.panel.is-hero`), so the outfit switch and the pause button are real buttons on the scene. Outside Profile the scene pauses and dims (blurred on wide, solid ground on compact) so the cards read. The outfit (`SceneState`) is shared by scene and hero: the hero's intro and actions follow it.

Every section stays in the prerendered HTML; inactive panels are `hidden="until-found"` (find-in-page reaches them; `beforematch` switches to that topic). The active panel gets `.is-active`, which drives the entrance (`.enter`). The address is the state (`StageNav`, `src/app/stage/stage-nav.service.ts`, provided by the stage): `#topic`, or `#topic/item` for a topic that shows one item at a time (Projects: one project; Experience: one client); `hashchange` sets it, unknown topics fall back to the first, unknown items to the topic's first. A topic switch scrolls to the top and moves focus to the topic's heading (`<id>-title`, `tabindex="-1"`; Profile's h1 is `home-title`), except when find-in-page revealed it. Items: the other items stay in the HTML as `hidden="until-found"`; find-in-page inside one fires `beforematch` on the item (which calls `StageNav.go` and stops propagation), so the item's address survives. Experience's compact accordion rewrites the address with `history.replaceState`, adding no history entry.

Sections lay themselves out with container queries on their own width, not viewport media queries. Skills writes no evidence of its own: where a skill was used comes from the clients' `stack` (Experience) and the projects' `tags` (Projects), matched by name; the stage passes every panel to each section as `related` for that, and every evidence name links to `#experience/<slug>` or `#projects/<slug>`.

### Legal pages

`LegalPageComponent` (lazy, routes `privacy` and `terms`, picked via route `data.doc`) renders `src/legal.{en,it}.json` (interfaces in `src/app/models/legal.model.ts`). It sets `robots: noindex`, its own canonical/`og:url`, and drops the home page's hreflang links; these pages stay out of `sitemap.xml`. The texts describe what the site actually does (GitHub Pages hosting logs, no cookies/analytics, `localStorage` for the language only, email contact): if you add a third-party request, a form, analytics or a new storage key, update both privacy files and their `updated` date in the same change. The IT/EN switch is `SiteControlsComponent`, shared by the header and the legal pages.

### Key services

- **`LanguageService`** (`src/app/services/language.service.ts`) — signal-based `en`/`it` language switch, persisted to `localStorage`. Initial lang auto-detected from `navigator.language`.
- **`SceneState`** (`src/app/scene/scene-state.service.ts`) — the outfit signal (`work` / `off`), shared by the scene and the hero.

### Styling (v2)

Version 2 (`package.json` 2.0.0) replaces v1's petrol band and 3D portrait with a filmed scene: the subject on a steel beam above Rome in late afternoon light, behind every topic. These rules are the v2 canon; v1's (solid band, no cards, no loops) no longer apply.

- SCSS throughout; design tokens (CSS custom properties) and global primitives live in `src/styles.scss`. One light, warm palette taken from the scene (ivory ground, dark text, terracotta accent): there is no dark theme. Components never hard-code colour
- No CSS framework: `styles.scss` opens with a minimal reset; layout is plain flex/grid
- No third-party requests at runtime (keeps the privacy policy short and true). Icons: `<app-icon name="...">` (`src/app/icon/`). Line icons (24px grid, 1.5px stroke, `stroke: true` in `icons.ts`) are the v2 set; brand marks (GitHub) are filled and monochrome. Icons go only where they help recognise something (contact channels, external and download links, copy, the compact tab bar), always next to visible text and `aria-hidden`; never on titles, skills or decoration. Fonts: self-hosted via `@fontsource/*`, exposed as `--font-display` (Space Grotesk) / `--font-body` (Inter)
- Colour roles: `--color-text` / `--color-muted` for text; terracotta `--color-accent*` for links, actions and the active place (`--color-accent-text` for accent as text); gold `--color-gold` only for light: the ribbon beside section titles, the edge glint of cards, the picked item's outline, the timeline. Gold is never body text and never a fill
- Content sits in `.card` (translucent warm surface, 1px edge that catches the gold at the top-left, one glint on entrance). Stacks are `.tags` (squared, 4px radius, never pills). Section titles are `<app-section-title>` (h2 + gold ribbon + one-line lead). No purple, no gradients as decoration (the card edge and the scene's dimming off Profile are the only gradients), no emoji, no em dashes in copy, no fake metrics
- Layout: the home page is one column over the scene (see Stage); the legal pages keep `max-width: var(--page-max)` with `padding-inline: var(--gutter)`. Type scale tokens `--text-xs` … `--text-2xl`, `--text-section`, `--text-display` (the surname only). Dates in the body face, semibold, tabular figures; no uppercase tracked labels, no eyebrows above titles
- `src/index.html` carries no theme script. No preloader: content is prerendered and must be visible on first paint (the scene's poster image paints first, the video takes over when it can play)

Motion (v2):
- The scene loops (the subject breathing, the clouds) only on Profile, and always with a visible pause button. Outside Profile the scene is paused, dimmed and blurred behind the content. `prefers-reduced-motion: reduce` shows the poster still and changes outfit instantly
- Changing outfit plays a glow transition; the last click wins during a transition
- A topic's entrance: children rise in sequence (`.enter`, `--stagger` 50ms, ~0.5s in all), the ribbon draws, the cards glint once. Switching item inside a topic only fades (`.swap-in`, `--swap-duration`). The outfit switch glows once, 3.5s after load, as a hint
- No scroll reveals, no pointer-following effects, no typing/letter animations, no animation libraries. Every animation is off under reduced motion

### Scene assets

`src/assets/scene/`: 1920x1080, 24fps, each video as WebM + MP4. `loop-work` / `loop-off` (4.7s seamless loops, jacket / hoodie, the wrap crossfaded over 8 frames; the clouds drift inside them), `to-off` (5s band of light that changes the outfit) and `to-work` (the same clip reversed), and `poster-work` / `poster-off.webp` (each loop's first frame), which paint first in the prerendered HTML and are the only thing shown under reduced motion. Videos ship `preload="none"` and no autoplay; the browser loads the loops first and the transitions once the loop can play through (or the switch is hovered/focused). Keep new clips on the same size, frame rate and first/last frames, re-encode both formats, and re-export the matching poster.

### Subagents

- **`DocsExplorer`** (`.claude/agents/DocsExplorer.md`) — documentation lookup specialist. Use proactively when needing up-to-date docs for any library or framework used in this project (Angular, Bootstrap, etc.). Fetches via Context7 MCP first, falls back to web search.
- **`SiteAuditor`** (`.claude/agents/SiteAuditor.md`) — read-only quality audit (bundle budgets, dead assets, a11y/SEO invariants). Use before deploys or after UI/content/dependency changes; checklists live in the `site-quality-audit` skill.

### Skills

Invoke the matching skill before the work it covers.

Project skills (`.claude/skills/`):
- **`modern-best-practice-angular-components`** — writing or refactoring components (signals, `input()`/`output()`, native control flow, `afterNextRender`, no needless lifecycle hooks). The codebase is already fully on these patterns; match them.
- **`scss-best-practices`** — component SCSS and `styles.scss` tokens (naming, token discipline, dark mode, responsive, a11y). Colour stays in tokens; components never hard-code it.
- **`site-quality-audit`** — before deploys / after UI/content/dependency changes (bundle budgets, dead or oversized assets, a11y/SEO/i18n). Backs the `SiteAuditor` subagent.

Built-in skills that fit this repo:
- **`frontend-design`** — before any visual redesign or new UI direction (palette, type, layout, one signature element). Ground choices in the subject; avoid templated defaults.
- **`artifact-design`** — when producing a self-contained HTML preview/mockup as an Artifact (e.g. comparing palettes or hero layouts before touching component code).
- **`run`** / **`verify`** — drive the running app (dev server on `:4200`) to confirm a change works, not just that it compiles.

### Improvement roadmap

Prioritized, measured improvement backlog: `.claude/plan.md` (baseline bundle numbers, P0–P2 items). Check it before starting optimization or modernization work.

### SSR / prerendering

The app uses `@angular/ssr` with prerendering enabled (`angular.json` → `prerender: true`). SSR-safe code must guard browser APIs with `isPlatformBrowser(PLATFORM_ID)` — both services already do this as reference examples.
