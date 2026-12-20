# SEO & i18n invariants

## Single source of truth pairs (must stay in sync)

| Where | What | Synced with |
|---|---|---|
| `src/index.html` | static `<title>`, description, OG/Twitter tags (EN defaults) | `TITLE` and `DESCRIPTION` in `src/app/home/home.component.ts`, written per language by `PageHeadService` |
| `src/index.html` JSON-LD | `WebSite`, `ProfilePage` and `Person`: jobTitle, worksFor, alumniOf, knowsAbout, sameAs | reality (career changes) + skills section content: name only what the page shows |
| `src/index.html` og:image | `assets/og_image_mp.jpg` | file must exist in `src/assets` — never delete without swapping the tag |
| `src/robots.txt` + `src/sitemap.xml` | canonical URLs | `https://manfredipiraino.com/` and `/it/`, each with the same alternates; set `lastmod` when the content changes; both are deployed via `angular.json` assets |

When the job title/employer changes: update **index.html** (description, OG,
JSON-LD) *and* `DESCRIPTION` in `home.component.ts` *and* both descriptors.

## EN ↔ IT descriptor parity

Both descriptor files must describe the same structure — same section types,
same ids, same item counts (only text differs). Check:

```bash
diff <(jq '[.sections[] | {type, id}]' src/descriptor.en.json) \
     <(jq '[.sections[] | {type, id}]' src/descriptor.it.json)
```

Non-empty diff = a section/nav drift; localized `cvPath` (eng/ita PDF) is the
one *expected* content difference for file references.

When adding a project or experience entry: add it to **both** files, with
translated copy, an `alt`-worthy `name`, and an optimized image (see
performance.md rules).

## One address per language

English at `/`, Italian at `/it/`, legal pages included (`/it/privacy/`). Each page has its own
canonical and the same three hreflang links (`x-default` is English), in the raw HTML. No
redirect by browser language: crawlers would miss a version. `node tools/browser/languages.mjs`
checks all of it, with scripts off.

## Known architectural limits (tracked, don't re-flag)

- GitHub Pages: no custom headers possible — skip header-based findings
  (CSP, HSTS…) as not actionable.

## Per-deploy checks

1. `<title>` and meta description still accurate (< ~160 chars).
2. JSON-LD parses: paste into https://validator.schema.org after changes.
3. og:image renders (1200×630, < 300 kB, committed).
4. New anchors/sections appear in header nav in **both** descriptors.
5. If any public URL changed: update `sitemap.xml` (and canonical/hreflang).
