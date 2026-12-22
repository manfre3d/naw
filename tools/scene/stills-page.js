// The page side of stills.mjs: draws the scene with the site's own renderer, at twice
// the size, and returns a PNG. Bundled by stills.mjs, which opens it on the built site.
import { loadMesh } from '../../src/app/scene/mesh';
import { framing } from '../../src/app/scene/engine/framings';
import { place } from '../../src/app/scene/engine/matrix';
import { SceneRenderer } from '../../src/app/scene/engine/scene-renderer';
import { drawSign } from '../../src/app/scene/engine/sign-texture';

const ASSETS = '/assets/scene/';
const mesh = (name) => loadMesh(`${ASSETS}${name}.bin`);
const texture = async (name) => createImageBitmap(await (await fetch(`${ASSETS}${name}.webp`)).blob());

// `window` is the size, in CSS pixels, whose framing is used; `shiftX` replaces the framing's own.
window.still = async ({ width, height, view, window: [w, h], shiftX, night = 0, sign = 0, looseness = 0 }) => {
  const { gl, canvas, renderer } = await open(width, height, false);
  const camera = framing(view, { width: w, height: h }).map((v, i) => (i === 6 && shiftX !== undefined ? shiftX : v));
  renderer.draw({ width: canvas.width, height: canvas.height, camera, time: 12, night, sign, kick: 0, pointer: [0, 0], looseness, music: 0 });
  return picture(gl, canvas, width, height);
};

// The subject alone, upright, on a transparent ground.
window.cutout = async ({ width, height, camera }) => {
  const { gl, canvas, renderer } = await open(width, height, true);
  const { view, eye } = renderer.camera({ camera, time: 12, kick: 0, pointer: [0, 0], looseness: 0 }, width / height);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0.06, 0.07, 0.12, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const { model, figure } = renderer;
  model.use();
  model.setTexture('uTexture', 0);
  model.set({
    uView: view, uEye: eye, uNight: 0, uDot: Math.max(4, canvas.height / 150), uInverseAspect: height / width, uOutline: 0,
    uFigure: 1, uHaze: 0, uModel: place(0, 1, [0, 0, 0], 0).map((v, i) => (i < 12 ? v * 0.63 : v)),
  });
  renderer.drawInked(model, figure, 0.0046);
  return picture(gl, canvas, width, height);
};

async function open(width, height, alpha) {
  const canvas = Object.assign(document.createElement('canvas'), { width: width * 2, height: height * 2 });
  const gl = canvas.getContext('webgl2', { antialias: true, alpha, premultipliedAlpha: false, preserveDrawingBuffer: true });
  const renderer = new SceneRenderer(gl, {
    figure: { mesh: await mesh('figure'), texture: await texture('figure') },
    radio: { mesh: await mesh('radio'), texture: await texture('radio') },
    note: { mesh: await mesh('note'), texture: await texture('note') },
    rome: { mesh: await mesh('rome'), texture: await texture('rome') },
    cloud: await mesh('cloud'),
    sign: await drawSign('Manfredi Piraino'),
  });
  renderer.addScaffold({ mesh: await mesh('scaffold'), texture: await texture('scaffold') });
  return { gl, canvas, renderer };
}

function picture(gl, source, width, height) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const pen = canvas.getContext('2d');
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(source, 0, 0, width, height);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return canvas.toDataURL('image/png').split(',')[1];
}
