import { describe, expect, it } from 'vitest';
import { playMatch } from './helpers';

describe('partida IA x IA', () => {
  it('é determinística pela semente', () => {
    const a = playMatch(2, 3, 7, 60), b = playMatch(2, 3, 7, 60);
    expect(a.m.score.points).toEqual(b.m.score.points);
    expect(a.m.ball).toEqual(b.m.ball);
  }, 120000);
});
