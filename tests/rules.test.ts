import { describe, expect, it } from 'vitest';
import { Referee, Score } from '../src/sim/rules';

const T = (side: 0 | 1) => ({ type: 'table' as const, side, x: 0, z: 0, speed: 1 });
const F = { type: 'floor' as const, x: 0, z: 0, speed: 1 };
const N = { type: 'net' as const, cord: true, speed: 1 };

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

describe('árbitro', () => {
  const served = () => { const r = new Referee(0); r.onHit(0); r.onEvent(T(0)); return r; };
  it('saque válido e ace', () => {
    const r = served();
    expect(r.onEvent(T(1))).toBeNull();
    expect(r.canHit(1)).toBe(true);
    expect(r.onEvent(F)).toEqual({ type: 'point', winner: 0, reason: 'ace' });
  });
  it('saque que toca a rede e entra é repetido; se não entra é falta', () => {
    const a = served(); a.onEvent(N);
    expect(a.onEvent(T(1))).toEqual({ type: 'let' });
    const b = served(); b.onEvent(N);
    expect(b.onEvent(F)).toEqual({ type: 'point', winner: 1, reason: 'serveFault' });
  });
  it('rede em jogo vale; fora e dois quiques pontuam certo', () => {
    const r = served(); r.onEvent(T(1)); r.onHit(1); r.onEvent(N);
    expect(r.onEvent(T(0))).toBeNull();
    expect(r.onEvent(T(0))).toEqual({ type: 'point', winner: 1, reason: 'doubleBounce' });
    const o = served(); o.onEvent(T(1)); o.onHit(1);
    expect(o.onEvent(F)).toEqual({ type: 'point', winner: 0, reason: 'out' });
  });
});
