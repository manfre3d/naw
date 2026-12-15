import { PortraitTurn } from './portrait-turn';

const FRAME = 1 / 60;

// Runs until at rest; the angles passed on the way.
const run = (turn: PortraitTurn): number[] => {
  const path: number[] = [];
  for (let i = 0; i < 600; i++) {
    const settled = turn.step(FRAME);
    path.push(turn.angle);
    if (settled) return path;
  }
  throw new Error('never settled');
};

const hold = (turn: PortraitTurn, by: number, frames = 60) => {
  turn.drag(by);
  for (let i = 0; i < frames; i++) turn.step(FRAME);
};

describe('PortraitTurn', () => {
  it('rests on its pose', () => {
    const turn = new PortraitTurn(-0.5);
    expect(turn.step(FRAME)).toBeTrue();
    expect(turn.angle).toBe(-0.5);
  });

  it('follows the drag and never rests while held', () => {
    const turn = new PortraitTurn(0);
    turn.grab();
    hold(turn, 0.6);
    expect(turn.angle).toBeCloseTo(0.6, 3);
    expect(turn.step(FRAME)).toBeFalse();
  });

  it('resists past the limit', () => {
    const turn = new PortraitTurn(0);
    turn.grab();
    hold(turn, 1.3);
    expect(turn.angle).toBeGreaterThan(1);
    hold(turn, 20);
    expect(turn.angle).toBeLessThanOrEqual(1.2);
  });

  it('passes the pose slightly when let go, then settles on it', () => {
    const turn = new PortraitTurn(0);
    turn.grab();
    hold(turn, 0.8);
    turn.release();
    const path = run(turn);
    expect(Math.min(...path)).toBeLessThan(-0.02);
    expect(Math.min(...path)).toBeGreaterThan(-0.25);
    expect(turn.angle).toBe(0);
  });

  it('keeps the speed of a throw, within the limit', () => {
    const turn = new PortraitTurn(0);
    turn.grab();
    hold(turn, 0.9, 3);
    const atRelease = turn.angle;
    turn.release();
    const furthest = Math.max(...run(turn));
    expect(furthest).toBeGreaterThan(atRelease);
    expect(furthest).toBeLessThanOrEqual(1.2);
  });

  it('can be caught mid-swing without a jump', () => {
    const turn = new PortraitTurn(0);
    turn.grab();
    hold(turn, 0.8);
    turn.release();
    for (let i = 0; i < 8; i++) turn.step(FRAME);
    const caught = turn.angle;
    turn.grab();
    hold(turn, 0);
    expect(turn.angle).toBeCloseTo(caught, 3);
  });

  it('eases to a new pose without passing it', () => {
    const turn = new PortraitTurn(0);
    turn.setPose(-0.5);
    expect(Math.min(...run(turn))).toBeGreaterThanOrEqual(-0.5);
    expect(turn.angle).toBe(-0.5);
  });

  it('nudges only a figure at rest', () => {
    const turn = new PortraitTurn(0);
    turn.nudge(-3);
    expect(Math.min(...run(turn))).toBeLessThan(-0.1);
    expect(turn.angle).toBe(0);

    turn.grab();
    turn.nudge(-3);
    turn.step(FRAME);
    expect(turn.angle).toBe(0);
  });
});
