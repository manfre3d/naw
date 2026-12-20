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

const HOME: Framing = [0.02, 0.13, 2.42, 0, 0, 0, -0.43, 0.05, 0.8];
const HOME_PORTRAIT: Framing = [0, 0.1, 4.15, -0.02, 0.02, 0, 0, 0.06, 0.8];
// contacts.component.scss places the speech balloon by the mouth of these two: change them together.
const CONTACTS: Framing = [-0.1, 0.05, 1.3, 0.12, 0.3, 0, -0.4, -0.1, 0.7];
const CONTACTS_PORTRAIT: Framing = [-0.1, 0.04, 1.9, 0.12, 0.3, 0, 0, 0.06, 0.72];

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
  if (view === 'contacts') return isPortrait(viewport) ? CONTACTS_PORTRAIT : CONTACTS;
  if (isPortrait(viewport)) return portraitHome(viewport);
  return viewport.height <= LOW ? LOW_HOME : HOME;
}

// As near as the free band and the width allow, centred in the band.
function portraitHome({ width, height }: Viewport): Framing {
  const band = Math.max(0.3, (height - ABOVE - BELOW) / height);
  const back = Math.max(SUBJECT.height / 2 / band, (SUBJECT.nameWidth * height) / (0.83 * width));
  const middle = (BELOW - ABOVE) / height;
  const [azimuth, elevation, distance, x, y, z, shiftX, , fov] = HOME_PORTRAIT;
  return [azimuth, elevation, distance * back, x, y, z, shiftX, SUBJECT.middle / back - middle, fov];
}
