// Finds the triangles that some framing of the scene can show, as surface or as ink
// outline, by drawing the mesh from the site's own framings (and the moves between
// them, the entrance and the pointer's sway, with margin) at several window sizes.
// Needs Node 24, which reads the .ts. The places of Rome and of the scaffold repeat
// scene-renderer.ts. After a change to either file, run build.sh again.
import { framing, isPortrait } from '../../src/app/scene/engine/framings.ts';

const VIEWS = ['home', 'projects', 'contacts'];
const WINDOWS = [[390, 844], [360, 640], [768, 1024], [1000, 1000], [844, 390], [1440, 900], [1920, 1080]];
const unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function* views() {
  for (const [width, height] of WINDOWS) {
    const A = width / height, V = VIEWS.map((v) => framing(v, { width, height })), list = [...V];
    for (let i = 0; i < V.length; i++) for (let j = 0; j < i; j++) for (const k of [.33, .66]) list.push(V[i].map((x, n) => x + (V[j][n] - x) * k));
    for (const v of list) for (const da of [-.3, 0, .3]) for (const de of [-.12, 0, .12]) yield [A, v, da, de, 1];
    // Projects has the portrait world at any size.
    if (!isPortrait({ width, height })) for (const k of [0, .33, .66]) for (const to of k ? [0, 2] : [0]) for (const da of [-.3, 0, .3]) for (const de of [-.12, 0, .12])
      yield [A, V[1].map((x, n) => x + (V[to][n] - x) * k), da, de, 1, true];
    for (const u of [.3, .7, 1]) yield [A, V[0], -.5 * u, .55 * u, 1 + .9 * u];
  }
}
function camera([A, v, da, de, far]) {
  const [az0, el0, d0, cx, cy, cz, sx0, sy0, fv, lx, ly] = v, az = az0 + da, el = el0 + de, D = d0 * far;
  const f = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], rt = [Math.cos(az), 0, -Math.sin(az)], up = cross(f, rt);
  const h = D * Math.tan(fv / 2), e = [cx, cy, cz].map((c, i) => c + rt[i] * sx0 * A * h + up[i] * sy0 * h + f[i] * D);
  return { A, e, x: unit(rt), y: unit(up), z: f, s: 1 / Math.tan(fv / 2), lx, ly };
}
function placements(kind, A, tall) {
  const m = tall || isPortrait({ width: A, height: 1 }), turn = (a, s, x, y, z) => ({ c: Math.cos(a) * s, n: Math.sin(a) * s, s, t: [x, y, z] });
  if (kind === 'rome') return [turn(-1.15, m ? 10.5 : 13.5, m ? -1.2 : 4.7, m ? -8.6 + .34 * 10.5 : -8.4 + .34 * 13.5, m ? -13.5 : -15.5)];
  if (m) return [];
  const x = -1.96 * Math.min(1, A / 1.6) + .06 * (1 - Math.min(1, A / 1.6));
  return [turn(0, 1.95, x, -.78, -2.5), turn(0, 1.95, x, -.78 - 1.235 * 1.95, -2.5)];
}
export function seen(mesh, kind, H = 800) {
  const { position: P, normal: N, index: I } = mesh, n = P.length / 3, hit = new Uint8Array(I.length / 3);
  const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), OX = new Float32Array(n), OY = new Float32Array(n);
  for (const view of views()) for (const M of placements(kind, view[0], view[5])) {
    const C = camera(view), W = Math.round(H * C.A), depth = new Float32Array(W * H).fill(-1e9), id = new Int32Array(W * H).fill(-1);
    for (let i = 0; i < n; i++) {
      const a = P[i * 3] / 32000, b = P[i * 3 + 1] / 32000, c = P[i * 3 + 2] / 32000;
      const w = [a * M.c + c * M.n + M.t[0] - C.e[0], b * M.s + M.t[1] - C.e[1], -a * M.n + c * M.c + M.t[2] - C.e[2]], k = -dot(C.z, w);
      const na = N[i * 3], nb = N[i * 3 + 1], nc = N[i * 3 + 2], r = [na * M.c + nc * M.n, nb * M.s, -na * M.n + nc * M.c];
      X[i] = k > .05 ? (dot(C.x, w) / k * C.s / C.A * .5 + C.lx * .5 + .5) * W : NaN; Y[i] = (dot(C.y, w) / k * C.s * .5 + C.ly * .5 + .5) * H; Z[i] = 1 / k;
      let dx = dot(C.x, r), dy = dot(C.y, r); const l = Math.hypot(dx, dy) || 1;
      OX[i] = X[i] + dx / l * .0025 * H / 2; OY[i] = Y[i] + dy / l * .0025 * H / 2;
    }
    for (const ink of [0, 1]) { const px = ink ? OX : X, py = ink ? OY : Y;
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t], b = I[t + 1], c = I[t + 2], x0 = px[a], x1 = px[b], x2 = px[c]; if (!(x0 + x1 + x2 === x0 + x1 + x2)) continue;
        const y0 = py[a], y1 = py[b], y2 = py[c], area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (!area || (ink && area > 0)) continue;
        const l = Math.max(0, Math.ceil(Math.min(x0, x1, x2) - .5)), R = Math.min(W - 1, Math.floor(Math.max(x0, x1, x2) - .5)), T = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - .5)), B = Math.min(H - 1, Math.floor(Math.max(y0, y1, y2) - .5));
        for (let y = T; y <= B; y++) for (let x = l; x <= R; x++) {
          const u = ((x1 - x - .5) * (y2 - y - .5) - (x2 - x - .5) * (y1 - y - .5)) / area, v = ((x2 - x - .5) * (y0 - y - .5) - (x0 - x - .5) * (y2 - y - .5)) / area, w = 1 - u - v;
          if (u < 0 || v < 0 || w < 0) continue;
          const z = u * Z[a] + v * Z[b] + w * Z[c], q = y * W + x; if (z > depth[q]) { depth[q] = z; id[q] = t / 3; }
        }
      }
    }
    for (const t of id) if (t >= 0) hit[t] = 1;
  }
  return hit;
}
