---
name: comic-scene
description: Change the 3D scene of this portfolio, the subject on a beam above Rome (models, textures, camera framings, day and night, posters, the seated figure, the shared-link picture). Use before touching src/app/scene/engine, src/assets/scene or tools/scene, and before replacing or correcting a model.
---

# The scene and its models

How the engine is built is in CLAUDE.md ("Scene"); this is the order of work.

## From a generated model to the site

1. **GLB to sources.** `tools/scene/glb-to-json.mjs` welds, simplifies and centres the mesh and saves its texture. The triangle counts used are in its header.
2. **Corrections**, on the JSON and the texture. The corrected sources are kept by the owner, outside the repo: ask for the folder. Never start again from the raw GLB of the figure, whose face and colours were corrected by hand afterwards.
3. **Sources to assets.** `tools/scene/build.sh <sources>`. It drops the triangles no framing shows, so run it again after any change to `framings.ts` or to the layout in `scene-renderer.ts`. The places of Rome and the scaffold are written in `visible.mjs` too: keep the two in step.
4. **Stills.** `npm run build`, then `tools/scene/stills.mjs <folder>`; compare with the current pictures, copy what changed into `src/assets`.
5. **Check.** `site-browser-check`: at least `tour.mjs`, `loading.mjs` and pictures of Profile, Contacts and Education.

Changing a Contacts framing also moves the balloon (`contacts.component.scss`), and the crop of the wide Contacts poster has its own shift in `stills.mjs`.

## Rules for the subject

- The face is approved. Do not decimate, recolour, smooth or reshape the head unless asked to.
- He is a comic character, drawn in the material of the scene: no realistic rendering, no studio photo beside him.
- Name the sides of the face by what is there, never left and right: **lato della ciocca** (under the lock of hair) and **lato dell'orecchio** (ear in sight).
- If a correction is asked for:
  - Measure first, and show the comparison before changing anything. A flat overlay on a photo lies: match the photo's camera.
  - Use a reference with the same angle and expression as the place it will be seen in.
  - Change little, and scale the head as a whole: squeezing only the sides of the face deforms it in three quarters.
  - After any change to the head look at head, neck and shoulders together, from the front and from the side.
  - Judge it in the site's own framings beside the version before, not only in close-up.
  - No painted wrinkles or folds.
- Photos of the person never enter the repo, nor go to an outside service.

## Composition

- The subject shows where he speaks (Profile, Contacts) or sits on his own path (Education). Elsewhere the content is the subject.
- Portrait screens have the beam only: a scaffold hung in mid-air has no support.
- No veil, blur or gradient over the scene to make text readable: put the text on a panel.

A new model or texture from outside needs a licence that allows this use, and its line in the Credits of `src/legal.{it,en}.json`.
