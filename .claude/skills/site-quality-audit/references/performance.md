# Performance: budgets, assets, fonts

## Baseline (prod build, 2026-12-20, v3 — update after each optimization pass)

| Chunk | Raw | Transfer |
|---|---|---|
| shared chunk | 263.53 kB | 73.43 kB |
| main | 112.63 kB | 23.51 kB |
| polyfills (zone.js) | 34.59 kB | 11.33 kB |
| styles | 14.98 kB | 3.00 kB |
| **Initial total** | **426.56 kB** | **112.09 kB** |
| scene-engine (lazy) | 32.32 kB | 10.74 kB |
| legal page (lazy) | 18.15 kB | 5.68 kB |

The scene's engine is raw WebGL2 and loads after the first render; its models and
textures (`src/assets/scene/`) are not in the bundle. The poster paints first.
Lighthouse online, the same day: mobile performance 82 (blocking time 710 ms while
the scene starts), desktop 100.
Planned fixes live in `.claude/plan.md` (P0/P1) — don't re-report those as new
findings, report *changes* relative to this table.

## Commands

Production build with size table:

```bash
npm run build
```

Bundle composition (what is inside `main`):

```bash
npm run build -- --stats-json
npx esbuild-visualizer --metadata dist/naw/stats.json --open
```

Dead-asset scan — every deployed asset must be referenced somewhere:

```bash
find src/assets -type f ! -name .gitkeep | while read -r f; do
  n=$(basename "$f")
  grep -rqF "$n" src/descriptor.en.json src/descriptor.it.json src/app src/index.html \
    || echo "UNREFERENCED: $f ($(du -h "$f" | cut -f1))"
done
```

In `src/assets/scene/` the posters, the models and the textures are named by parts
(`scene.component.ts`, `scene-engine.ts`), so the scan lists them: check those by
hand. `og_image_mp.jpg` is referenced only by `index.html`: never delete it
without updating the og/twitter image tags.

The opposite fault, a file that is referenced but not in git (`.gitignore` drops
files in silence): every referenced file must appear in `git ls-files src/assets`.

Local Lighthouse against the prerendered output:

```bash
node tools/browser/serve.mjs 4470 &
npx lighthouse http://127.0.0.1:4470 --view --preset=desktop
```

## Rules for new assets

- Raster images: WebP (or AVIF), resized to the largest rendered dimension
  (project cards render ≤ ~640 px wide). Convert with e.g.
  `npx sharp-cli --input in.png --output out.webp resize 640`.
- Every `<img>` gets explicit `width`/`height`. Above the fold:
  `fetchpriority="high"` (or `NgOptimizedImage` `priority`); below: `loading="lazy"`.
- CVs: only the current year's EN + IT PDFs live in `src/assets` — assets are
  public. Generation happens via `cv/generate-pdf.sh` (the `cv/` folder is
  git-ignored).
- New npm dependency? Re-run the build and justify the initial-size delta.

## Zone / animation footguns (until zoneless migration lands)

While `zone.js` is active, any `setTimeout`/`requestAnimationFrame`/`mousemove`
loop triggers app-wide change detection. New animation code must run its loops
inside `NgZone.runOutsideAngular` (or behind a dynamic import started there), or wait for
the zoneless migration (plan.md P1-7) which removes the issue class entirely.
