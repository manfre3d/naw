import type { SceneView } from '../scene-state.service';
import { framing, isPortrait } from './framings';
import { along, orbit, project, slide, viewProjection } from './matrix';

const VIEWS: SceneView[] = ['home', 'projects', 'contacts'];
const WIDE = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const SHIFT_X = 6;
const DISTANCE = 2;

// Where the point the camera circles falls, in CSS pixels.
function target(view: SceneView, { width, height }: { width: number; height: number }): [number, number] {
  const [azimuth, elevation, distance, x, y, z, shiftX, shiftY, fov, lensX, lensY] = framing(view, { width, height });
  const { back, right, up } = orbit(azimuth, elevation);
  const half = distance * Math.tan(fov / 2);
  const centre = along([x, y, z], right, shiftX * (width / height) * half, up, shiftY * half);
  const camera = slide(viewProjection(fov, width / height, along(centre, back, distance), centre), lensX, lensY);
  const [sx, sy] = project(camera, [x, y, z])!;
  return [((sx + 1) / 2) * width, ((1 - sy) / 2) * height];
}

describe('framings', () => {
  it('turns portrait below a ratio of 0.85', () => {
    expect(isPortrait({ width: 849, height: 1000 })).toBeTrue();
    expect(isPortrait({ width: 850, height: 1000 })).toBeFalse();
  });

  it('gives each view its own camera', () => {
    for (const viewport of [WIDE, PHONE]) {
      expect(new Set(VIEWS.map((v) => framing(v, viewport).join())).size).toBe(VIEWS.length);
    }
  });

  it('keeps the subject on the right on wide screens, in the middle on portrait', () => {
    for (const view of ['home', 'contacts'] as const) {
      expect(framing(view, WIDE)[SHIFT_X]).toBeLessThanOrEqual(-0.4);
      expect(framing(view, PHONE)[SHIFT_X]).toBe(0);
    }
  });

  it('centres the subject in the panel Projects leaves open', () => {
    for (const viewport of [WIDE, { width: 1920, height: 1080 }, { width: 1280, height: 720 }]) {
      const [x, y] = target('projects', viewport);
      expect(x).toBeCloseTo(32 + 330 / 2);
      expect(y).toBeCloseTo((92 + viewport.height - 32) / 2);
    }
    const [x, y] = target('projects', PHONE);
    expect(x).toBeGreaterThan(PHONE.width / 2);
    expect(y).toBeLessThan(8 + 304);
  });

  it('steps back on Profile where the bars and the sheet leave less height, or the screen less width', () => {
    const distance = (width: number, height: number) => framing('home', { width, height })[DISTANCE];
    expect(distance(360, 640)).toBeGreaterThan(distance(390, 844));
    expect(distance(320, 568)).toBeGreaterThan(distance(360, 640));
    expect(distance(344, 882)).toBeGreaterThan(distance(390, 844));
    expect(distance(768, 1024)).toBeLessThan(distance(390, 844));
  });
});
