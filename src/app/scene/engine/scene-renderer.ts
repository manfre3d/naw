import type { Mesh } from '../mesh';
import { Framing, isPortrait } from './framings';
import { Model, Program, Uniforms, uploadMesh, uploadTexture } from './gl';
import { Mat4, Vec3, along, orbit, place, project, transform, viewProjection } from './matrix';
import { BEAM, CABLE, CLOUD, GROUND, HOUSES, MODEL, SIGN, SKY } from './shaders';

export interface Surface {
  mesh: Mesh;
  texture: TexImageSource;
}

export interface SceneAssets {
  figure: Surface;
  radio: Surface;
  note: Surface;
  rome: Surface;
  cloud: Mesh;
  sign: TexImageSource;
}

export interface Frame {
  // The drawing buffer, in pixels.
  width: number;
  height: number;
  camera: Framing;
  // Seconds of animation.
  time: number;
  // 0 day, 1 night.
  night: number;
  // Size of the sign, 0 hidden.
  sign: number;
  // The vertigo after a tap: 1 at once, then down to 0.
  kick: number;
  // Where the pointer is, -1..1, y upwards.
  pointer: readonly [number, number];
  // How much the camera sways and follows the pointer.
  looseness: number;
  // The size of the radio's notes: 0 silent, 1 playing.
  music: number;
}

// Where the radio is on the screen, -1..1, and half its height there.
export interface RadioMark {
  x: number;
  y: number;
  half: [number, number];
}

interface Layout {
  ground: number;
  sun: Vec3;
  sign: { x: number; y: number; z: number; width: number; height: number; scale: number };
  scaffold: Vec3;
  rome: { x: number; z: number; scale: number };
  clouds: number;
  outline: number;
  dotsPerHeight: number;
}

const UNIT = { figure: 0, scaffold: 1, sign: 2, rome: 3, radio: 4, note: 5 } as const;
// On the beam beside the subject, in the seat's own space: the beam's top is at -0.185.
const RADIO = { at: [0.45, -0.185 + 0.13, -0.12] as Vec3, scale: 0.13, turn: -0.35 };
// They rise from the top of the radio one after the other, sway, and pop in and out.
const NOTES = { count: 3, seconds: 3.2, rise: 0.42, scale: 0.045 };
const GRID = 34;
const ROME_TURN = -1.15;
const CABLE_TOP: Vec3 = [0, 5.2, -0.2];
const CABLE_ENDS: Vec3[] = [[-1.1, -0.19, -0.155], [1.1, -0.19, -0.155]];

function layout(aspect: number): Layout {
  if (isPortrait({ width: aspect, height: 1 })) {
    return {
      ground: -8.6,
      sun: [0.9, 3.2, -16],
      // A short screen overlaps the name and the head a little more.
      sign: { x: -0.02, y: 1.05 - 0.09 * clamp((aspect - 0.47) / 0.08), z: -1.5, width: 1.66, height: 1.1, scale: 0.92 },
      scaffold: [0, 0, 0],
      rome: { x: -1.2, z: -13.5, scale: 10.5 },
      clouds: 9,
      outline: 0.0042,
      dotsPerHeight: 170,
    };
  }
  const narrow = Math.min(1, aspect / 1.6);
  const x = -1.96 * narrow + 0.06 * (1 - narrow);
  return {
    ground: -8.4,
    sun: [3.1, 2.2, -16],
    sign: { x, y: 0.47 + (1 - narrow) * 0.5, z: -2.5, width: 2.62 * narrow, height: 1.72 * narrow, scale: 1.95 },
    scaffold: [x, -0.78, -2.5],
    rome: { x: 4.7, z: -15.5, scale: 13.5 },
    clouds: 13,
    outline: 0.0046,
    dotsPerHeight: 150,
  };
}

const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v));

// Draws one frame of the scene; what moves and when is the engine's business.
export class SceneRenderer {
  private readonly sky: Program;
  private readonly ground: Program;
  private readonly houses: Program;
  private readonly model: Program;
  private readonly clouds: Program;
  private readonly beam: Program;
  private readonly sign: Program;
  private readonly cable: Program;

  private readonly figure: Model;
  private readonly radio: Model;
  private readonly note: Model;
  private readonly rome: Model;
  private readonly cloud: Model;
  private scaffold: Model | null = null;
  // For the shaders that make their own vertices.
  private readonly empty: WebGLVertexArrayObject;

  constructor(private readonly gl: WebGL2RenderingContext, assets: SceneAssets) {
    this.sky = new Program(gl, SKY);
    this.ground = new Program(gl, GROUND);
    this.houses = new Program(gl, HOUSES);
    this.model = new Program(gl, MODEL);
    this.clouds = new Program(gl, CLOUD);
    this.beam = new Program(gl, BEAM);
    this.sign = new Program(gl, SIGN);
    this.cable = new Program(gl, CABLE);
    this.empty = gl.createVertexArray()!;
    this.figure = uploadMesh(gl, assets.figure.mesh);
    this.radio = uploadMesh(gl, assets.radio.mesh);
    this.note = uploadMesh(gl, assets.note.mesh);
    this.rome = uploadMesh(gl, assets.rome.mesh);
    this.cloud = uploadMesh(gl, assets.cloud);
    uploadTexture(gl, UNIT.figure, assets.figure.texture);
    uploadTexture(gl, UNIT.radio, assets.radio.texture);
    uploadTexture(gl, UNIT.note, assets.note.texture);
    uploadTexture(gl, UNIT.rome, assets.rome.texture);
    uploadTexture(gl, UNIT.sign, assets.sign);
    for (const p of [this.sky, this.ground, this.houses, this.model, this.clouds, this.beam, this.sign, this.cable]) p.check();
  }

  // Only the wide framing has it.
  addScaffold({ mesh, texture }: Surface): void {
    this.scaffold = uploadMesh(this.gl, mesh);
    uploadTexture(this.gl, UNIT.scaffold, texture);
  }

  draw(frame: Frame): RadioMark | null {
    const { gl } = this;
    const { width, height, time, night } = frame;
    const aspect = width / height;
    const l = layout(aspect);
    const { view, eye, horizon } = this.camera(frame, aspect);
    const common: Uniforms = {
      uView: view,
      uEye: eye,
      uNight: night,
      uDot: Math.max(4, height / l.dotsPerHeight),
      uInverseAspect: 1 / aspect,
      uOutline: 0,
    };

    gl.viewport(0, 0, width, height);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.depthMask(false);
    this.sky.use();
    this.sky.set({ ...common, uAspect: aspect, uTime: time, uHorizon: horizon, uSun: project(view, l.sun) ?? [9, 9] });
    this.drawBare(gl.TRIANGLE_STRIP, 4);
    gl.depthMask(true);

    this.ground.use();
    this.ground.set({ ...common, uGround: l.ground });
    this.drawBare(gl.TRIANGLE_STRIP, 4);

    const { rome } = l;
    this.houses.use();
    this.houses.set({ ...common, uGrid: GRID, uGround: l.ground, uClearing: [rome.x, rome.z, rome.scale * 0.97, rome.scale * 0.93] });
    this.drawBare(gl.TRIANGLES, 48, GRID * GRID);

    this.model.use();
    this.model.set({ ...common, uFigure: 0, uHaze: 0 });
    if (this.scaffold && !isPortrait(frame)) {
      const [x, y, z] = l.scaffold;
      const { scale } = l.sign;
      this.model.setTexture('uTexture', UNIT.scaffold);
      this.model.set({ uModel: place(0, scale, [x, y, z]) });
      this.drawInked(this.model, this.scaffold, l.outline * 0.62);
      this.model.set({ uModel: place(0, scale, [x, y - 1.235 * scale, z]) });
      this.drawInked(this.model, this.scaffold, l.outline * 0.5);
    }
    this.model.setTexture('uTexture', UNIT.rome);
    this.model.set({ uHaze: 0.62, uModel: place(ROME_TURN, rome.scale, [rome.x, l.ground + 0.34 * rome.scale, rome.z]) });
    this.drawInked(this.model, this.rome, l.outline * 0.42);

    if (frame.sign) {
      const { x, y, z, width: w, height: h, scale } = l.sign;
      this.sign.use();
      this.sign.setTexture('uTexture', UNIT.sign);
      this.sign.set({ ...common, uBox: [x, y, w * frame.sign, h * frame.sign], uFront: z + 0.5 * scale, uDepth: 0.15 * scale });
      this.drawBare(gl.TRIANGLE_STRIP, 4, 18);
    }

    this.clouds.use();
    this.clouds.set({ ...common, uTime: time, uPortrait: isPortrait(frame) ? 1 : 0 });
    this.drawInked(this.clouds, this.cloud, l.outline, l.clouds);

    return this.drawSeat(frame, common, l.outline, view);
  }

  // The subject and the beam swing together from the two cables.
  private drawSeat({ time, kick, pointer, music }: Frame, common: Uniforms, outline: number, view: Mat4): RadioMark | null {
    const { gl } = this;
    const turn = Math.sin(time * 0.37) * 0.035 + pointer[0] * 0.05;
    const tilt = -0.085 + Math.sin(time * 0.52) * 0.016 + vertigo(kick) * 0.05;
    const seat = place(turn, 1, [Math.sin(time * 0.52) * 0.02, Math.sin(time * 0.8) * 0.008, 0], tilt);

    this.model.use();
    this.model.setTexture('uTexture', UNIT.figure);
    this.model.set({ ...common, uFigure: 1, uHaze: 0, uModel: seat.map((v, i) => (i < 12 ? v * 0.63 : v)) });
    this.drawInked(this.model, this.figure, outline);

    this.model.setTexture('uTexture', UNIT.radio);
    this.model.set({ uFigure: 0, uModel: place(turn + RADIO.turn, RADIO.scale, transform(seat, RADIO.at), tilt) });
    this.drawInked(this.model, this.radio, outline);
    const [x, y, z] = RADIO.at;
    if (music > 0) this.drawNotes(transform(seat, [x, y + RADIO.scale, z]), time, music, turn, outline);

    this.beam.use();
    this.beam.set({ ...common, uModel: seat });
    this.drawBare(gl.TRIANGLES, 36, 3);
    this.inked(this.beam, outline, () => this.drawBare(gl.TRIANGLES, 36, 3));

    this.cable.use();
    for (const end of CABLE_ENDS) {
      this.cable.set({ ...common, uFrom: transform(seat, end), uTo: CABLE_TOP, uWidth: 0.003 });
      this.drawBare(gl.TRIANGLE_STRIP, 4);
    }

    const middle = project(view, transform(seat, RADIO.at));
    const top = project(view, transform(seat, [x, y + RADIO.scale, z]));
    return middle && top ? { x: middle[0], y: middle[1], half: [top[0] - middle[0], top[1] - middle[1]] } : null;
  }

  private drawNotes(from: Vec3, time: number, music: number, turn: number, outline: number): void {
    this.model.setTexture('uTexture', UNIT.note);
    for (let i = 0; i < NOTES.count; i++) {
      const p = (time / NOTES.seconds + i / NOTES.count) % 1;
      const pop = Math.min(1, p / 0.15, (1 - p) / 0.25);
      const size = NOTES.scale * music * Math.sin((pop * Math.PI) / 2);
      if (size <= 0) continue;
      const at: Vec3 = [from[0] + (i - 1) * 0.035 + Math.sin(p * 5 + i * 2) * 0.05, from[1] + size + p * NOTES.rise, from[2]];
      this.model.set({ uModel: place(turn + Math.sin(time * 2 + i) * 0.4, size, at, Math.sin(time * 3 + i * 2) * 0.25) });
      this.drawInked(this.model, this.note, outline * 0.8);
    }
  }

  private camera({ camera, time, kick, pointer, looseness }: Frame, aspect: number): { view: Mat4; eye: Vec3; horizon: number } {
    const [azimuth0, elevation0, distance0, x, y, z, shiftX, shiftY, fov0] = camera;
    // The kick opens the field of view and moves nearer: the subject keeps its size, Rome falls away.
    const fov = fov0 + vertigo(kick) * 0.55;
    const distance = (distance0 * Math.tan(fov0 / 2)) / Math.tan(fov / 2);
    const azimuth = azimuth0 + (pointer[0] * 0.2 + Math.sin(time * 0.23) * 0.035) * looseness;
    const elevation = elevation0 + (-pointer[1] * 0.09 + Math.sin(time * 0.31) * 0.02) * looseness;
    const { back, right, up } = orbit(azimuth, elevation);
    const halfHeight = distance * Math.tan(fov / 2);
    const target = along([x, y, z], right, shiftX * aspect * halfHeight, up, shiftY * halfHeight);
    const eye = along(target, back, distance);
    return {
      view: viewProjection(fov, aspect, eye, target),
      eye,
      horizon: clamp(Math.tan(elevation) / Math.tan(fov / 2), -3, 3),
    };
  }

  private drawBare(mode: number, vertices: number, instances = 1): void {
    this.gl.bindVertexArray(this.empty);
    this.gl.drawArraysInstanced(mode, 0, vertices, instances);
  }

  private drawInked(program: Program, { vao, count, type }: Model, outline: number, instances = 1): void {
    const { gl } = this;
    const draw = () => {
      gl.bindVertexArray(vao);
      gl.drawElementsInstanced(gl.TRIANGLES, count, type, 0, instances);
    };
    draw();
    this.inked(program, outline, draw);
  }

  // The second pass of an outlined surface: its back faces, pushed outwards.
  private inked(program: Program, outline: number, draw: () => void): void {
    const { gl } = this;
    program.set({ uOutline: outline });
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.FRONT);
    draw();
    gl.disable(gl.CULL_FACE);
    program.set({ uOutline: 0 });
  }
}

const vertigo = (kick: number) => Math.sin((Math.min(1, kick) * Math.PI) / 2);
