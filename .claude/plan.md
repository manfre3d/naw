# Portfolio Improvement Roadmap

Audit date: 2026-07-10 · Angular 22.0.1 · production build baseline below.
Method: full source review against current Angular/SCSS/Three.js best practices
(verified via angular.dev docs) + real production build measurements.

## Baseline (prod build, 2026-07-10)

| Chunk | Raw | Transfer |
|---|---|---|
| main | 456.82 kB | 128.72 kB |
| styles | 232.62 kB | 24.23 kB |
| polyfills (zone.js) | 34.59 kB | 11.33 kB |
| **Initial total** | **724.85 kB** | **165.12 kB** |
| three-module (lazy) | 730.02 kB | 153.48 kB |

Build warnings firing today:
- initial budget exceeded: 724.85 kB > 650 kB (by 74.85 kB)
- `hero.component.scss` 7.56 kB > 6 kB component-style budget

---

## Post-P0 baseline (prod build, 2026-07-10, after items 1–3)

| Chunk | Raw | Transfer |
|---|---|---|
| main | 456.82 kB | 128.72 kB |
| styles | **6.04 kB** | **1.70 kB** |
| polyfills (zone.js) | 34.59 kB | 11.33 kB |
| **Initial total** | **498.02 kB** | **142.54 kB** |

Initial-budget warning cleared; only the `hero.component.scss` 7.56 kB warning
remains (see P2-13). Also done in the same pass: removed the stale committed
`docs/` build output (3.2 MB, confirmed dead — Pages `build_type=workflow`),
rewrote the scaffold `app.component.spec.ts` that referenced a non-existent
`title` property and blocked the whole test bundle from compiling. Note:
Karma cannot launch on this machine (no Chrome installed) — one more reason
for P1-9.

## P0 — Quick wins (high value, low effort)

### 1. ✅ DONE (2026-07-10) — Remove Bootstrap (~-200 kB raw / ~-20 kB gz CSS)
`styles.scss:2` imports **all** of Bootstrap, but the only Bootstrap classes used
anywhere are `row gx-0` + `col-12` in `dynamic-single-container.component.html`
— a single full-width column, replaceable with `display:block` / a tiny custom
class. Everything else (`hero-badge`, `project-card`, …) is custom-prefixed.
- Replace `row gx-0`/`col-12` with a local class, drop the `@use 'bootstrap...'`,
  remove `bootstrap` from package.json.
- Clears most of the initial-budget overage on its own.

### 2. ✅ DONE (2026-07-10) — Delete dead assets (~7 MB deployed publicly)
Verified unreferenced in descriptors, templates, and index.html (2026-07-10):
`generated_work_image_mp.png` (2.7M), `py_tts_voice.png` (960K),
`project_builders.jpg` (808K), `aipocondriaco.png` (684K), `metadata_img.png`
(520K), `deliveboo.jpg` (512K), `profile_mp.png` (260K), `projects.jpg` (140K),
`project_work.png` (60K), and the old CVs `cv_Manfredi_Piraino_2024.pdf`,
`cv_Manfredi_Piraino_2025.pdf`, `cv_Manfredi_Piraino_2025_v1.pdf`.
- **Privacy**: the outdated CVs are publicly downloadable today.
- ⚠️ Keep `generated_work_image_mp.jpg` (the .jpg) — it is the og:image.
- Repo-only clutter (not deployed): `src/descriptor.json` (orphan, nothing
  imports it), `src/spring_sakura_icon.ico`.

### 3. ✅ DONE (2026-07-10) — Remove unused dependencies
Zero imports in source for: `font-awesome` (4.x — icons actually come from the
FA6 CDN kit), `@angular/forms`, `@angular/animations`,
`@angular/platform-browser-dynamic`, `@angular/localize` (drop the
`/// <reference types="@angular/localize" />` line in `main.ts` with it).

### 4. ✅ DONE (2026-12-08) — Self-host icons and fonts (remove render-blocking third parties)
`index.html` loads a Font Awesome 6 **kit script from CDN** (`kit.fontawesome.com`)
and Google Fonts CSS. Both are external runtime dependencies in `<head>`
(perf + GDPR concern for an EU-audience site).
- Icons: ~12 distinct icons used → replace with inline SVGs (preferred) or
  `@fortawesome/fontawesome-free` npm subset.
- Fonts: self-host Inter + Space Mono (e.g. `@fontsource/inter`,
  `@fontsource/space-mono`), keep `font-display: swap`, trim unused weights
  (6 Inter weights requested today).

### 5. Image discipline on what remains
- `projects.component.html:9` — `<img>` without `width`/`height` → CLS risk.
- Convert remaining raster images to WebP sized to display dimensions.
- Adopt `NgOptimizedImage` (`ngSrc`, `priority` on the hero photo) — the
  Angular-idiomatic way and a good showcase signal.

### 6. Kill the theme/language flash (FOUC)
Prerendered HTML ships light theme + `lang="en"`; a dark-theme/IT visitor sees
a flash before hydration applies `data-theme`/lang. Add a tiny inline script in
`index.html` `<head>` that reads `localStorage.theme` / `prefers-color-scheme`
and sets `data-theme` (and `lang`) before first paint.

---

## P1 — Framework modernization (the "portfolio signal" tier)

### 7. Go zoneless (default since Angular v21 — this app opts *out* today)
`main.ts`/`main.server.ts` explicitly add `provideZoneChangeDetection()` and
ship the zone.js polyfill (34.6 kB raw / 11.3 kB gz). With zone.js, the GSAP
ticker, the three.js `requestAnimationFrame` loop, the hero typing `setTimeout`
loop and `mousemove` handlers each trigger app-wide change detection —
continuously, at animation frequency. The app is already 100 % signals +
OnPush, i.e. zoneless-ready.
- Add `provideZonelessChangeDetection()` in `app.config.ts` (once), remove the
  zone providers from both mains, remove `zone.js` from `polyfills` in
  `angular.json` (build **and** test), verify all interactions.

### 8. Modern hydration + `@defer` below-the-fold
`app.config.ts` uses `provideClientHydration(withNoIncrementalHydration())`,
which also forfeits event replay. Default `provideClientHydration()` enables
incremental hydration + event replay (recommended set).
- Minimum: switch to the default (or `withEventReplay()`).
- Better: wrap below-fold sections (PROJECTS, EDUCATION, CONTACTS, FOOTER) in
  `@defer (hydrate on viewport)` — less initial JS work, flagship SSR feature.
- Fix the language hydration mismatch: server always renders `en`, but
  `LanguageService` resolves `it` at construction on the client → mismatched
  hydration for IT visitors. Resolve the saved/browser language in
  `afterNextRender` and switch after hydration completes.

### 9. Karma → Vitest (stable default since v21)
Migrate `test` target to `@angular/build:unit-test`, run
`ng g @schematics/angular:refactor-jasmine-vitest`, drop the 6 karma/jasmine
dev-deps. Faster, CI-friendly (no Chrome/Karma plumbing).

### 10. Close the test gaps
8 spec files exist; missing entirely: `LanguageService`, `ThemeService`,
`ScrollAnimationService`, `ActiveSectionService`, both directives,
`education`, `experience`, `skills`, `scene-background` components.
Services first — pure logic, cheapest to test, highest regression value.

### 11. CI quality gate
`deploy.yaml` builds and deploys on push to master — no test, no lint, and
budget **warnings** don't fail anything. Add a job (or pre-deploy step): tests
(post-Vitest) + build with budgets treated as errors.

### 12. Add ESLint (angular-eslint)
No linting exists in the repo. `ng add @angular-eslint/schematics`, enable
template accessibility rules (the codebase already has strong a11y — lint
locks it in), add to CI.

---

## P2 — Strategic / larger efforts

### 13. Tighten budgets after P0+P1
Post-cleanup initial should land ≈ 490 kB raw / ≈ 134 kB transfer. Set budgets
to warn 550 kB / error 700 kB so regressions surface in CI. Address the
`hero.component.scss` (7.56 kB) overage by moving shared pieces to global scss.

### 14. Route-based i18n for real Italian SEO
Today crawlers only ever see the prerendered **English** page; the `it`
content is client-side only, and hreflang points both languages at the same
URL. If Italian discoverability matters: prerender `/en` + `/it` routes,
per-URL hreflang/canonical, language toggle becomes navigation. Largest item
here — decide intentionally.

### 15. Optional polish
- `three.js` scene: cap `devicePixelRatio` already done; consider pausing when
  canvas fully scrolled past (IntersectionObserver) in addition to
  `visibilitychange`.
- Consider dropping the express server if local SSR testing isn't used
  (GH Pages serves only the prerendered output).

---

## Explicitly healthy (leave alone)
Signals + `input.required` + OnPush everywhere · dynamic `import('three')`
already lazy · reduced-motion respected in typing/GSAP/three/scroll-reveal ·
skip-nav, `aria-pressed`, `aria-expanded`, `inert` mobile menu · design tokens
with documented AA contrast picks · SSR guards via `isPlatformBrowser` ·
sitemap/robots/JSON-LD/OG present · hero image has explicit dimensions +
`fetchpriority="high"`.

---

## Launch-readiness plan (2026-12-08): portfolio conforme ai canoni "non vibe-coded" + requisiti di lancio

### Context
Il sito (manfredipiraino.com, già online via GitHub Pages) viola alcune regole fissate dall'utente
(memoria `anti-vibe-coded-rules`): elementi a pillola, trattini lunghi, metriche da template,
copy vuoto, effetti di movimento decorativi, sfondo "plexus" di particelle. Mancano inoltre
privacy policy e termini, obbligatori nel gate di lancio. Obiettivo: sito sobrio, credibile per
chi valuta una candidatura, con pagine legali veritiere e il minimo di terze parti.

Regola di lavoro: un branch `feature/*` + PR per ogni blocco (merge lo fa l'utente, master
auto-deploya). Nessun trailer Co-Authored-By. Ordine pensato perché ogni PR sia rilasciabile da sola.

---

### PR 1 — ✅ `feature/self-host-assets` (zero terze parti a runtime)
Prerequisito della privacy policy: elimina il trasferimento IP a Google e Font Awesome.
- **Font**: aggiungere `@fontsource/space-grotesk` (500/600/700), `@fontsource/inter`
  (verificare i pesi realmente usati, oggi ne carica 6), `@fontsource/jetbrains-mono` (400/500/700),
  solo subset `latin`. Import in `src/styles.scss`; rimuovere preconnect + `<link>` Google Fonts
  da `src/index.html:83-85`. Token `--font-*` invariati.
- **Icone**: 15 icone FA in uso (github, linkedin, angular, java, envelope, arrow-left/right,
  arrow-up-right-from-square, chevron-down, clock, code, download, moon, sun,
  wand-magic-sparkles). Nuovo `IconComponent` standalone (`src/app/icon/`) con mappa nome → path
  SVG inline (path presi da FA Free, licenza CC BY 4.0: commento di attribuzione nel file).
  `input.required<IconName>()`, `aria-hidden`, `fill: currentColor`, size via `1em`.
  - Nei descriptor `"icon": "fa-brands fa-github"` → `"icon": "github"`; aggiornare il tipo in
    `src/app/models/descriptor.model.ts` a un union `IconName`.
  - Sostituire gli `<i class="fa-...">` in hero, header, projects, contacts, footer, skills.
  - Rimuovere lo script kit `src/index.html:90`.
- Aggiornare `CLAUDE.md` (sezione Styling: niente più CDN) e segnare P0-4 DONE in `.claude/plan.md`.

### PR 2 — ✅ `feature/motion-cleanup` (valutazione oggettiva degli effetti)
Criterio: un effetto resta solo se comunica contenuto o orienta l'utente. Tutti rispettano già
`prefers-reduced-motion`, quindi il criterio è il valore, non l'accessibilità.

| Effetto | Verdetto | Motivo |
|---|---|---|
| Sfondo three.js (`scene-background`, rete di punti+linee) | **Rimuovere** | È il "plexus" da template AI per eccellenza; non comunica nulla; costa un canvas WebGL + RAF per tutta la sessione |
| Ritratto 3D hero | **Tenere** | È il segno distintivo, legato al contenuto (la persona) |
| `cursor-glow` globale | Rimuovere | Effetto cursore decorativo |
| `spotlight-glow` + `SpotlightDirective` (skills, experience, projects) | Rimuovere | Segue il puntatore, puro decoro |
| `MagneticHoverDirective` (CTA hero) | Rimuovere | Sposta il bersaglio del click |
| `.shine-sweep` (card Education, `.btn-primary`) | Rimuovere | Riflesso decorativo |
| `scroll-progress` | Rimuovere | Ridondante con la nav a sezioni |
| `tilt-3d.directive.ts` | Eliminare | Codice morto, non usato da nessun template |
| Preloader (`src/index.html:92-197`) | **Rimuovere del tutto** | Con il prerender il contenuto è già nell'HTML; il preloader lo nasconde per almeno 800 ms (peggiora LCP) e le frasi rotanti sono copy da template. Con font self-hosted + `font-display: swap` il flash che copriva sparisce |
| Scroll-reveal (`styles.scss:240`) | Tenere, attenuato | `translateY(24px)` 0.6s → solo opacity + `8px`, 0.3s |
| Hover lift `.tile--hover` | Tenere | Feedback di interazione standard, `-3px` |

- Con lo sfondo rimosso diventa inutile `ActiveSectionService` (usato solo da scene-background e
  da `dynamic-single-container.component.ts:43,51`): eliminare servizio e chiamata.
- Pillole: `border-radius: 999px` → `var(--radius-sm)` in `hero.component.scss:87` e `:292`.
- Alone rosa hard-coded `app.component.scss:8` (`rgba(212,102,138)`): eliminare (fuori palette,
  colore fuori dai token).
- Aggiornare `CLAUDE.md` (pipeline, ActiveSectionService, preloader) e la skill threejs se cita lo sfondo.
- Esteso in implementazione con lo stesso criterio: rimosse anche le animazioni GSAP ScrollTrigger di cinque sezioni (card con flip 3D, particelle in loop, icone che ruotano), il nome animato lettera per lettera, il testo che si scrive da solo, i loop infiniti (pulse-dot, ring-pulse, cue-bob) e la dipendenza `gsap`. Initial bundle 523 → 390 kB raw (149 → 105 kB transfer).

### PR 3 — ✅ `feature/copy-cleanup` (EN + IT allineati)
- **Stat strip hero**: rimuovere `stats` dai due descriptor, il blocco `hero-stats` in
  `hero.component.html:53+`, gli stili e `HeroStat` nel model. Il ">50%" resta nella descrizione
  del progetto Reale Mutua, dove ha contesto.
- **Trattini lunghi** nel testo visibile: descriptor (4 EN + 4 IT), `<title>`, og/twitter title e
  og:image:alt in `src/index.html`, `experience.component.html:41`, `aria-label` header.
  Sostituire con due punti, virgola o `·` secondo il caso (es. "Manfredi Piraino · Software Engineer").
- **Copy vuoto**: riscrivere "You're looking at it", "Drop me a line, I always reply",
  `replyPromise`, footer "Built with ❤ by…" → "© 2026 Manfredi Piraino" + link Privacy · Termini (PR 4).
  Le riscritture vanno proposte nel diff per approvazione, senza inventare fatti.
- Verifica finale: `grep -n "—"` e ricerca emoji su descriptor e template = 0 risultati visibili.
- Fatto in implementazione: `typingPhrases` → `role`; rimossi `replyPromise` (promessa "24h" non verificabile) e l'icona clock; "or find me on" e "Live Demo" spostati nei descrittori (`socialsLabel`, `liveDemoLabel`); tolto "◈" dal tag 3D; meta AI aggiornata a "side projects" con Double-O Agent tra le prove. Restano in inglese le sole aria-label di header e carousel progetti: da localizzare in un passaggio separato.

### PR 4 — ✅ `feature/legal-pages`
- **Routing**: oggi `app.routes.ts` è vuoto e `AppComponent` renderizza tutto. Spostare il
  contenuto attuale in `HomeComponent` (route `''`), `AppComponent` → `<router-outlet />`.
  Route `privacy` e `terms` → `LegalPageComponent` (lazy). `provideRouter(routes,
  withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'top' }))`.
  Il prerender scopre le route statiche da solo → `dist/naw/browser/privacy/index.html`,
  servite da GitHub Pages su `/privacy` e `/terms`.
- **Contenuto data-driven** come il resto: `src/legal.en.json` / `src/legal.it.json`
  (titolo, data ultimo aggiornamento, sezioni heading + paragrafi), scelti via `LanguageService`.
- **Layout**: riusa `.section-title`, token tipografici, `ThemeService`; barra minima con
  marchio "mp." → `/`, toggle lingua e tema. `<meta name="robots" content="noindex">` via `Meta`,
  `Title` per pagina. Non aggiunte alla sitemap.
- Link dal footer; i link di nav dell'header diventano `/#skills` ecc. solo dove serve uscire
  dalla home.
- **Privacy policy (GDPR art. 13)**, contenuti veritieri dopo PR 1:
  titolare (nome + email, vedi sotto), dati trattati (log tecnici IP di GitHub Pages; email se
  l'utente scrive), finalità e basi giuridiche, hosting GitHub Inc. (USA; verificare in fase di
  stesura l'adesione al Data Privacy Framework e citare la loro privacy statement), nessun cookie,
  nessun analytics, `localStorage` solo per tema e lingua (preferenze tecniche, nessun consenso
  richiesto), conservazione, diritti artt. 15-22 e reclamo al Garante, data aggiornamento.
- **Termini**: uso dei contenuti (copyright, CV scaricabile solo per valutazione professionale),
  nessuna garanzia, link esterni, legge italiana. Non obbligatori per legge su un portfolio
  non commerciale, ma richiesti dal gate di lancio.
- Aggiornare `CLAUDE.md` ("no routing" non sarà più vero).
- Fatto in implementazione, con due scostamenti motivati:
  - Niente `withInMemoryScrolling`: con `scrollPositionRestoration: 'top'` un click su `#sezione` (che il router vede come `popstate`) riporterebbe in cima. I link tra home e pagine legali sono `<a href>` semplici verso l'HTML prerenderizzato (URL con slash finale come le serve GitHub Pages), quindi il router non deve gestire lo scroll.
  - L'header della home resta invariato (link `#sezione`); le pagine legali hanno una barra propria (marchio → home, toggle lingua/tema estratti in `SiteControlsComponent`) e un footer con i due link.
  - Verificati su docs.github.com (8/12/2026): adesione di GitHub all'EU-U.S. DPF e log degli IP dei visitatori di GitHub Pages "for security purposes".
  - Nessuna partita IVA (confermato dall'utente): nulla da indicare.

### Da confermare prima di PR 4 (risolto)
- Titolare: nome + email già pubblica sono sufficienti per l'art. 13(1)(a) GDPR.
- **Partita IVA**: se l'utente ne ha una e il sito promuove la sua attività, va indicata nel sito
  (art. 35 DPR 633/1972). Se non c'è, niente da aggiungere.

---

### Verifica (per ogni PR)
- `npm run build`: nessun errore, budget rispettati; confrontare initial/lazy con la baseline
  in `.claude/plan.md` (attesa: lazy three-module invariato perché resta il ritratto; nessuna
  richiesta a fonts.googleapis / kit.fontawesome).
- `npm start` + skill `verify`: home in EN/IT, light/dark, mobile; DevTools Network senza
  domini terzi (PR 1); nessun effetto cursore/preloader (PR 2); `/privacy` e `/terms` caricati
  sia da navigazione sia da URL diretto dopo build (`npx http-server dist/naw/browser`), anchor
  `/#contacts` funzionante (PR 4).
- `ng test` sugli spec esistenti (attenzione: Karma richiede Chrome, vedi nota in plan.md).
- Prima del merge finale: subagent `SiteAuditor` (budget, asset morti, a11y/SEO/i18n).
- Grep di controllo: `999px`, `—`, `fa-`, `googleapis`, emoji → zero occorrenze visibili.

---

## Piano visivo (2026-12-12): da "kit di card" a CV impaginato

Base: screenshot del sito live (1440×900 e 390×844, tema chiaro e scuro). In headless manca WebGL, quindi il ritratto compare come foto di fallback.

### Diagnosi
Il sito ricade nel "kit di card SaaS": ogni contenuto è chiuso in riquadri bianchi identici (radius 18), con chip ed etichette monospace in maiuscolo ovunque. Nel dettaglio:

| # | Problema | Dove |
|---|---|---|
| D1 | Tre larghezze diverse: header 960px, hero ~1140px, sezioni ~1092px. Logo e nav non sono allineati al contenuto | header, hero, `.section-wrapper` |
| D2 | Hero alto 100vh con una card centrata: a 1440×900 restano ~300px vuoti sopra e ~250px sotto, più il chevron. Il ritratto, l'elemento più distintivo, è incorniciato come un widget, con tag "3D" e sfumatura teal | hero |
| D3 | Eyebrow sopra ogni titolo ("—— WHAT I WORK WITH •", CAREER, BACKGROUND, WORK, SAY HELLO): maiuscolo spaziato, linea e puntino. È un segnale tipico da template e ripete il titolo | `.section-label` |
| D4 | Titoli generici: Tech Stack, Work Experience, Featured Work, Get in Touch | descriptor |
| D5 | Monospace per ogni piccola etichetta (ruolo, badge, date, chip, meta dei progetti, note delle skill): tre famiglie in competizione | globale |
| D6 | Una quarantina di chip tra skill, date, meta della formazione e tag dei progetti: rumore senza gerarchia | skills, education, projects |
| D7 | Esperienza: card dentro card, date come badge, il badge "CURRENT" ripete "Present". È una sequenza temporale, ma non è impaginata come tale | experience |
| D8 | Formazione: 4 card identiche per un contenuto che è un elenco; il logo Pegaso compare 3 volte | education |
| D9 | Progetti: numerazione 01/02/03 su contenuto non sequenziale, meta "OPEN SOURCE · LIVE" in maiuscolo, descrizioni troncate a metà frase con "...", screenshot piccoli e illeggibili, due CTA per card | projects |
| D10 | Contatti centrati mentre il resto è allineato a sinistra, "→" nel bottone email, macchie radiali azzurre decorative. I social compaiono 3 volte: hero, contatti, footer | contacts |
| D11 | Ritmo verticale irregolare: vuoti di 250-300px tra le sezioni | `.section-wrapper` + margini dei componenti |
| D12 | Mobile: l'hero sono due card impilate e il nome finisce sotto la piega, dopo il ritratto | hero |

### Direzione
- **Soggetto e pubblico**: full-stack engineer che consegna in contesti regolamentati (aerospazio, banca, assicurazioni), con progetti AI personali. Chi legge è un recruiter o tech lead, e in 30 secondi deve capire chi è, cosa ha consegnato e come scaricare il CV o scrivere.
- **Idea**: la pagina è un CV impaginato bene, non una dashboard. Il contenuto sta sullo sfondo e la struttura la danno la griglia e la tipografia, non i riquadri. L'unico elemento memorabile è il ritratto 3D, libero nell'hero; tutto il resto resta quieto.
- **Colore**: palette Deep Teal invariata (bg `#F5F8FA`, testo `#0C1820`, muted `#556069`, bordo `#D7E1E6`, accento `#0E82AC` e `#0B6A90` per il testo, più gli equivalenti dark). L'accento serve solo per link e CTA primaria, non per le etichette.
- **Tipografia**:
  - Space Grotesk per nome e titoli, Inter per tutto il resto.
  - JetBrains Mono solo dove il contenuto è un dato tabellare: le date di esperienza e formazione, con cifre allineate.
  - Niente maiuscolo spaziato e niente meta uniti da "·".
  - Scala 1.25 (14/16/20/25/31/39), nome in clamp 48-88px.
- **Layout**:
  - Una griglia unica a 12 colonne su 1140px, condivisa da header, hero, sezioni e footer.
  - Ogni sezione ha il titolo a sinistra (3 colonne) e il contenuto a destra (9 colonne); su mobile si impila.
  - Tutto allineato a sinistra, contatti compresi.

```
mp.               Experience  Projects  Skills  Education  Contact    EN/IT ◐
─────────────────────────────────────────────────────────────────────────────
Manfredi Piraino                                       [ritratto 3D senza
Full stack software engineer. Angular, Spring Boot,     cornice, fuso con
cloud microservices. Consultant at Blue Reply.          lo sfondo]
● Available for new roles
[Download CV]  Email me

Experience     2026-now   Blue Reply, Consultant Software Engineer
                          Avio Aero: EJ200 engine application ...
               2022-2025  Bit S.p.A., Full Stack Software Engineer
                          Reale Mutua: Project Vites ...
```

Verifica contro il default: la colonna date | contenuto è comune nei portfolio di sviluppatori, ma qui è il contenuto a richiederla (è un CV con una cronologia vera). La scelta distintiva resta il ritratto 3D senza cornice; non si aggiungono altri effetti.

### Interventi (una PR ciascuno, in ordine)
1. **V1 `feature/visual-foundations`**: griglia unica, token di spaziatura delle sezioni, scala tipografica.
   - Rimuovere `.section-label` (eyebrow).
   - Titoli semplici: Experience, Projects, Skills, Education, Contact (IT: Esperienza, Progetti, Competenze, Formazione, Contatti).
   - Monospace limitato alle date.
2. **V2 `feature/hero-redesign`**:
   - Niente card e niente 100vh: l'hero è alto quanto il suo contenuto, senza chevron.
   - Nome grande, ruolo in Inter, disponibilità come testo semplice con pallino.
   - CTA: Download CV ed Email. I social escono dall'hero e restano nel footer.
   - Ritratto senza card, senza tag "3D" e senza sfumatura.
   - Mobile: prima il nome, poi il ritratto, più basso.
3. **V3 `feature/timeline-layout`**:
   - Esperienza come cronologia a due colonne (date | contenuto), senza card, con logo cliente piccolo in linea e senza "CURRENT".
   - Formazione come elenco compatto (date | titolo, ente, voto, luogo) con descrizione di una riga.
4. **V4 `feature/skills-plain`**:
   - Le 4 competenze principali come elenco con una riga di prova ciascuna, senza card e senza etichette maiuscole.
   - "Also working with" come righe di testo separate da virgole, niente chip.
5. **V5 `feature/projects-redesign`**:
   - Niente numerazione né meta in maiuscolo, descrizione completa, screenshot più grandi.
   - Una sola azione principale (Demo live) e GitHub come link testuale; tag come riga di testo.
   - Valutare una lista al posto del carosello: i side project sono 3.
6. **V6 `feature/contact-footer`**:
   - Contatti allineati alla griglia, email come link grande senza "→", via le macchie radiali e i social duplicati.
   - Footer su una riga allineata alla griglia.

Prima del codice: mockup HTML (artifact) dell'hero e di una sezione per confermare la direzione. Ogni PR va verificata con screenshot desktop e mobile, chiaro e scuro.

### Stato (2026-12-12)
V1–V6 fatte in parallelo (V1 prima, poi V2–V6 su worktree separati con file in esclusiva), più:
7. **V7 `feature/visual-cleanup`**: rimossi i primitivi morti (`.tile`, `.badge-chip`, `.social-icon`) e il sollevamento al hover dei bottoni; `--color-logo-plate` dietro i loghi clienti (visibili in dark); `LinkElement` ridotto a link + label; 7 icone e 4 immagini non più usate eliminate; spec di header e dynamic-single-container sistemati (22/22 verdi).

Aperti: foto di fallback del ritratto con sfondo grigio (in dark si vede un ovale chiaro: serve una versione scontornata); foto dei lavori su commissione pesanti quanto gli screenshot dei progetti; sovrapposizione tra "Client work" ed Esperienza.

---

## Piano visibilità e referenze (2026-12-20)

Fonti: documentazione ufficiale Google, Bing, GitHub, OpenAI, Anthropic e Perplexity
letta il 2026-12-20, sondaggi di settore 2025-2026, misure sul sito online.

### Obiettivo realistico

Il sito serve soprattutto a **confermare** chi è già arrivato al nome (da CV, LinkedIn,
GitHub), meno a farsi scoprire. Ricerche raggiungibili: nome, nome + ruolo, nomi dei
progetti. Non raggiungibili: "Angular developer", "full stack developer Milano".

### Punto di partenza

- Lighthouse online, prima dei nuovi metadati: SEO 100, accessibilità 100, prestazioni
  100 desktop e 82 mobile (LCP 1,2 s, CLS 0,011, TBT 710 ms).
- Tutti i testi erano nell'HTML prerenderizzato, ma solo in inglese.
- `robots.txt` aperto a tutti i crawler; immagine di anteprima 1200x630, 223 KB.

### Nel codice, in ordine

| # | Intervento | Valore | Fatica | Stato |
|---|---|---|---|---|
| 1 | Metadati, dati strutturati, icona PNG da 192 px | Medio | Bassa | `feature/metadati-seo` |
| 2 | Italiano su `/it/` (sostituisce il punto 14) | Alto se contano le ricerche in italiano | Media | ✅ `feature/italiano-it` (2026-12-20) |
| 3 | Una pagina per progetto, da Double-O Agent | Alto per chi valuta, medio-basso per la ricerca | Medio-alta | Servono contenuti |
| 4 | Pagina 404 del sito con link alla home | Basso per Google, utile a chi sbaglia | Bassa | Da fare |
| 5 | Meno lavoro all'avvio su telefono (TBT) | Medio per chi visita, basso per la ricerca | Media | Da misurare |

**2. `/it/`.** Prerender di `/` (en) e `/it/` (it), ognuna con canonical, `lang`, titolo,
descrizione e i tre hreflang reciproci (`x-default` verso `/`); entrambe nella sitemap.
IT/EN diventa un link vero che conserva `#sezione`. Niente cambio automatico di lingua.
Decidere anche le pagine legali e la chiave `localStorage` della lingua: se sparisce,
aggiornare la privacy. Fatto anche per le pagine legali; la lingua non si salva più, decide
l'indirizzo. Regole in `CLAUDE.md`, sezione Languages.

**3. Progetti.** Un `#projects/nome` non può essere un risultato a sé. La pagina ha senso
solo con contenuto che la home non ha: problema e vincoli, due o tre decisioni con le
alternative scartate, risultato verificabile, cosa cambierei, codice e demo. I testi li
conferma il proprietario: nessun numero o dettaglio inventato.

### Fuori dal codice (proprietario)

| # | Azione | Valore | Fatica |
|---|---|---|---|
| A | Link al sito su LinkedIn (informazioni di contatto e "In primo piano"), profilo GitHub e CV | Alto | Minima |
| B | Stesse date, ruoli e competenze su CV, LinkedIn e sito | Alto | Bassa |
| C | Google Search Console e Bing Webmaster Tools: verifica, sitemap, ispezione di `/` | Alto: unica misura reale | Bassa |
| D | GitHub: sito nuovo su profilo e repo `naw`, descrizione, topic, link nei README dei tre progetti | Medio | Bassa |
| E | Post Inspector di LinkedIn dopo il deploy dei metadati | Medio | Minima |
| F | Uno o due articoli su problemi davvero risolti | Medio-basso, lento | Alta |

### Da verificare

- In Search Console, ispezione di `/`: il testo delle sezioni `hidden="until-found"` deve
  comparire nell'HTML visto da Google. Google ammette i contenuti in schede, ma nessuna
  sua pagina di Search nomina questo attributo; per i motori AI non ci sono dati.
- Dopo 4-6 settimane: impressioni per nome e progetti, poi decidere il punto F.

### Scartati

- `llms.txt`, copie in Markdown, testi o schemi scritti per l'AI: Google dice che non servono.
- FAQ per i risultati arricchiti: tolte da Google a maggio 2026.
- Contatore di visite: richiesta a terzi e privacy da riscrivere, per pochi dati.
- Directory di massa, link comprati, parole chiave generiche, inseguire Lighthouse 100.
- IndexNow: riguarda Bing, non vale un passo in più nel deploy con così pochi aggiornamenti.
