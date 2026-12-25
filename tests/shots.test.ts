import { describe, expect, it } from 'vitest';
import { pickShot } from '../src/sim/shots';

const up = (speed: number) => ({ speed, up: 1 }), down = (speed: number) => ({ speed, up: -1 });

describe('repertório', () => {
  it('escolhe o golpe pela bola e pelo gesto', () => {
    expect(pickShot(up(4), 'normal', 'fh', 100, 0.2)).toBe('drive');
    expect(pickShot(up(4), 'normal', 'fh', -200, 0.2)).toBe('loop');
    expect(pickShot(up(4), 'high', 'fh', 0, 0.2)).toBe('smash');
    expect(pickShot(up(4), 'short', 'fh', 0, 0.2)).toBe('flick');
    expect(pickShot(up(4), 'short', 'bh', 0, 0.2)).toBe('chiquita');
    expect(pickShot(up(2), 'deep', 'fh', 0, 0.2)).toBe('lob');
    expect(pickShot(down(4), 'deep', 'fh', 0, 0.2)).toBe('chop');
    expect(pickShot(down(2), 'short', 'fh', 0, 0.2)).toBe('drop');
    expect(pickShot(down(4), 'normal', 'bh', 0, 0.2)).toBe('push');
    expect(pickShot({ speed: 0, up: 0 }, 'high', 'fh', 0, 1)).toBe('block');
  });
});
