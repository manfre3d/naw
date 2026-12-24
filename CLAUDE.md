# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start            # dev server at http://localhost:4200
npm run build        # production build → dist/naw/ (not `ng build`: it skips the licence file)
npx ng test --watch=false --browsers=ChromeHeadless   # unit tests; --include='**/foo.spec.ts' for one
node tools/browser/tour.mjs                           # the built site in a real browser
```

Deployment is automatic: push to `master` triggers the GitHub Actions workflow, which runs the unit tests (a failure stops the deploy), builds with `--base-href=/` and deploys to GitHub Pages, at https://manfredipiraino.com.

### Before saying it works

- Test the production build, not the dev server: the scripts in `tools/browser/` serve `dist/naw/browser` by themselves (`tools/README.md`; which one to run is in the `site-browser-check` skill)
- A new asset that shows locally can be missing online, because `.gitignore` drops files in silence: check `git status` after adding it, and build from a clean checkout
- Work in parallel only on files that do not overlap: a worktree and a branch per session, the owner of each file written down first, one session that merges and owns `CLAUDE.md`, `styles.scss` and `_layout.scss`

## Architecture

This is an Angular 22 SSR portfolio site: the portfolio is one page, a single screen whose topics switch in place (see Stage below), plus two legal pages (`privacy/`, `terms/`) and a 404 page. Each but the last is prerendered twice: English at the root, Italian under `/it/`. Links between these pages are plain `<a href>` (full page loads of prerendered HTML), not `routerLink`; in-page navigation is plain `#section` anchors: the hash is the active topic. The router uses no scroll options on purpose: with `scrollPositionRestoration` on, a hash click (a `popstate` for the router) would jump to the top.

### Data-driven rendering

All content lives in two JSON descriptor files at `src/`:
- `descriptor.en.json` — English content
- `descriptor.it.json` — Italian content

Each file contains a `sections` array. Every section has a `type` field (`HERO`, `SKILLS`, `EXPERIENCE`, `EDUCATION`, `PROJECTS`, `CONTACTS`, `HEADER`, `FOOTER`) that maps to a section component. To add, remove, or reorder sections, edit these JSON files — no component wiring required. The topics on the stage are the HEADER's `nav.navigationList` (label + `#id`), filtered to sections that exist; their order is the nav order.

The TypeScript interfaces for each section type live in `src/app/models/descriptor.model.ts`.

### Rendering pipeline

```
AppComponent (skip link + <router-outlet />)
  → HomeComponent (routes '' and 'it'): reads descriptor JSON via computed() from LanguageService, sets the head (PageHeadService, JSON-LD)
  → StageComponent: top bar (topics, scene controls, language), <main> with the scene + one panel per section, compact tab bar + segment, footer under Contacts (StageNav: the address)
      → SceneComponent (posters, then the WebGL scene from a lazy chunk; SceneState is shared with the bar's controls and Profile)
      → DynamicSingleContainerComponent (per panel)
          → renders the matching section component via @switch on section.type
```

### Stage

The home page is one screen: the comic scene fills the viewport behind everything (`app-scene`, `position: fixed`, inside `<main>`), never dimmed, and each topic is a comic page (`.page`, as tall as the screen or taller) of its own shape:

- Projects: a dark page at any hour; the three projects in a row, the picked one as the visible title (its `h3` is visually hidden), its screenshot large, its story in three panels (problem, solution, how it is built with its technologies) with the solution as the main one
- Experience: a strip of slanted panels, one per client, under a band per employer that carries dates, name and who the work was for (the note leaves when it does not fit); the role is said once, in the lead; one client is open, its art beside the text on windows 3:2 or wider, above it otherwise. In a column (`$strip`: phones) the clients are the stops of one vertical line, under their employer's dates; the picked one is red and unfolds in its place, its story attached to its name. A grid with the story under it, and a rail beside it, were tried and not understood
- Skills: pick a technology and the work it was used in lights up, clients and side projects in two titled rows; a skill no work names is dashed, with a note
- Education: the degrees as steps up to the latest, twice as wide: the subject (`seated.webp`) sits on its edge, the text beside the legs. The seat is at 55% of the image's height
- Contacts: the subject in close-up with a speech balloon, over the scene; it never scrolls, on phones too, and is as tall as the scene's canvas (`dvh`), so the balloon stays by the mouth

The subject appears only where he speaks (Profile, Contacts) or sits on his own path (Education). On the other pages the content is the subject: no figure there

`SceneView` (`home`, `contacts`) names the topics that show the scene, with a camera framing each; on the others the stage passes `null`: the page covers the scene, which rests on its last framing. `contacts.component.scss` places the balloon by the fractions of the height where the two Contacts cameras in `framings.ts` put the face: change them together. Day/night shows on every topic, pause only where the scene does. There is no full-screen loader, because the poster and the text are there at once: the scene's files start only on a topic that shows it (a link to `#projects` downloads none until Profile or Contacts opens) and once the poster has decoded (so it does not compete with them); when the scene takes more than half a second after that, a box in the pause button's place shows the percentage, with a yellow caption under it ("Carico la scena", a bar, MB received of the total), filled by the bytes received (`downloads.ts`, `SceneState.loading`; GitHub Pages gzips the meshes, so the sizes come from `scene-sizes.ts`, written by `tools/scene/sizes.mjs` before each build) and becomes the button; if the scene fails the box goes and the poster stays.

Breakpoints live in `src/app/stage/_layout.scss` only. The bars: `$wide` (topics in the top bar with the scene's controls and IT/EN) or `$stacked` (portrait screens and very narrow windows: the controls scroll away with the page, and a bottom tab bar, `stage/tab-bar/`, holds the topics; the HEADER's `nav.mergeOnCompact` folds Education into the Skills tab, with a segment to switch between the two). The pages: `$spread` (the whole page on one screen) or `$strip` (one column of panels, which may scroll). Under `$one-screen` (1000x600 and up, not portrait) every page is exactly as tall as the window and the document does not scroll, whatever item is open and in both languages: the panels share the height, art gives way first, type follows `svh` (15px at least), nothing is clipped. `min-height: min-content` is the safety net for enlarged text; a grid item spanning a `fr` row has an automatic minimum of zero and needs its own. Check at real window sizes (1280x600, 1280x665, 1440x780), not at screen sizes. The footer (copyright + legal links) sits inside the Contacts screen.

Profile (`HERO`) is a small sheet at the foot of the screen; its `h1` is visually hidden because the name is part of the scene and of every poster. The rest of its panel lets the pointer through to the scene. `SceneState.night` switches the whole home page between day and night: the scene, the palette and Profile's text (the job and the CV by day, the side projects at night).

Every section stays in the prerendered HTML; inactive panels are `hidden="until-found"` (find-in-page reaches them; `beforematch` switches to that topic). The active panel gets `.is-active`. The address is the state (`StageNav`, `src/app/stage/stage-nav.service.ts`, provided by the stage): `#topic`, or `#topic/item` for a topic that shows one item at a time (Projects: one project; Experience: one client); `hashchange` sets it, unknown topics fall back to the first, unknown items to the topic's first. A topic switch scrolls to the top (an item switch keeps the position) and moves focus to the topic's heading (`<id>-title`, `tabindex="-1"`; Profile's h1 is `home-title`), except when find-in-page revealed it. Items: the other items stay in the HTML as `hidden="until-found"`; find-in-page inside one fires `beforematch` on the item (which calls `StageNav.go` and stops propagation), so the item's address survives. Experience's accordion rewrites the address with `history.replaceState`, adding no history entry.

Skills writes no evidence of its own: where a skill was used comes from the clients' `stack` (Experience) and the projects' `tags` (Projects), matched by name; the stage passes every panel to each section as `related` for that, and every client and project there links to `#experience/<slug>` or `#projects/<slug>`.

### Languages

The address decides the language (`LanguageService`): nothing is stored, and the browser's language is neither asked nor followed by a redirect. `app.routes.ts` lists every page once per language with the same `data.page`, which tells `PageReuseStrategy` to keep the component, so IT/EN changes texts and address without restarting the scene or the hour; without scripts it is a plain link. Ids and item names are the same in both descriptors: the open topic's hash is carried over.

- With `<base href="/">` a bare `#topic` leaves `/it/` for the English page: write every internal link with `LanguageService.link()`
- `PageHeadService` writes language, title, descriptions, canonical, `og:url` and hreflang, while prerendering and at every change; `index.html` is the English home page's head and the template of the others
- Addresses end with a slash (`TrailingSlashPathLocationStrategy`), as GitHub Pages serves them; the router's own URLs do not
- A step in the history across languages brings `popstate` but no `hashchange`: the stage listens to both
- After touching any of this: `node tools/browser/languages.mjs`

### Legal pages

`LegalPageComponent` (lazy, routes `privacy` and `terms`, picked via route `data.doc`) renders `src/legal.{en,it}.json` (interfaces in `src/app/models/legal.model.ts`). It sets `robots: noindex`; these pages stay out of `sitemap.xml`. The texts describe what the site actually does (GitHub Pages hosting logs, no cookies/analytics, nothing saved in the browser, email contact): if you add a third-party request, a form, analytics or a new storage key, update both privacy files and their `updated` date in the same change. The terms' Credits section names what comes from others (3D models, fonts, libraries): keep it true when an asset or a font changes. Its licence file, `3rdpartylicenses.txt`, is written by the build and copied next to the site by the `postbuild` script, so only `npm run build` gives a site that has it. The IT/EN switch is `SiteControlsComponent`, shared by the header and the legal pages.

### Unknown addresses

GitHub Pages answers every address without a page with the site's `404.html`. It is `NotFoundComponent` (lazy, routes `404` and `**`), prerendered at `/404` and moved to `404.html` by the `postbuild` script, so only `npm run build` gives a site that has it. The one file is prerendered in English; under `/it/` the app shows it in Italian once it runs.

### Key services

- **`LanguageService`** (`src/app/services/language.service.ts`) — the language of the address, links inside it, the switch (see Languages).
- **`PageHeadService`** (`src/app/services/page-head.service.ts`) — what each page says of itself in `<head>`.
- **`SceneState`** (`src/app/scene/scene-state.service.ts`) — signals shared by the stage, the scene, its controls and Profile: `night`, `paused`, `live` (the WebGL scene is drawing), `radio` (the radio plays).

### Styling (v3)

Version 3 replaces v2's filmed scene and warm palette with a comic page: the subject as a comic character on a steel beam hung above Rome, drawn live in WebGL. v2's rules (gold, cards, ribbon, scene dimmed off Profile) no longer apply.

- SCSS throughout; design tokens and global primitives live in `src/styles.scss`. Two palettes, day and night, both there: night is `data-time="night"` on `<html>`, set by the stage, on the home page only (legal pages stay light). It is neither stored nor taken from the system, because a visit starts with the job. Components never hard-code colour, and text follows its ground: `--color-ink` on sun, `--color-text` on sheets. Check both palettes after any colour change
- No CSS framework: `styles.scss` opens with a minimal reset; layout is plain flex/grid
- No third-party requests at runtime (keeps the privacy policy short and true), with one exception: opening Projects wakes the demos on Render (`DemoWarmup`, `src/app/projects/`), and the privacy files say so. Icons: `<app-icon name="...">` (`src/app/icon/`), line icons with a 2px square stroke. Brand marks are the owners' own files, never redrawn or recoloured: GitHub's in `icons.ts`, LinkedIn's in `src/assets/brand/`. Icons go only where they help recognise something, with a text label or an accessible name. Fonts self-hosted via `@fontsource/*`: `--font-display` (Bangers) for topic titles, item names, results and the balloon, `--font-body` (Albert Sans 500/600/800) for everything else
- Flat colour, ink outlines, hard offset shadows, square corners. `--color-sun` for the bars and the dates only (and the grounds); red `--color-accent*` for links, the primary action, what is picked and the results; paper (white by day, dark blue at night) for content
- Each kind of information has one look, on every page, from the primitives in `styles.scss`: when = `.caption` (yellow box); what a panel is = `.panel-label` (white on ink); a technology = `.tag` in a `.tags` list, one tile each, never comma text; a result or grade = `.result` (Bangers, red), only where it is one (a course's hours are plain text); what can be pressed = ink outline on `--shadow-press`; picked = red fill. Titles outweigh results
- Panels are part of the page's drawing: ink outlines and one gutter, cut on a slant where two belong together. Client art is flat SVG in `src/assets/clients/` and says the sector. No pills, gradients, blur, translucent panels, emoji, em dashes in copy, eyebrow labels, uppercase tracked labels, fake metrics
- `.sheet` is the white box over the scene (Profile, the email card) and the legal pages, which have no scene
- No preloader: content is prerendered and visible on first paint (the poster paints first, the live scene fades in over it)

Motion (v3):
- The scene moves wherever it shows: a gentle sway, clouds, a slight camera shift with the mouse, a short zoom when the scene is clicked. The pause button stops all of it and the engine draws only on change. `prefers-reduced-motion: reduce` starts paused, with instant camera and time changes
- Changes of view are view transitions, started by `PageTurn` (`src/app/stage/page-turn.service.ts`) and drawn in `src/styles.scss` by `data-turn` / `data-way` on `<html>`. One gesture: a slanted ink edge crosses the screen and the content does not move (a page covers or uncovers, from the right going on, from the left going back); the same edge, inside its own panels, swaps a project; Experience's panels slide and resize as finished sheets; over the scene the boxes fade while the camera moves; IT/EN and day/night dissolve. Nothing animates layout. Under reduced motion, or without the API, the change is instant
- Once the stage runs, its panels' ids are `panel-<topic>`, so that no element matches the hash: otherwise the browser unhides the target panel beside the open one and scrolls to it, which flashes. Anything new that changes the view goes through `PageTurn.run`
- No scroll reveals, no typing animations, no animation libraries

### Scene

`src/app/scene/engine/` is raw WebGL2, no library, loaded with a dynamic import after first render: `scene-engine.ts` (loading, loop, easing), `scene-renderer.ts` (one frame), `shaders.ts`, `framings.ts` (a camera position per view, wide and portrait), `sign-texture.ts` (the name). Without WebGL2, with Save-Data or on any failure the poster stays. On the beam beside the subject stands a radio: on Profile an invisible button lies over it (the engine reports where it is drawn), the mouse on it lets small notes out (the only hint: it is meant as a surprise), and pressing it plays `src/assets/music/i-love-to-swing.mp3` in a loop (downloaded only then; credited in the terms, named in the privacy texts) while comic notes rise and a label under it says how to turn it off. The pause, leaving Profile and a failed download turn it off; under reduced motion it still plays, with the notes still. Portrait screens have no scaffold (hung in mid-air it made no sense): only the beam on its cables; the name shows on Profile only. The models keep only the triangles some framing can see (`tools/scene/visible.mjs`): after a change to the framings or the layout, run `tools/scene/build.sh` again.

`src/assets/scene/`: meshes as `.bin` (gzipped inside; format in `mesh.ts`, written by the tools in `tools/scene/`), textures as `.webp` (`-s` for phones), `poster-{day,night}-{wide,tall}.webp` (Profile), `poster-contacts-*` (shown where the scene does not run; wider than needed, so that the crop follows the height) and `seated.webp` (the subject cut out, for Education). They are renders of the scene: after a visible change to models, textures or framings, render them again with `tools/scene/stills.mjs`, which also makes the `og_image_mp.jpg` crop. The face is an approved likeness: do not decimate, recolour or smooth the head. Its sides are called "lato della ciocca" (under the lock of hair) and "lato dell'orecchio", never left and right. The whole path from a model to the site is in the `comic-scene` skill.

### Subagents

- **`DocsExplorer`** (`.claude/agents/DocsExplorer.md`) — documentation lookup specialist. Use proactively when needing up-to-date docs for any library or framework used in this project (Angular, Bootstrap, etc.). Fetches via Context7 MCP first, falls back to web search.
- **`SiteAuditor`** (`.claude/agents/SiteAuditor.md`) — read-only quality audit (bundle budgets, dead assets, a11y/SEO invariants). Use before deploys or after UI/content/dependency changes; checklists live in the `site-quality-audit` skill.

### Skills

Invoke the matching skill before the work it covers.

Project skills (`.claude/skills/`):
- **`modern-best-practice-angular-components`** — writing or refactoring components (signals, `input()`/`output()`, native control flow, `afterNextRender`, no needless lifecycle hooks). The codebase is already fully on these patterns; match them.
- **`scss-best-practices`** — component SCSS and `styles.scss` tokens (naming, token discipline, breakpoints, motion, a11y). Colour stays in tokens; components never hard-code it.
- **`site-quality-audit`** — before deploys / after UI/content/dependency changes (bundle budgets, dead or oversized assets, a11y/SEO/i18n). Backs the `SiteAuditor` subagent.
- **`site-browser-check`** — the built site in a real browser: which check to run after which change, and what has gone wrong before. Before saying a visible change works, and after a deploy.
- **`comic-scene`** — models, textures, framings, posters: the order of work and the rules for the subject.
- **`comic-page-design`** — composing or reworking a topic page.

Built-in skills that fit this repo:
- **`frontend-design`** — before any visual redesign or new UI direction (palette, type, layout, one signature element). Ground choices in the subject; avoid templated defaults.
- **`artifact-design`** — when producing a self-contained HTML preview/mockup as an Artifact (e.g. comparing palettes or hero layouts before touching component code).

### Improvement roadmap

Prioritized, measured improvement backlog: `.claude/plan.md` (baseline bundle numbers, P0–P2 items). Check it before starting optimization or modernization work.

### SSR / prerendering

The app uses `@angular/ssr` with prerendering enabled (`angular.json` → `prerender: true`). SSR-safe code must guard browser APIs with `isPlatformBrowser(PLATFORM_ID)`; for the address inject `PlatformLocation`, which works on both sides (`LanguageService`).
