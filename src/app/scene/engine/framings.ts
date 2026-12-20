import type { SceneView } from '../scene-state.service';

// The camera on a circle around a point: it looks at `target` from `azimuth`,
// `elevation` (radians) and `distance`. `shift` moves the target off the centre
// of the screen: x in half widths, y in half heights, positive to the left and down.
// `lens` then slides the whole picture, right and up, keeping its perspective.
export type Framing = readonly [
  azimuth: number, elevation: number, distance: number,
  targetX: number, targetY: number, targetZ: number,
  shiftX: number, shiftY: number,
  fov: number,
  lensX: number, lensY: number,
];

export interface Viewport {
  width: number;
  height: number;
}

const HOME: Framing = [0.02, 0.13, 2.42, 0, 0, 0, -0.43, 0.05, 0.8, 0, 0];
const HOME_PORTRAIT: Framing = [0, 0.1, 4.15, -0.02, 0.02, 0, 0, 0.06, 0.8, 0, 0];
const CONTACTS: Framing = [-0.1, 0.05, 1.3, 0.12, 0.3, 0, -0.4, -0.1, 0.7, 0, 0];
const CONTACTS_PORTRAIT: Framing = [-0.1, 0.04, 1.9, 0.12, 0.3, 0, 0, 0.12, 0.72, 0, 0];

// Phones on their side: the bar takes more of the height, the name sits lower.
const LOW = 540;
const LOW_HOME: Framing = [0.02, 0.13, 2.42, 0, 0, 0, -0.43, 0.13, 0.8, 0, 0];

// Portrait Profile, in CSS pixels: the bar above, the sheet and the tab bar below.
const ABOVE = 66;
const BELOW = 270;
// What must stay clear of them, from the top of the name to the underside of the
// beam, at the distance above: its height and middle, in half heights from the
// target, and the width of the name over the height of the screen.
const SUBJECT = { height: 1.07, middle: 0.187, nameWidth: 0.379 };

export const isPortrait = ({ width, height }: Viewport): boolean => width / height < 0.85;

export function framing(view: SceneView, viewport: Viewport): Framing {
  if (view === 'projects') return projects(viewport);
  if (view === 'contacts') return isPortrait(viewport) ? portraitContacts(viewport) : CONTACTS;
  if (isPortrait(viewport)) return portraitHome(viewport);
  return viewport.height <= LOW ? LOW_HOME : HOME;
}

// Projects shows the scene in one panel: the subject stands in the middle of it,
// in proportion to it, `unit` pixels to a unit of the scene. Sizes repeat projects.component.scss, in CSS pixels.
function projects({ width, height }: Viewport): Framing {
  let centerX: number, centerY: number, unit: number;
  if (width > 1000 && !isPortrait({ width, height })) {
    const [gutter, top] = width > 1200 ? [32, 92] : [16, 76];
    centerX = gutter + 165;
    centerY = (top + height - gutter) / 2;
    unit = 259;
  } else {
    const panel = Math.max(224, Math.min(304, height * 0.45));
    const top = isPortrait({ width, height }) || width <= 640 ? 8 : 72;
    centerX = width * 0.68;
    centerY = top + panel * 0.57;
    unit = panel * 0.5;
  }
  const distance = 3;
  const fov = 2 * Math.atan(height / (2 * unit * distance));
  return [0.3, 0.86, distance, 0, -0.05, 0, 0, 0, fov, (2 * centerX) / width - 1, 1 - (2 * centerY) / height];
}

// The hair starts where the speech balloon's tail ends (contacts.component.scss).
function portraitContacts({ width, height }: Viewport): Framing {
  const [azimuth, elevation, distance, x, y, z, shiftX, shiftY, fov] = CONTACTS_PORTRAIT;
  const balloon = 0.69 * Math.min(width - 28, height * 0.44, 416);
  const tail = ABOVE + 0.864 * balloon + 6;
  return [azimuth, elevation, distance, x, y, z, shiftX, shiftY + (2 * (tail - 0.341 * height)) / height, fov, 0, 0];
}

// As near as the free band and the width allow, centred in the band.
function portraitHome({ width, height }: Viewport): Framing {
  const band = Math.max(0.3, (height - ABOVE - BELOW) / height);
  const back = Math.max(SUBJECT.height / 2 / band, (SUBJECT.nameWidth * height) / (0.83 * width));
  const middle = (BELOW - ABOVE) / height;
  const [azimuth, elevation, distance, x, y, z, shiftX, , fov] = HOME_PORTRAIT;
  return [azimuth, elevation, distance * back, x, y, z, shiftX, SUBJECT.middle / back - middle, fov, 0, 0];
}
