import type { SceneView } from '../scene-state.service';
import { framing, isPortrait } from './framings';

const VIEWS: SceneView[] = ['home', 'contacts'];
const WIDE = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const SHIFT_X = 6;
const DISTANCE = 2;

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
    for (const view of VIEWS) {
      expect(framing(view, WIDE)[SHIFT_X]).toBeLessThanOrEqual(-0.4);
      expect(framing(view, PHONE)[SHIFT_X]).toBe(0);
    }
  });

  it('holds one camera at every size in Contacts, where the balloon expects the face', () => {
    for (const [width, height] of [[320, 568], [820, 1180]]) expect(framing('contacts', { width, height })).toEqual(framing('contacts', PHONE));
    for (const [width, height] of [[844, 390], [2560, 1300]]) expect(framing('contacts', { width, height })).toEqual(framing('contacts', WIDE));
  });

  it('steps back on Profile where the bars and the sheet leave less height, or the screen less width', () => {
    const distance = (width: number, height: number) => framing('home', { width, height })[DISTANCE];
    expect(distance(360, 640)).toBeGreaterThan(distance(390, 844));
    expect(distance(320, 568)).toBeGreaterThan(distance(360, 640));
    expect(distance(344, 882)).toBeGreaterThan(distance(390, 844));
    expect(distance(768, 1024)).toBeLessThan(distance(390, 844));
  });
});
