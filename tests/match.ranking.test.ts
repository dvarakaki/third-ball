import { describe, expect, it } from 'vitest';
import { playMatch } from './helpers';

describe('partida IA x IA', () => {
  it('nível mais alto vence o mais baixo na maioria', () => {
    let w = 0;
    for (let s = 0; s < 6; s++) if (playMatch(3, 0, 100 + s).m.score.winner === 0) w++;
    expect(w).toBeGreaterThanOrEqual(5);
  }, 120000);
});
