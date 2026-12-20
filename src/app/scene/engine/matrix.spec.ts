import { along, orbit, place, project, slide, transform, viewProjection } from './matrix';

describe('matrix', () => {
  it('projects the target to the centre, and what is above and to the right up and right', () => {
    const eye = along([1, 2, 3], orbit(0.4, 0.2).back, 5);
    const { right, up } = orbit(0.4, 0.2);
    const view = viewProjection(0.8, 1.6, eye, [1, 2, 3]);
    const [x, y] = project(view, [1, 2, 3])!;
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0);
    const [x2, y2] = project(view, along([1, 2, 3], right, 1, up, 1))!;
    expect(x2).toBeGreaterThan(0);
    expect(y2).toBeCloseTo(x2 * 1.6);
  });

  it('does not project what is behind the camera', () => {
    expect(project(viewProjection(0.8, 1, [0, 0, 5], [0, 0, 0]), [0, 0, 9])).toBeNull();
  });

  it('places: scale, turn, tilt, move', () => {
    const [x, y, z] = transform(place(Math.PI / 2, 2, [10, 0, 0]), [1, 0, 0]);
    expect([x, y, z].map((v) => Math.round(v * 1000) / 1000)).toEqual([10, 0, -2]);
    expect(transform(place(0, 1, [0, 0, 0], Math.PI / 2), [1, 0, 0])[1]).toBeCloseTo(1);
  });

  it('slides the picture without turning the camera', () => {
    const view = viewProjection(0.8, 1.6, [0, 0, 5], [0, 0, 0]);
    const [x, y] = project(view, [1, 1, 1])!;
    const [x2, y2] = project(slide(view, 0.5, -0.25), [1, 1, 1])!;
    expect(x2 - x).toBeCloseTo(0.5);
    expect(y2 - y).toBeCloseTo(-0.25);
  });
});
