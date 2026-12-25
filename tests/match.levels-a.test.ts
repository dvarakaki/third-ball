import { describe, expect, it } from 'vitest';
import { playMatch } from './helpers';

describe('partida IA x IA', () => {
  it.each([0, 2])('nível %i termina, com ralis e poucas faltas de saque', (lvl) => {
    const r = playMatch(lvl, lvl, 20 + lvl);
    expect(r.m.phase).toBe('done');
    expect(r.avgRally).toBeGreaterThan(2.5);
    expect((r.reasons.serveFault ?? 0) / r.m.stats.points).toBeLessThan(0.15);
  }, 120000);
});
