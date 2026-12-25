import { describe, expect, it } from 'vitest';
import { Score } from '../src/sim/rules';

describe('placar', () => {
  it('troca o saque a cada 2 pontos e a cada 1 no deuce', () => {
    const s = new Score(5, 0);
    const seq: number[] = [];
    for (let i = 0; i < 24; i++) { seq.push(s.server); s.add((i % 2) as 0 | 1); }
    expect(seq.slice(0, 8)).toEqual([0, 0, 1, 1, 0, 0, 1, 1]);
    expect(seq.slice(20, 24)).toEqual([0, 1, 0, 1]);
    expect(s.games).toEqual([0, 0]);
    s.add(0);
    expect(s.add(0)).toBe('game');
    expect(s.server).toBe(1);
  });
  it('fecha a partida no melhor de 3', () => {
    const s = new Score(3, 0);
    let r = '';
    for (let i = 0; i < 22; i++) {
      if (i === 21) expect(s.matchPoint).toBe(true);
      r = s.add(1);
    }
    expect(r).toBe('match');
    expect(s.winner).toBe(1);
  });
});
