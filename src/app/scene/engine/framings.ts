import type { SceneView } from '../scene-state.service';

// The camera on a circle around a point: it looks at `target` from `azimuth`,
// `elevation` (radians) and `distance`. `shift` moves the target off the centre
// of the screen: x in half widths, y in half heights, positive to the left and down.
export type Framing = readonly [
  azimuth: number, elevation: number, distance: number,
  targetX: number, targetY: number, targetZ: number,
  shiftX: number, shiftY: number,
  fov: number,
];

export interface Viewport {
  width: number;
  height: number;
}

const WIDE: Record<SceneView, Framing> = {
  home: [0.02, 0.13, 2.42, 0, 0, 0, -0.43, 0.05, 0.8],
  experience: [-0.62, 0.16, 2.15, 0.03, 0.02, 0, -0.46, -0.02, 0.8],
  projects: [0.3, 0.86, 2.35, 0, -0.05, 0, -0.46, 0, 0.92],
  contacts: [-0.1, 0.05, 1.3, 0.12, 0.3, 0, -0.46, -0.12, 0.7],
  skills: [-0.16, -0.16, 2.05, 0, 0.04, 0, -0.5, 0.02, 0.84],
  education: [-0.34, 0.36, 2.9, 0, -0.08, 0, -0.48, 0.08, 0.84],
};

const PORTRAIT: Record<SceneView, Framing> = {
  home: [0, 0.1, 4.15, -0.02, 0.02, 0, 0, 0.06, 0.8],
  experience: [-0.55, 0.12, 4.7, 0, 0, 0, 0, -0.43, 0.8],
  projects: [0.25, 0.8, 4.5, 0, 0, 0, 0, -0.43, 0.86],
  contacts: [-0.1, 0.04, 2.1, 0.12, 0.34, 0, 0, -0.43, 0.72],
  skills: [0.5, -0.08, 4.7, 0, 0, 0, 0, -0.43, 0.82],
  education: [-0.3, 0.34, 5.4, 0, 0, 0, 0, -0.43, 0.8],
};

// Phones on their side: the bar takes more of the height, the name sits lower.
const LOW = 540;
const LOW_HOME: Framing = [0.02, 0.13, 2.42, 0, 0, 0, -0.43, 0.13, 0.8];

// Portrait Profile, in CSS pixels: the bar above, the sheet and the tab bar below.
const ABOVE = 66;
const BELOW = 270;
// What must stay clear of them, from the top of the name to the underside of the
// beam, at the distance above: its height and middle, in half heights from the
// target, and the width of the name over the height of the screen.
const SUBJECT = { height: 1.07, middle: 0.187, nameWidth: 0.379 };

export const isPortrait = ({ width, height }: Viewport): boolean => width / height < 0.85;

export function framing(view: SceneView, viewport: Viewport): Framing {
  if (!isPortrait(viewport)) return view === 'home' && viewport.height <= LOW ? LOW_HOME : WIDE[view];
  return view === 'home' ? portraitHome(viewport) : PORTRAIT[view];
}

// As near as the free band and the width allow, centred in the band.
function portraitHome({ width, height }: Viewport): Framing {
  const band = Math.max(0.3, (height - ABOVE - BELOW) / height);
  const back = Math.max(SUBJECT.height / 2 / band, (SUBJECT.nameWidth * height) / (0.83 * width));
  const middle = (BELOW - ABOVE) / height;
  const [azimuth, elevation, distance, x, y, z, shiftX, , fov] = PORTRAIT.home;
  return [azimuth, elevation, distance * back, x, y, z, shiftX, SUBJECT.middle / back - middle, fov];
}
