---
name: site-browser-check
description: Check this portfolio in a real browser, with the scripts in tools/browser. Use after any change to a page's layout, text, navigation, transitions, the scene or an asset, before saying it works and before a pull request, and to check the online site after a deploy.
---

# Checking the site in a browser

Unit tests do not see a cut line, a page that scrolls or a missing file. Commands and options are in `tools/README.md`.

## Procedure

1. `npm run build` (it also copies the licence file; `ng build` does not). Read the size table and any warning.
2. Pick the checks by what changed:

| Changed | Run |
|---|---|
| Layout or text of a page | `pages.mjs` on that topic **and each of its items**, in both languages |
| Language, addresses, `<head>` | `languages.mjs` |
| Navigation, transitions | `turns.mjs`, then `frames.mjs` on the changed turn |
| Scene, its controls, its assets | `loading.mjs`, `tour.mjs` |
| Anything, before a pull request | `tour.mjs` and the unit tests (`npx ng test --watch=false --browsers=ChromeHeadless`) |

3. **Open the pictures and judge them**: hierarchy, alignment, text against an edge, large empty areas. A page can pass every number and look wrong.
4. If an asset was added, check it from a clean checkout (below).
5. After the merge, once the deploy is done: `SITE=https://manfredipiraino.com node tools/browser/tour.mjs`, and ask for each new file by its address (200, not 404).

## What has gone wrong before

- **A new asset was missing online but there locally**: `.gitignore` had a pattern without a leading slash and dropped the folder in silence. After adding files run `git status` and `git check-ignore -v <file>`; build from `git worktree add <folder> <branch>` to be sure.
- **Pages measured at the size of the screen** (1440x900) did not fit the window people have, which is shorter by the browser's bars. Use 1000x600, 1280x600, 1280x665 and 1440x780. Too large counts too: look at 1920x950 and 2560x1300 for lost text.
- **Only the first item of a page was checked.** The longest project or client, in the longer language, is the one that breaks.
- **A missing-file test that never failed the file**: small windows load the `-s` textures. Match both names, and see the test fail once before trusting it.
- **First and last frame were fine, the middle flashed.** Use `frames.mjs`.
- Frame times depend on what else the machine is doing: compare with the same run on `master`, not with a number.
- The scripts cover Chrome only: say so, or check the other engines as below. A real phone is never checked.
- **An old Safari showed what newer browsers hide** (`hidden="until-found"` before 26.2). Playwright, installed in a scratch folder, runs WebKit and Firefox; its earlier releases bring the WebKit of their time (1.32 is 16.4, 1.40 is 17.4, 1.48 is 18.0). Its WebKit screenshots miss what a view transition brings in: record a video.
- Common laptops leave low windows (1366x641, 1536x703): look at Profile there, no number says that the sheet covers the name.
- Windows' high contrast replaces every colour (`forcedColors: 'active'` in Playwright): a state told by its fill alone disappears.

Stop only the servers and browsers you started. Scratch scripts and pictures stay out of the repo; a check worth running twice belongs in `tools/browser`.
