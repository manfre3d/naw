// Makes Rome or the scaffold lighter: drops the triangles no framing shows, merges
// the rest, and repacks the texture so that it holds only what is left.
// Usage, from a scratch folder with meshoptimizer installed (see mesh-codec.mjs),
// with cwebp/dwebp and ImageMagick on the PATH:
//   node <repo>/tools/scene/lighten.mjs rome in.json in.webp out.bin out.webp \
//     <triangles> <texture size> <webp quality> [small.webp <size> <quality>]
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { encode, MeshoptSimplifier, readJson } from './mesh-codec.mjs';
import { seen } from './visible.mjs';

const [, , kind, meshFile, imageFile, outMesh, ...args] = process.argv;
const [outImage, target, size, quality, ...small] = args;
const GUTTER = 4;
// Saint Peter's dome and cross stand out against the sky: nothing above this height is merged.
const KEEP_ABOVE = kind === 'rome' ? 7000 : Infinity;

const mesh = readJson(meshFile);
mesh.index = simplify(cull(mesh), +target);
const image = readImage(imageFile);
const atlas = repack(mesh, image);
writeFileSync(outMesh, encode({ ...mesh, position: coarse(mesh.position), uv: coarse(mesh.uv) }));
writeImage(atlas, outImage, size, quality);
if (small.length) writeImage(atlas, ...small);

// Two bits less than the format holds: far below a pixel, and it packs better.
function coarse(values) {
  return values.map((v) => Math.min(Math.round(v / 4) * 4, 65532));
}

function cull({ position, index }) {
  const hit = seen(mesh, kind);
  const corner = (i) => position.subarray(index[i] * 3, index[i] * 3 + 3).join();
  const near = new Set();
  for (let i = 0; i < index.length; i++) if (hit[(i / 3) | 0]) near.add(corner(i));
  const kept = [];
  for (let i = 0; i < index.length; i += 3) {
    if (hit[i / 3] || [i, i + 1, i + 2].every((k) => near.has(corner(k)))) kept.push(...index.subarray(i, i + 3));
  }
  console.log(`${index.length / 3} triangles, ${kept.length / 3} can be seen`);
  return Uint32Array.from(kept);
}

function simplify(index, triangles) {
  const { position, normal, uv } = mesh;
  const attributes = new Float32Array((uv.length / 2) * 5);
  for (let v = 0; v < uv.length / 2; v++) {
    attributes.set([uv[v * 2] / 65535, uv[v * 2 + 1] / 65535, ...Array.from(normal.subarray(v * 3, v * 3 + 3), (n) => n / 127)], v * 5);
  }
  const positions = Float32Array.from(position, (p) => p / 32000);
  const lock = Uint8Array.from({ length: position.length / 3 }, (_, v) => +(position[v * 3 + 1] > KEEP_ABOVE));
  const [out, error] = MeshoptSimplifier.simplifyWithAttributes(index, positions, 3, attributes, 5, [1, 1, 0.3, 0.3, 0.3], lock, triangles * 3, 1);
  console.log(`${out.length / 3} triangles after merging, error ${error.toFixed(4)}`);
  return out;
}

function readImage(file) {
  const ppm = execFileSync('dwebp', ['-quiet', '-ppm', file, '-o', '-'], { maxBuffer: 1 << 28 });
  const [, width, height] = /^P6\s+(\d+)\s+(\d+)\s+255\s/.exec(ppm.subarray(0, 40).toString('latin1'));
  return { size: +width, data: ppm.subarray(ppm.length - width * height * 3) };
}

function writeImage({ size: from, data }, file, to, webpQuality) {
  const [ppm, scaled] = [`${file}.ppm`, `${file}.small.ppm`];
  writeFileSync(ppm, Buffer.concat([Buffer.from(`P6\n${from} ${from}\n255\n`), data]));
  execFileSync('magick', [ppm, '-filter', 'Lanczos', '-resize', `${to}x${to}!`, '-depth', '8', scaled]);
  execFileSync('cwebp', ['-quiet', '-m', '6', '-sharp_yuv', '-q', webpQuality, scaled, '-o', file]);
  rmSync(ppm);
  rmSync(scaled);
  console.log(`${file}: ${to}px, ${readFileSync(file).length} bytes`);
}

// Moves every UV chart, by whole texels, into a square as small as they fit in.
function repack(m, source) {
  const { uv, index } = m;
  const parent = Uint32Array.from({ length: uv.length / 2 }, (_, i) => i);
  const root = (v) => {
    while (parent[v] !== v) v = parent[v] = parent[parent[v]];
    return v;
  };
  for (let i = 0; i < index.length; i += 3) {
    parent[root(index[i])] = root(index[i + 1]);
    parent[root(index[i])] = root(index[i + 2]);
  }
  const charts = new Map();
  for (let i = 0; i < index.length; i += 3) {
    const key = root(index[i]);
    if (!charts.has(key)) charts.set(key, { triangles: [], x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
    const chart = charts.get(key);
    chart.triangles.push(i);
    for (const v of index.subarray(i, i + 3)) {
      const [x, y] = [(uv[v * 2] / 65535) * source.size, (uv[v * 2 + 1] / 65535) * source.size];
      chart.x0 = Math.min(chart.x0, Math.floor(x) - GUTTER);
      chart.y0 = Math.min(chart.y0, Math.floor(y) - GUTTER);
      chart.x1 = Math.max(chart.x1, Math.ceil(x) + GUTTER);
      chart.y1 = Math.max(chart.y1, Math.ceil(y) + GUTTER);
    }
  }
  const list = [...charts.values()].map((c) => ({ ...c, w: c.x1 - c.x0, h: c.y1 - c.y0 })).sort((a, b) => b.h - a.h || b.w - a.w);
  let [low, high] = [Math.max(...list.map((c) => Math.max(c.w, c.h))), source.size * 2];
  while (high - low > 8) {
    const middle = (low + high) >> 1;
    if (place(list, middle)) high = middle;
    else low = middle;
  }
  const side = high;
  place(list, side);
  console.log(`${list.length} charts: ${source.size}px atlas repacked in ${side}px`);

  const data = Buffer.alloc(side * side * 3);
  const filled = new Uint8Array(side * side);
  const moved = new Uint16Array(uv.length);
  for (const chart of list) {
    for (const i of chart.triangles) {
      const p = Array.from(index.subarray(i, i + 3), (v) => {
        const [x, y] = [(uv[v * 2] / 65535) * source.size - chart.x0, (uv[v * 2 + 1] / 65535) * source.size - chart.y0];
        moved[v * 2] = Math.round(((x + chart.x) / side) * 65535);
        moved[v * 2 + 1] = Math.round(((y + chart.y) / side) * 65535);
        return [x, y];
      });
      copyTriangle(p, chart);
    }
  }
  m.uv = moved;
  fill(data, filled, side);
  return { size: side, data };

  // Copies the triangle's texels and the gutter around it.
  function copyTriangle(p, chart) {
    const area = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]);
    const sides = p.map((a, k) => {
      const b = p[(k + 1) % 3];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const sign = area < 0 ? -1 : 1;
      return [a, (sign * (b[0] - a[0])) / length, (sign * (b[1] - a[1])) / length];
    });
    const range = (k, max) => [Math.max(0, Math.floor(Math.min(...p.map((q) => q[k])) - GUTTER)), Math.min(max, Math.ceil(Math.max(...p.map((q) => q[k])) + GUTTER))];
    const [left, right] = range(0, chart.w);
    const [top, bottom] = range(1, chart.h);
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        const to = (chart.y + y) * side + chart.x + x;
        if (filled[to] || sides.some(([a, ux, uy]) => ux * (y + 0.5 - a[1]) - uy * (x + 0.5 - a[0]) < -GUTTER)) continue;
        const [sx, sy] = [x + chart.x0, y + chart.y0].map((s) => Math.max(0, Math.min(source.size - 1, s)));
        source.data.copy(data, to * 3, (sy * source.size + sx) * 3, (sy * source.size + sx) * 3 + 3);
        filled[to] = 1;
      }
    }
  }
}

// Skyline packing, lowest place first. Returns whether everything fits.
function place(list, side) {
  let skyline = [{ x: 0, y: 0, w: side }];
  for (const chart of list) {
    let best = null;
    for (let s = 0; s < skyline.length; s++) {
      const x = skyline[s].x;
      if (x + chart.w > side) break;
      let y = 0;
      for (let k = s; k < skyline.length && skyline[k].x < x + chart.w; k++) y = Math.max(y, skyline[k].y);
      if (y + chart.h <= side && (!best || y < best.y)) best = { x, y };
    }
    if (!best) return false;
    Object.assign(chart, best);
    const end = best.x + chart.w;
    const next = [];
    for (const step of skyline) {
      if (step.x < best.x) next.push({ ...step, w: Math.min(step.w, best.x - step.x) });
      if (step.x <= best.x && best.x < step.x + step.w) next.push({ x: best.x, y: best.y + chart.h, w: chart.w });
      if (step.x + step.w > end) next.push({ x: Math.max(step.x, end), y: step.y, w: step.x + step.w - Math.max(step.x, end) });
    }
    skyline = next;
  }
  return true;
}

// Paints the empty texels with the average colour around them: it compresses to
// almost nothing and the mipmaps stay clean.
function fill(data, filled, side) {
  const levels = [{ side, color: Float32Array.from(data), weight: Float32Array.from(filled) }];
  while (levels.at(-1).side > 1) {
    const a = levels.at(-1);
    const half = Math.ceil(a.side / 2);
    const b = { side: half, color: new Float32Array(half * half * 3), weight: new Float32Array(half * half) };
    for (let y = 0; y < a.side; y++) {
      for (let x = 0; x < a.side; x++) {
        const [from, to] = [y * a.side + x, (y >> 1) * half + (x >> 1)];
        b.weight[to] += a.weight[from];
        for (let k = 0; k < 3; k++) b.color[to * 3 + k] += a.color[from * 3 + k] * a.weight[from];
      }
    }
    for (let i = 0; i < half * half; i++) {
      if (!b.weight[i]) continue;
      for (let k = 0; k < 3; k++) b.color[i * 3 + k] /= b.weight[i];
      b.weight[i] = 1;
    }
    levels.push(b);
  }
  for (let l = levels.length - 2; l >= 0; l--) {
    const [a, b] = [levels[l], levels[l + 1]];
    for (let y = 0; y < a.side; y++) {
      for (let x = 0; x < a.side; x++) {
        const [to, from] = [y * a.side + x, (y >> 1) * b.side + (x >> 1)];
        if (!a.weight[to]) for (let k = 0; k < 3; k++) a.color[to * 3 + k] = b.color[from * 3 + k];
      }
    }
  }
  levels[0].color.forEach((c, i) => (data[i] = Math.round(c)));
}
