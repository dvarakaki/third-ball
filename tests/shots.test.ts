import { describe, expect, it } from 'vitest';
import { AiController, LEVELS } from '../src/sim/ai';
import { type Controller, type Intent, Match, type Ray } from '../src/sim/match';
import { pickShot } from '../src/sim/shots';
import { SWING_LEAD } from '../src/sim/strokes';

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

  /** Puxa para baixo e volta para cima, terminando no instante ideal. */
  class Pull implements Controller {
    constructor(private pull: number) {}
    update(m: Match): Intent {
      const p = m.players[0], cam = { x: 0, y: 3.7, z: 5.3 }, toss = m.phase === 'toss';
      const c = toss || !p.plan ? { x: m.ball.p.x, y: 0.99, z: m.phase === 'rally' ? 1.5 : m.ball.p.z } : p.plan.pos;
      const t = (toss ? m.phaseTime - 0.55 : p.plan ? m.time - p.plan.time : -1) + SWING_LEAD;
      const low = -0.2, y = t < -0.2 ? low + this.pull : t < -0.06 ? low + (this.pull * (-0.06 - t)) / 0.14 : low + Math.min(0.12, t + 0.06) * 3;
      const ray: Ray = { ...cam, ax: (c.x - cam.x) / (c.z - cam.z), ay: (c.y + y - cam.y) / (c.z - cam.z) };
      return { hold: null, aim: { x: 0, z: -1 }, sideSpin: 0, ray, toss: m.phase === 'ready' && m.phaseTime > 0.5 };
    }
  }
  const run = (pull: number) => {
    const o = LEVELS[0];
    const m = new Match([new Pull(pull), new AiController(o.ai)], [{ speed: 4.2, forgiveness: 1.7 }, { speed: o.speed, forgiveness: 1 }], { bestOf: 7, seed: 5, firstServer: 0 });
    const hits: { stroke: string; speed: number }[] = [];
    for (let i = 0; i < 240 * 50; i++) { m.step(); for (const e of m.events) if (e.type === 'hit' && e.side === 0 && !e.serve && e.shot !== 'smash') hits.push(e); m.events.length = 0; }
    return { n: hits.length, top: hits.filter((h) => h.stroke === 'topspin').length / hits.length, speed: hits.reduce((a, h) => a + h.speed, 0) / hits.length };
  };
  it('puxar para armar não vira backspin e deixa o golpe mais forte', () => {
    const flat = run(0), armed = run(0.35);
    expect(armed.n).toBeGreaterThan(8);
    expect(armed.top).toBeGreaterThan(0.95);
    expect(armed.speed).toBeGreaterThan(flat.speed * 1.03);
  }, 120000);

  /** Golpe para cima que vira para um lado (1 direita, -1 esquerda, 0 reto). */
  class Arc implements Controller {
    constructor(private side: number) {}
    update(m: Match): Intent {
      const p = m.players[0], cam = { x: 0, y: 3.7, z: 5.3 }, toss = m.phase === 'toss';
      const c = toss || !p.plan ? { x: m.ball.p.x, y: 0.99, z: m.phase === 'rally' ? 1.5 : m.ball.p.z } : p.plan.pos;
      const t = (toss ? m.phaseTime - 0.55 : p.plan ? m.time - p.plan.time : -1) + SWING_LEAD;
      const a = Math.min(0.15, Math.max(0, t + 0.05)), w = 10, R = 0.35;
      const side = toss ? 0 : this.side;
      const dx = side * R * (1 - Math.cos(w * a)), dy = -0.15 + (side ? R * Math.sin(w * a) : 3.5 * a);
      const ray: Ray = { ...cam, ax: (c.x + dx - cam.x) / (c.z - cam.z), ay: (c.y + dy - cam.y) / (c.z - cam.z) };
      return { hold: null, aim: { x: 0, z: -1 }, sideSpin: 0, ray, toss: m.phase === 'ready' && m.phaseTime > 0.5 };
    }
  }
  const arc = (side: number) => {
    const o = LEVELS[0];
    const m = new Match([new Arc(side), new AiController(o.ai)], [{ speed: 4.2, forgiveness: 1.7 }, { speed: o.speed, forgiveness: 1 }], { bestOf: 7, seed: 5, firstServer: 0 });
    let n = 0, curved = 0, spin = 0;
    for (let i = 0; i < 240 * 50; i++) {
      m.step();
      for (const e of m.events) if (e.type === 'hit' && e.side === 0 && !e.serve && (e.shot === 'drive' || e.shot === 'loop')) { n++; curved += e.curve ? 1 : 0; spin += m.ball.w.y; }
      m.events.length = 0;
    }
    return { n, curved: curved / n, spin: spin / n };
  };
  it('gesto em arco dá curva para os dois lados; gesto reto não', () => {
    const right = arc(1), left = arc(-1), flat = arc(0);
    expect(Math.min(right.n, left.n, flat.n)).toBeGreaterThan(5);
    expect(right.curved).toBeGreaterThan(0.8);
    expect(left.curved).toBeGreaterThan(0.8);
    expect(flat.curved).toBe(0);
    expect(right.spin * left.spin).toBeLessThan(0);
  }, 120000);
});
