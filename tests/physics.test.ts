import { describe, expect, it } from 'vitest';
import { type BallEvent, makeBall, stepBall, v3 } from '../src/sim/ball';
import { CONTACT_Y, DT } from '../src/sim/constants';

describe('física da bola', () => {
  it('quique segue a ITTF: 30 cm de queda -> 24 a 26 cm', () => {
    const b = makeBall();
    b.p = v3(0, CONTACT_Y + 0.3, 0.7);
    let max = 0, hit = false;
    const ev: BallEvent[] = [];
    for (let i = 0; i < 160; i++) {
      stepBall(b, DT, ev);
      if (ev.length === 1) { hit = true; max = Math.max(max, b.p.y - CONTACT_Y); }
    }
    expect(hit).toBe(true);
    expect(max).toBeGreaterThan(0.235);
    expect(max).toBeLessThan(0.262);
  });
});
