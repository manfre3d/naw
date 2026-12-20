# Tools

Plain Node 24 scripts, nothing to install in the repo. They need Google Chrome (`CHROME=<path>` if it is not the macOS one); pictures and icons also need `cwebp` and ImageMagick. Pictures go in the folder you name, outside the repo: nothing here overwrites the site, except `scene/build.sh`.

**Build first** (`npm run build`): the checks open `dist/naw/browser` on a free port and close it at the end. `SITE=<url>` opens another one, the online site included.

| Command | What it answers |
|---|---|
| `node tools/browser/serve.mjs [4470]` | The build, to look at by hand |
| `node tools/browser/tour.mjs` | Does everything still work, on a computer and on a phone? (about 1 minute) |
| `node tools/browser/languages.mjs` | Is each language complete at its own address, before any script runs? Does IT/EN keep topic, scene and hour? |
| `node tools/browser/pages.mjs <folder> [topics] [langs] [sizes]` | Does every page fit its window, with no cut text? Saves a picture of each (all of them: about 10 minutes; name the topics you touched) |
| `node tools/browser/turns.mjs` | Do changes of view end well, Back and quick clicks included? |
| `node tools/browser/frames.mjs <folder> <WxH> <from> <to>` | What does a change of view look like halfway? |
| `node tools/browser/loading.mjs [folder]` | Slow line, fast line, missing file: does the scene's loading box behave? |
| `node tools/icons/render.mjs <folder>` | The site's icons from `src/favicon.svg` and `icons/apple-touch-icon.svg` |
| `node tools/scene/stills.mjs <folder>` | The posters, `seated.webp` and the shared-link picture, rendered again |
| `node tools/scene/glb-to-json.mjs …` | A generated GLB into the sources of `build.sh` |
| `sh tools/scene/build.sh <sources>` | Models and textures of the site from those sources (writes in `src/assets/scene`) |

`browser/chrome.mjs` drives Chrome for all of them: `launch()` gives `navigate`, `evaluate`, `size`, `click`, `shot`, `language`, `live`, `reducedMotion`, `before` and `logs`. Write one-off checks on top of it, in a scratch folder.

A check prints `ok` or `FAIL` per line and exits with 1 if any failed. The console lines at the end of `tour` and `loading` ("The scene stays a picture") are expected: those runs take WebGL or a file away.
