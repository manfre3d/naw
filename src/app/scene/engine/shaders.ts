// Every surface is drawn as in a printed comic: flat colour in two tones, the
// half tones as dots (halftone), an ink outline from a second pass that pushes
// the back faces outwards by uOutline. uNight goes from 0 (day) to 1 (night).

const COMMON = `#version 300 es
precision highp float;
precision highp int;

const vec3 INK = vec3(.055, .06, .11);

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
mat2 rotation(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
`;

const VERTEX = `${COMMON}
uniform mat4 uView;
uniform float uOutline, uInverseAspect;

// Moves a vertex outwards on screen, by a constant width.
vec4 outlined(vec4 clip, vec3 further, float width, float bias) {
  vec4 to = uView * vec4(further, 1.);
  vec2 direction = normalize(to.xy / to.w - clip.xy / clip.w + 1e-6);
  clip.xy += direction * width * clip.w * vec2(uInverseAspect, 1.);
  clip.z += bias * clip.w;
  return clip;
}
// A corner of a quad made of two triangles.
vec2 quadCorner(int k) {
  return vec2(k == 1 || k == 2 || k == 4 ? 1. : -1., k == 2 || k == 4 || k == 5 ? 1. : -1.);
}
// A corner of a triangle strip, 0..1.
vec2 stripCorner() { return vec2(gl_VertexID & 1, gl_VertexID >> 1); }
`;

const FRAGMENT = `${COMMON}
uniform float uDot, uNight, uOutline;
uniform vec3 uEye;
out vec4 color;

// 1 inside the dots of a tilted grid; the darker the value, the larger the dots.
float halftone(float value, vec2 at) {
  vec2 q = mat2(.8, .6, -.6, .8) * at / uDot;
  q = fract(q) - .5;
  float radius = sqrt(clamp(1. - value, 0., 1.)) * .72;
  return smoothstep(radius + .09, radius - .09, length(q));
}
vec3 haze() { return mix(vec3(.80, .95, .97), vec3(.10, .27, .42), uNight); }
`;

// The figure, the scaffold and the block of Rome: a painted texture, lit in two tones.
export const MODEL = {
  vertex: `${VERTEX}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv;
uniform mat4 uModel;
out vec3 normal, world, local;
centroid out vec2 uv;

void main() {
  local = aPosition / 32000.;
  uv = aUv;
  world = (uModel * vec4(local, 1.)).xyz;
  normal = normalize((uModel * vec4(aNormal, 0.)).xyz);
  vec4 clip = uView * vec4(world, 1.);
  if (uOutline > 0.) clip = outlined(clip, world + normal * .03, uOutline, .0004);
  gl_Position = clip;
}`,
  fragment: `${FRAGMENT}
in vec3 normal, world, local;
centroid in vec2 uv;
uniform sampler2D uTexture;
// uFigure: 1 for the subject, softer light on the head. uHaze: how much the distance fades it (Rome).
uniform float uFigure, uHaze;

// The outline would draw stray lines over the eyes and the mouth.
bool onFace(vec3 p) {
  return p.x > -.062 && p.x < .078 && abs(p.y - .720) < .100 && p.z > -.155
    || p.x > -.095 && p.x < .0 && abs(p.y - .735) < .035 && p.z > -.085;
}

vec3 atNight(vec3 lit, vec3 paint, vec3 n, float head) {
  float grey = dot(paint, vec3(.33));
  if (uHaze > 0.) {
    float windows = (1. - smoothstep(.10, .22, grey)) * step(local.y, .1);
    vec3 c = lit * vec3(.34, .42, .72) + vec3(.0, .015, .05);
    c = mix(c, vec3(1., .78, .32), windows * .75);
    return c + vec3(.55, .34, .10) * smoothstep(.1, -.3, local.y) * .35 * paint;
  }
  float rim = smoothstep(.60, .66, 1. - max(dot(n, normalize(uEye - world)), 0.));
  float fromCity = smoothstep(-.1, .5, dot(n, normalize(vec3(-.8, -.25, -.1))));
  vec3 c = lit * vec3(.62, .66, .86) + vec3(.0, .015, .04);
  c = mix(c, vec3(1., .80, .42) * (.45 + .6 * grey), rim * fromCity * .85);
  return mix(c, lit * vec3(.95, .86, .80), head * .55);
}

void main() {
  float far = uHaze * smoothstep(12., 42., distance(world, uEye));
  if (uOutline > 0.) {
    if (gl_FrontFacing || uFigure > .5 && onFace(local)) discard;
    color = vec4(mix(INK, haze(), far), 1.);
    return;
  }
  vec3 n = normalize(normal);
  float head = uFigure * smoothstep(.43, .50, local.y);

  vec3 paint = pow(texture(uTexture, uv, -.9).rgb, vec3(mix(.90, .86, uFigure)));
  paint = clamp(mix(vec3(dot(paint, vec3(.33))), paint, mix(1.22, 1.12, head)), 0., 1.);

  float light = dot(n, normalize(vec3(-.50, .72, .55))) * .5 + .5;
  vec3 shade = paint * mix(vec3(.50, .48, .60), vec3(.72, .64, .74), head);
  float dots = halftone(smoothstep(.18, .58, light), gl_FragCoord.xy) * (1. - head);
  vec3 c = mix(mix(paint, shade, max(dots * .85, head * .55)), paint, smoothstep(.40, .43, light));
  c = mix(c, min(paint * 1.12 + .03, 1.), smoothstep(.86, .88, light) * (1. - head * .6));

  c = mix(c, atNight(c, paint, n, head), uNight);
  color = vec4(mix(c, haze(), far), 1.);
}`,
};

// Instances of one cloud: three near the beam, the others crossing the sky.
export const CLOUD = {
  vertex: `${VERTEX}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
uniform float uTime, uPortrait;
out vec3 normal, world;

void main() {
  float i = float(gl_InstanceID);
  bool near = gl_InstanceID < 3;
  // xyz, size
  vec4 cloud;
  if (gl_InstanceID == 0) cloud = vec4(1.5 - uPortrait, -1.25 - uPortrait * .2, -.7, .62);
  else if (gl_InstanceID == 1) cloud = vec4(-1.35, -1.75, .1, .50);
  else if (gl_InstanceID == 2) cloud = vec4(4.3, 2.0, -6.0, 1.15);
  else cloud = vec4((hash(i * 5.1) - .5) * 44., 2.6 + hash(i * 2.3) * 6.5, -22. - hash(i * 8.7) * 14., 1.6 + hash(i * 3.3) * 1.9);
  cloud.x = near
    ? cloud.x + sin(uTime * .16 + i * 2.) * .16
    : mod(cloud.x + uTime * (.22 + hash(i * 7.) * .25) + 24., 48.) - 24.;
  cloud.y += sin(uTime * .35 + i * 1.7) * .05 * cloud.w;

  float mirror = mod(i, 2.) * 2. - 1.;
  mat2 turn = rotation(sin(i * 2.1) * .35);
  vec3 p = aPosition / 32000.;
  normal = aNormal;
  p.x *= mirror;
  normal.x *= mirror;
  p.xz = turn * p.xz;
  normal.xz = turn * normal.xz;
  world = p * cloud.w + cloud.xyz;
  vec4 clip = uView * vec4(world, 1.);
  if (uOutline > 0.) clip = outlined(clip, world + normal * .03, uOutline, .0004);
  gl_Position = clip;
}`,
  fragment: `${FRAGMENT}
in vec3 normal, world;

void main() {
  float far = smoothstep(14., 50., -world.z) * .45;
  if (uOutline > 0.) {
    color = vec4(mix(vec3(.055, .07, .16), haze(), far), 1.);
    return;
  }
  float light = dot(normalize(normal), normalize(vec3(-.45, .8, .35))) * .5 + .5;
  vec3 lit = mix(vec3(1.), vec3(.36, .50, .70), uNight);
  vec3 shade = mix(vec3(.52, .82, .95), vec3(.13, .24, .44), uNight);
  vec3 c = mix(lit, shade, halftone(smoothstep(.06, .52, light), gl_FragCoord.xy) * step(light, .55));
  c = mix(shade, c, smoothstep(.15, .18, light));
  color = vec4(mix(c, haze(), far), 1.);
}`,
};

// Behind everything: the sky, its rays, the stars and the sun, by night the moon.
export const SKY = {
  vertex: `${VERTEX}
out vec2 screen;
void main() {
  screen = stripCorner() * 2. - 1.;
  gl_Position = vec4(screen, .9999, 1.);
}`,
  fragment: `${FRAGMENT}
in vec2 screen;
uniform float uAspect, uTime, uHorizon;
uniform vec2 uSun;

void main() {
  float height = (screen.y - uHorizon) / max(.4, 1. - uHorizon);
  vec3 top = mix(vec3(.10, .60, .90), vec3(.035, .07, .19), uNight);
  vec3 middle = mix(vec3(.36, .78, .95), vec3(.06, .16, .31), uNight);
  vec3 c = mix(middle, haze(), halftone(clamp(height * 1.9, 0., 1.), gl_FragCoord.xy));
  c = mix(c, top, halftone(clamp(1.45 - height * 1.35, 0., 1.), gl_FragCoord.xy) * step(.2, height));

  vec2 p = (screen - uSun) * vec2(uAspect, 1.);
  float r = length(p);
  float angle = atan(p.y, p.x) + uTime * .018;
  float ray = smoothstep(.49, .51, abs(fract(angle * 3.8197) - .5) * 2.) * smoothstep(2.6, .5, r);
  c = mix(c, mix(vec3(1., .97, .80), vec3(.12, .32, .46), uNight), ray * .42);

  float edge = fwidth(r);
  float radius = mix(.60, .44, uNight);
  vec3 disc = mix(vec3(1., .86, .20), vec3(1., .95, .74), uNight);
  vec3 discShade = mix(vec3(1., .62, .16), vec3(.86, .78, .56), uNight);
  disc = mix(disc, discShade, halftone(clamp((p.y + radius) / radius * 1.1, 0., 1.), gl_FragCoord.xy) * .9);
  c = mix(c, INK, smoothstep(radius + .014 + edge, radius + .014, r));
  c = mix(c, disc, smoothstep(radius + edge, radius, r));

  vec2 cell = screen * vec2(uAspect, 1.) * 13.;
  vec2 f = abs(fract(cell) - .5);
  float seed = hash(floor(cell) + 7.);
  float star = step(.86, seed)
    * smoothstep(.10, .06, (f.x + f.y) * .6 + .02 * sin(uTime * 2. + seed * 90.))
    * step(radius + .05, r) * smoothstep(.1, .4, height);
  color = vec4(mix(c, vec3(1., .95, .75), star * uNight), 1.);
}`,
};

// A grid of houses, four walls and a roof each, except where the block of Rome stands.
export const HOUSES = {
  vertex: `${VERTEX}
uniform float uGrid, uGround;
// Centre and half size of the block of Rome, on the ground.
uniform vec4 uClearing;
out vec2 uv;
out vec3 world;
flat out float seed, side, wallHeight, halfWidth;

const float CELL = 2.05;

void main() {
  int face = gl_VertexID / 6, k = gl_VertexID % 6;
  vec2 corner = quadCorner(k);
  int grid = int(uGrid);
  vec2 at = vec2(float(gl_InstanceID % grid), float(gl_InstanceID / grid)) - uGrid * .5;
  seed = hash(at + 3.);
  float seed2 = hash(at + 17.), seed3 = hash(at + 31.);
  halfWidth = CELL * (.30 + .13 * seed2);
  wallHeight = .8 + seed3 * 1.1;
  vec2 centre = at * CELL + vec2((seed3 - .5) * .5, -18. + (seed2 - .5) * .4);
  side = float(face);

  vec3 d;
  if (face < 4) {
    uv = vec2(corner.x, (corner.y * .5 + .5) * wallHeight);
    d = vec3(corner.x * halfWidth, uv.y, halfWidth);
  } else if (k >= 2) {
    uv = vec2(0., 1.);
    d = vec3(0., wallHeight + halfWidth * .5, 0.);
  } else {
    uv = vec2(k == 1 ? 1. : -1., 0.);
    d = vec3(uv.x * halfWidth * 1.13, wallHeight, halfWidth * 1.13);
  }
  int quarter = face % 4;
  vec3 p = quarter == 0 ? d : quarter == 1 ? vec3(d.z, d.y, -d.x) : quarter == 2 ? vec3(-d.x, d.y, -d.z) : vec3(-d.z, d.y, d.x);
  p.xz = rotation(hash(seed * 5.) * .5 - .25) * p.xz;
  vec2 q = (centre - uClearing.xy) / uClearing.zw;
  if (dot(q, q) < 1. || seed3 < .10) p = vec3(0.);
  world = p + vec3(centre.x, uGround, centre.y);
  gl_Position = uView * vec4(world, 1.);
}`,
  fragment: `${FRAGMENT}
in vec2 uv;
in vec3 world;
flat in float seed, side, wallHeight, halfWidth;

const vec3 PLASTER[5] = vec3[5](vec3(.98, .80, .52), vec3(.95, .66, .42), vec3(.98, .88, .70), vec3(.93, .58, .36), vec3(1., .93, .80));

vec3 wall(float light) {
  vec3 base = PLASTER[int(seed * 4.99)];
  vec3 c = mix(base * vec3(.60, .50, .62), base, light);
  c = mix(c, c * mix(vec3(.50, .62, .98), vec3(.6, .65, .9), uNight), uNight * .62);
  vec2 q = vec2(uv.x * halfWidth * 3., uv.y * 2.2 + .1);
  vec2 f = abs(fract(q) - .5), a = fwidth(q);
  float window = smoothstep(.17 + a.x, .17 - a.x, f.x) * smoothstep(.27 + a.y, .27 - a.y, f.y);
  vec3 lamp = mix(vec3(.08, .08, .16), vec3(1., .82, .36), step(.45, hash(floor(q) + seed * 90.)));
  return mix(c, mix(vec3(.22, .16, .16), lamp, uNight), window * smoothstep(1.2, .5, a.y));
}

vec3 roof(float light) {
  vec3 base = mix(vec3(.86, .36, .20), vec3(.78, .28, .16), seed);
  vec3 c = mix(base * vec3(.66, .56, .72), base, light);
  float row = uv.y * 9.;
  c *= 1. - .16 * step(.72, fract(row)) * smoothstep(.8, .3, fwidth(row));
  return mix(c, c * vec3(.40, .50, .88), uNight * .8);
}

void main() {
  float quarter = mod(side, 4.);
  float light = quarter < .5 ? .8 : quarter < 1.5 ? .0 : quarter < 2.5 ? .35 : 1.;
  bool isRoof = side > 3.5;
  vec3 c = isRoof ? roof(light) : wall(light);
  float edgeX = (1. - abs(uv.x) - (isRoof ? uv.y : 0.)) / fwidth(uv.x);
  float edgeY = isRoof ? uv.y / fwidth(uv.y) : 9.;
  c = mix(c, vec3(.10, .07, .10), smoothstep(1.5, .5, min(edgeX, edgeY)) * .85);
  color = vec4(mix(c, haze(), smoothstep(10., 38., distance(world, uEye)) * .96), 1.);
}`,
};

export const GROUND = {
  vertex: `${VERTEX}
uniform float uGround;
out vec3 world;
void main() {
  vec2 c = stripCorner() * 2. - 1.;
  world = vec3(c.x * 90., uGround, c.y * 90. - 20.);
  gl_Position = uView * vec4(world, 1.);
}`,
  fragment: `${FRAGMENT}
in vec3 world;

void main() {
  vec2 p = world.xz * 1.4;
  // Tree crowns: how far inside the nearest one.
  float crown = -9.;
  for (int a = 0; a < 4; a++) {
    vec2 j = floor(p) + vec2(a & 1, a >> 1);
    vec2 r = p - j - vec2(hash(j), hash(j + 9.)) * .6;
    crown = max(crown, .30 + hash(j + 4.) * .26 - length(r) - .035 * sin(atan(r.y, r.x) * 7. + hash(j) * 6.));
  }
  float a = fwidth(crown);
  vec3 leaves = mix(vec3(.16, .40, .16), vec3(.36, .62, .24), halftone(clamp(crown * 3.4, 0., 1.), gl_FragCoord.xy * .8));
  vec3 c = mix(vec3(.90, .78, .56), vec3(.10, .12, .08), smoothstep(-.045 - a, -.045, crown) * .9);
  c = mix(c, leaves, smoothstep(-a, 0., crown));
  c = mix(c, c * vec3(.22, .32, .62), uNight);
  color = vec4(mix(c, haze(), smoothstep(10., 38., distance(world, uEye)) * .96), 1.);
}`,
};

// The steel beam: three boxes (two flanges and the web between them), rust and bolts.
export const BEAM = {
  vertex: `${VERTEX}
uniform mat4 uModel;
out vec3 normal;
out vec2 uv;
flat out float part;

void main() {
  int face = gl_VertexID / 6;
  vec2 c = quadCorner(gl_VertexID % 6);
  vec3 d = face == 0 ? vec3(c.x, 1., -c.y) : face == 1 ? vec3(c.x, -1., c.y) : face == 2 ? vec3(c, 1.)
    : face == 3 ? vec3(-c.x, c.y, -1.) : face == 4 ? vec3(1., c.y, -c.x) : vec3(-1., c.y, c.x);
  vec3 n = face == 0 ? vec3(0, 1, 0) : face == 1 ? vec3(0, -1, 0) : face == 2 ? vec3(0, 0, 1)
    : face == 3 ? vec3(0, 0, -1) : face == 4 ? vec3(1, 0, 0) : vec3(-1, 0, 0);
  bool web = gl_InstanceID == 1;
  vec3 halfSize = web ? vec3(1.17, .125, .022) : vec3(1.2, .020, .155);
  vec3 centre = vec3(0., gl_InstanceID == 0 ? -.205 : web ? -.335 : -.465, -.155);
  part = float(gl_InstanceID);
  vec3 local = d * halfSize + centre;
  uv = face < 2 ? local.xz + vec2(0., .155) : face < 4 ? vec2(local.x, local.y + .335) : vec2(local.z * .1 + 9., local.y);
  normal = normalize((uModel * vec4(n, 0.)).xyz);
  vec4 clip = uView * vec4((uModel * vec4(local, 1.)).xyz, 1.);
  if (uOutline > 0.) clip = outlined(clip, (uModel * vec4(local + d * .02, 1.)).xyz, uOutline * 1.3, .0006);
  gl_Position = clip;
}`,
  fragment: `${FRAGMENT}
in vec3 normal;
in vec2 uv;
flat in float part;

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float layered(vec2 p) {
  return noise(p) * .5 + noise(p * 2.1 + 7.) * .27 + noise(p * 4.3 + 3.) * .15 + noise(p * 9.1) * .08;
}

vec3 rust(vec2 p) {
  const float e = .015;
  float a = layered(p), b = layered(p * 1.7 + 20.);
  vec3 c = mix(vec3(.86, .34, .10), vec3(.96, .47, .13), smoothstep(.54 - e, .54 + e, a));
  c = mix(c, vec3(.60, .20, .09), smoothstep(.50 + e, .50 - e, b) * .9);
  c = mix(c, vec3(.36, .13, .09), smoothstep(.37 + e, .37 - e, b));
  return mix(c, vec3(.60, .50, .42), smoothstep(.69 - e, .69 + e, layered(p * .8 + 50.)));
}

// Bolts and a joint near each end, and the shadow of the flange above.
vec3 webDetail(vec3 c) {
  const vec3 LINE = vec3(.10, .05, .06);
  vec2 r = vec2(abs(abs(abs(uv.x) - 1.02)) - .06, abs(mod(uv.y + .035, .07) - .035));
  float d = length(r), f = fwidth(d);
  if (abs(uv.y) < .10) {
    c = mix(c, LINE, smoothstep(.023 + f, .023, d));
    c = mix(c, vec3(.78, .30, .11), smoothstep(.016 + f, .016, d));
    c = mix(c, vec3(1., .66, .34), smoothstep(.006 + f, .006, length(r + vec2(.004, -.005))));
  }
  float joint = abs(abs(uv.x) - .91);
  c = mix(c, LINE, smoothstep(.006 + fwidth(joint), .006, joint));
  float shadow = halftone(smoothstep(.135, -.02, uv.y) + .12, gl_FragCoord.xy);
  return mix(c, c * vec3(.42, .34, .5), shadow * step(.02, uv.y));
}

void main() {
  if (uOutline > 0.) {
    color = vec4(INK, 1.);
    return;
  }
  vec3 c = rust(uv * vec2(7., 10.) + part * 5.);
  if (part == 1. && abs(normal.z) > .5) c = webDetail(c);
  if (normal.y < -.5) c *= vec3(.42, .36, .5);
  else if (normal.y > .5) c = min(c * 1.10, 1.);
  vec3 night = mix(c * vec3(.55, .56, .80), c * vec3(1.2, 1., .7), .25 * step(part, .5));
  color = vec4(mix(c, night, uNight), 1.);
}`,
};

// The name: the same letters in 18 layers, one behind the other, make the thickness.
export const SIGN = {
  vertex: `${VERTEX}
// Centre and size, then the depth of the front and of the whole.
uniform vec4 uBox;
uniform float uFront, uDepth;
out vec2 uv;
flat out float layer;

void main() {
  uv = stripCorner();
  layer = float(gl_InstanceID) / 17.;
  float behind = (layer - 1.) * uDepth;
  vec3 p = vec3(uBox.xy + (uv - .5) * uBox.zw, uFront + behind);
  p.y += behind * .12;
  gl_Position = uView * vec4(p, 1.);
}`,
  fragment: `${FRAGMENT}
in vec2 uv;
flat in float layer;
uniform sampler2D uTexture;

void main() {
  vec4 mask = texture(uTexture, vec2(uv.x, 1. - uv.y));
  if (mask.r + mask.g < .5) discard;
  if (layer < .99) {
    vec3 thickness = mix(vec3(.50, .04, .10), vec3(.36, .03, .12), uNight);
    color = vec4(mix(thickness, INK, step(layer, .06)), 1.);
    return;
  }
  float dots = halftone(clamp(fract(uv.y * 2.1) * 1.5 - .15, 0., 1.), gl_FragCoord.xy);
  vec3 day = mix(vec3(1., .97, .90), vec3(1., .87, .22), dots);
  vec3 night = mix(vec3(1., .96, .74), vec3(1., .80, .30), dots);
  color = vec4(mix(INK, mix(day, night, uNight), smoothstep(.45, .6, mask.g)), 1.);
}`,
};

// A line of constant width on screen, between two points.
export const CABLE = {
  vertex: `${VERTEX}
uniform vec3 uFrom, uTo;
uniform float uWidth;

void main() {
  vec4 a = uView * vec4(uFrom, 1.), b = uView * vec4(uTo, 1.);
  vec2 d = normalize((b.xy / max(b.w, .1) - a.xy / a.w) * vec2(1. / uInverseAspect, 1.));
  vec4 clip = gl_VertexID > 1 ? b : a;
  clip.xy += vec2(-d.y * uInverseAspect, d.x) * uWidth * (float(gl_VertexID & 1) * 2. - 1.) * clip.w;
  gl_Position = clip;
}`,
  fragment: `${FRAGMENT}
void main() { color = vec4(INK, 1.); }`,
};
