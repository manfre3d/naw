// How the portrait turns, in radians from its default view. Framework- and
// three-free: the component feeds it pointer offsets and frame times.
//
// Under the finger and between poses it eases to its target; let go, it keeps
// the speed of the throw, passes the pose slightly and settles (damped spring).

// Furthest a drag turns the figure from its pose, and how far it can be pulled
// or thrown past that.
const MAX_TURN = 1;
const OVERSHOOT = 0.2;
const MAX_SPEED = 6;

const STIFFNESS = 40;
const DAMPING = 7;
const SPRING_STEP = 1 / 240;

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

export class PortraitTurn {
  angle: number;

  private offset = 0;
  private from = 0;
  private speed = 0;
  private mode: 'ease' | 'drag' | 'spring' = 'ease';

  constructor(private pose: number) {
    this.angle = pose;
  }

  // A topic switch eases, in step with the CSS framing.
  setPose(pose: number): void {
    if (pose === this.pose) return;
    this.pose = pose;
    if (this.mode === 'spring') this.mode = 'ease';
  }

  // Picks the figure up where it is, even mid-swing.
  grab(): void {
    this.mode = 'drag';
    this.from = this.offset = this.angle - this.pose;
  }

  // `by`: turn asked for by the pointer since the grab. Past MAX_TURN it
  // resists instead of stopping dead.
  drag(by: number): void {
    const asked = this.from + by;
    const past = Math.max(0, Math.abs(asked) - MAX_TURN);
    const give = OVERSHOOT * (1 - Math.exp(-2 * past));
    this.offset = clamp(asked, MAX_TURN) + Math.sign(asked) * give;
  }

  release(): void {
    this.offset = 0;
    this.speed = clamp(this.speed, MAX_SPEED);
    this.mode = 'spring';
  }

  // Sets a resting figure swinging from its pose.
  nudge(speed: number): void {
    if (this.mode !== 'ease' || this.angle !== this.pose) return;
    this.speed = speed;
    this.mode = 'spring';
  }

  // Advances by dt seconds; true once at rest.
  step(dt: number): boolean {
    if (this.mode === 'spring') this.swing(dt);
    else this.ease(dt);

    const settled = this.mode !== 'drag'
      && Math.abs(this.pose - this.angle) < 1e-3
      && Math.abs(this.speed) < 1e-2;
    if (settled) {
      this.angle = this.pose;
      this.speed = 0;
      this.mode = 'ease';
    }
    return settled;
  }

  private ease(dt: number): void {
    const before = this.angle;
    const rate = this.mode === 'drag' ? 18 : 6;
    this.angle += (this.pose + this.offset - this.angle) * (1 - Math.exp(-dt * rate));
    // Smoothed, so one uneven pointer event does not decide the throw.
    this.speed += ((this.angle - before) / dt - this.speed) * 0.4;
  }

  private swing(dt: number): void {
    const steps = Math.max(1, Math.ceil(dt / SPRING_STEP));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.speed += ((this.pose - this.angle) * STIFFNESS - this.speed * DAMPING) * h;
      this.angle += this.speed * h;
    }
    const away = this.angle - this.pose;
    if (Math.abs(away) > MAX_TURN + OVERSHOOT) {
      this.angle = this.pose + clamp(away, MAX_TURN + OVERSHOOT);
      this.speed = 0;
    }
  }
}
