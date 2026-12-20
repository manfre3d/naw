export type Vec3 = readonly [number, number, number];
// 4x4, by columns, as WebGL takes it.
export type Mat4 = readonly number[];

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normalize = (v: Vec3): Vec3 => {
  const length = Math.hypot(...v);
  return [v[0] / length, v[1] / length, v[2] / length];
};

// a + b * k, plus c * l.
export const along = (a: Vec3, b: Vec3, k: number, c: Vec3 = [0, 0, 0], l = 0): Vec3 =>
  [a[0] + b[0] * k + c[0] * l, a[1] + b[1] * k + c[1] * l, a[2] + b[2] * k + c[2] * l];

// The camera's axes on its circle: towards the eye, to the right, up.
export function orbit(azimuth: number, elevation: number): { back: Vec3; right: Vec3; up: Vec3 } {
  const back: Vec3 = [Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.cos(azimuth) * Math.cos(elevation)];
  const right: Vec3 = [Math.cos(azimuth), 0, -Math.sin(azimuth)];
  return { back, right, up: cross(back, right) };
}

export function viewProjection(fov: number, aspect: number, eye: Vec3, target: Vec3): Mat4 {
  const near = 0.05;
  const far = 120;
  const z = normalize(along(eye, target, -1));
  const x = normalize(cross([0, 1, 0], z));
  const y = cross(z, x);
  const sy = 1 / Math.tan(fov / 2);
  const sx = sy / aspect;
  const a = (far + near) / (near - far);
  const b = (2 * far * near) / (near - far);
  return [
    x[0] * sx, y[0] * sy, z[0] * a, -z[0],
    x[1] * sx, y[1] * sy, z[1] * a, -z[1],
    x[2] * sx, y[2] * sy, z[2] * a, -z[2],
    -dot(x, eye) * sx, -dot(y, eye) * sy, -dot(z, eye) * a + b, dot(z, eye),
  ];
}

// Moves the finished picture on the screen, in half widths and half heights, without turning the camera.
export const slide = (m: Mat4, x: number, y: number): Mat4 =>
  m.map((value, i) => (i % 4 === 0 ? value + x * m[i + 3] : i % 4 === 1 ? value + y * m[i + 2] : value));

// Scales, turns around the vertical, tilts in the screen's plane, then moves.
export function place(turn: number, scale: number, [x, y, z]: Vec3, tilt = 0): Mat4 {
  const c = Math.cos(turn) * scale;
  const s = Math.sin(turn) * scale;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  return [c * ct, scale * st, -s * ct, 0, -c * st, scale * ct, s * st, 0, s, 0, c, 0, x, y, z, 1];
}

export const transform = (m: Mat4, [x, y, z]: Vec3): Vec3 =>
  [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];

// Where a point falls on the screen, -1..1; null when it is behind the camera.
export function project(m: Mat4, p: Vec3): [number, number] | null {
  const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
  if (w <= 0) return null;
  const [x, y] = transform(m, p);
  return [x / w, y / w];
}
