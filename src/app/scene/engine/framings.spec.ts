import type { SceneView } from '../scene-state.service';
import { framing, isPortrait } from './framings';

const VIEWS: SceneView[] = ['home', 'projects', 'experience', 'skills', 'education', 'contacts'];
const SHIFT_X = 6;
const SHIFT_Y = 7;
const DISTANCE = 2;

describe('framings', () => {
  it('turns portrait below a ratio of 0.85', () => {
    expect(isPortrait({ width: 849, height: 1000 })).toBeTrue();
    expect(isPortrait({ width: 850, height: 1000 })).toBeFalse();
  });

  it('gives each topic its own camera', () => {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      expect(new Set(VIEWS.map((v) => framing(v, viewport).join())).size).toBe(VIEWS.length);
    }
  });

  it('keeps the subject on the right on wide screens, in the upper part on portrait', () => {
    for (const view of VIEWS) {
      expect(framing(view, { width: 1440, height: 900 })[SHIFT_X]).toBeLessThan(-0.4);
      const tall = framing(view, { width: 390, height: 844 });
      expect(tall[SHIFT_X]).toBe(0);
      expect(tall[SHIFT_Y]).toBeLessThan(0);
    }
  });

  it('steps back on Profile where the bars and the sheet leave less height, or the screen less width', () => {
    const distance = (width: number, height: number) => framing('home', { width, height })[DISTANCE];
    expect(distance(360, 640)).toBeGreaterThan(distance(390, 844));
    expect(distance(320, 568)).toBeGreaterThan(distance(360, 640));
    expect(distance(344, 882)).toBeGreaterThan(distance(390, 844));
    expect(distance(768, 1024)).toBeLessThan(distance(390, 844));
  });
});
