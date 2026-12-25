import { describe, expect, it } from 'vitest';
import { AiController, LEVELS } from '../src/sim/ai';
import { Match } from '../src/sim/match';
import { type Side, other } from '../src/sim/rules';
import { Hand } from './helpers';

const median = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1];

/** Distância da rede de quem defende, no instante em que o outro bate, conforme a altura da bola. */
function defence(level: number, human: boolean) {
  const l = LEVELS[level], ai = { speed: l.speed, forgiveness: 1, pivot: l.ai.pivot };
  const m = new Match([human ? new Hand({ vx: 0.6, vy: 3.5, lag: 0.02, off: 0.04 }) : new AiController(l.ai), new AiController(l.ai)],
    [human ? { speed: 4.2, forgiveness: l.forgiveness } : ai, ai], { bestOf: 99, seed: 4, firstServer: 0 });
  const high: number[] = [], low: number[] = [], max = [0, 0], range: number[] = [];
  let lo = 9, hi = 0;
  for (let i = 0; i < 240 * 600 && m.stats.points < 60 && m.phase !== 'done'; i++) {
    m.step();
    if (m.phase === 'rally') {
      const z = Math.abs(m.players[1].z);
      lo = Math.min(lo, z); hi = Math.max(hi, z);
      for (const s of [0, 1] as Side[]) max[s] = Math.max(max[s], Math.abs(m.players[s].z));
    }
    for (const e of m.events) {
      if (e.type === 'hit' && !e.serve) (e.pos.y > 1.18 ? high : low).push(Math.abs(m.players[other(e.side)].z));
      if (e.type === 'point') { range.push(hi - lo); lo = 9; hi = 0; }
    }
    m.events.length = 0;
  }
  return { high: median(high), low: median(low), max, range: median(range) };
}

describe('movimentação para a frente e para trás', () => {
  it.each([1, 3])('nível %i: recua quando a bola sobe e volta para a mesa no rali', (level) => {
    const r = defence(level, false);
    expect(r.high).toBeGreaterThan(r.low + 0.4);
    expect(r.low).toBeLessThan(2.5);
    expect(r.range).toBeGreaterThan(0.6);
  }, 120000);

  it('quem joga com o mouse não recua para fora da tela', () => {
    const r = defence(2, true);
    expect(r.max[0]).toBeLessThan(3.25);
    expect(r.max[1]).toBeGreaterThan(r.max[0]);
  }, 120000);
});
