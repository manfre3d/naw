# Portrait fallback

`src/assets/portrait-cutout.webp` is the hero's no-WebGL / load-failure fallback: one frame of
`src/assets/models/portrait.glb` rendered with the same camera, lights, resting pose and bottom fade
as `hero-portrait-3d`, on a transparent background (so it works on both themes). Re-render it
whenever the model or the scene setup changes:

```bash
python3 -m http.server 4302 &                     # from the repo root
node tools/portrait-fallback/render.mjs /tmp/cutout.png 1.15  # 1.15 = exposure
cwebp -q 82 -alpha_q 90 -m 6 /tmp/cutout.png -o src/assets/portrait-cutout.webp
```

Needs Google Chrome (headless, SwiftShader WebGL) and `cwebp`.
