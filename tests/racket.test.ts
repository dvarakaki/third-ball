import { describe, expect, it } from 'vitest';
import { AiController, LEVELS } from '../src/sim/ai';
import { Match, type MatchEvent } from '../src/sim/match';
import { Hand } from './helpers';

function play(g: { vx: number; vy: number; lag?: number; off?: number; pivot?: boolean }, opp = 0, seconds = 100, lefty = false) {
  const o = LEVELS[opp];
  const m = new Match([new Hand({ lag: 0, off: 0, ...g }), new AiController(o.ai)], [{ speed: 4.5, forgiveness: 1.3, lefty }, { speed: o.speed, forgiveness: 1, lefty: true }], { bestOf: 7, seed: 5, firstServer: 0 });
  const hits: Extract<MatchEvent, { type: 'hit' }>[] = [];
  let whiffs = 0, lost = 0, mineIn = 0;
  for (let i = 0; i < 240 * seconds && m.phase !== 'done'; i++) {
    m.step();
    for (const e of m.events) {
      if (e.type === 'hit' && e.side === 0) hits.push(e);
      if (e.type === 'whiff' && e.side === 0) whiffs++;
      if (e.type === 'ball' && e.e.type === 'table' && e.e.side === 1 && m.ref.hitter === 0 && m.ref.stage === 'bounced') mineIn++;
      if (e.type === 'point' && e.winner === 1) lost++;
    }
    m.events.length = 0;
  }
  const rally = hits.filter((h) => !h.serve);
  const avg = (f: (h: (typeof hits)[0]) => number) => rally.reduce((a, h) => a + f(h), 0) / Math.max(1, rally.length);
  return { rally, serves: hits.length - rally.length, whiffs, lost, inPct: mineIn / hits.length, speed: avg((h) => h.speed), aimX: avg((h) => h.target.x), q: avg((h) => h.quality), points: m.stats.points, score: m.score.points, games: m.score.games };
}

describe('golpe por gesto', () => {
  it('gesto para cima vira topspin, para baixo backspin, parado bloqueia', () => {
    const up = play({ vx: 0, vy: 3.5 }, 0, 40), down = play({ vx: 0, vy: -2.5 }, 0, 40), still = play({ vx: 0, vy: 0 }, 0, 40);
    expect(up.rally.length).toBeGreaterThan(5);
    // bola alta vira smash; todo o resto é topspin
    expect(up.rally.every((h) => h.stroke === 'topspin' || h.shot === 'smash')).toBe(true);
    expect(up.rally.filter((h) => h.stroke === 'topspin').length / up.rally.length).toBeGreaterThan(0.6);
    expect(down.rally.filter((h) => h.stroke === 'backspin').length / down.rally.length).toBeGreaterThan(0.7);
    expect(still.rally.length).toBeGreaterThan(5);
    expect(still.rally.some((h) => h.stroke === 'topspin')).toBe(false);
    for (const r of [up, down, still]) expect(r.inPct).toBeGreaterThan(0.7);
  }, 120000);
  it('mais velocidade, mais potência', () => {
    expect(play({ vx: 0, vy: 5 }, 0, 40).speed).toBeGreaterThan(play({ vx: 0, vy: 1.6 }, 0, 40).speed + 2);
  }, 120000);
  it('inclinação do gesto mira para o lado', () => {
    expect(play({ vx: -1.8, vy: 2.6 }, 0, 40).aimX).toBeLessThan(-0.3);
    expect(play({ vx: 1.8, vy: 2.6 }, 0, 40).aimX).toBeGreaterThan(0.3);
  }, 120000);
  it('lê forehand e backhand, e só pivota quando pedem', () => {
    const a = play({ vx: 0, vy: 3 }, 1, 60), b = play({ vx: 0, vy: 3, pivot: true }, 1, 60);
    expect(new Set(a.rally.map((h) => h.hand)).size).toBe(2);
    expect(a.rally.some((h) => h.pivot)).toBe(false);
    expect(b.rally.some((h) => h.pivot)).toBe(true);
    expect(b.rally.filter((h) => h.pivot).every((h) => h.hand === 'fh')).toBe(true);
  }, 120000);
  it('o mesmo gesto vira golpes diferentes conforme a bola', () => {
    const shots = new Set([1, 3].flatMap((l) => play({ vx: 0, vy: 4 }, l, 90).rally.map((h) => h.shot)));
    for (const s of ['drive', 'loop', 'smash'] as const) expect(shots).toContain(s);
  }, 120000);
  it('funciona igual para canhoto', () => {
    const r = play({ vx: 0, vy: 3 }, 0, 40, true);
    expect(r.rally.length).toBeGreaterThan(5);
    expect(r.inPct).toBeGreaterThan(0.8);
  }, 120000);
  it('longe da bola não acerta', () => {
    const r = play({ vx: 0, vy: 0, off: 0.9 }, 0, 30);
    expect(r.rally.length).toBe(0);
  }, 120000);
  it.runIf(process.env.BALANCE)('relatório por nível', () => {
    LEVELS.forEach((l, i) => { for (const vy of [3, 4.5]) { const r = play({ vx: 1.2, vy, pivot: true }, i, 70); console.log(l.id, vy, `golpes por ponto ${(r.rally.length / Math.max(1, r.points)).toFixed(1)} ${(r.speed * 3.6).toFixed(0)}km/h perdidos ${r.lost}/${r.points}`); } });
  }, 120000);
  it.runIf(process.env.BALANCE)('relatório', () => {
    for (const [n, g] of Object.entries({ up: { vx: 0, vy: 3 }, forte: { vx: 0, vy: 5 }, cedo: { vx: 0, vy: 3, lag: -0.06 }, tarde: { vx: 0, vy: 3, lag: 0.06 }, corta: { vx: 0, vy: -2.5 }, parado: { vx: 0, vy: 0 }, torto: { vx: 0, vy: 3, off: 0.12 } })) {
      const r = play(g);
      console.log(n, `golpes ${r.rally.length} por ponto ${(r.rally.length / Math.max(1, r.points)).toFixed(1)} saques ${r.serves} dentro ${(r.inPct * 100).toFixed(0)}% furos ${r.whiffs} q ${r.q.toFixed(2)} ${(r.speed * 3.6).toFixed(0)}km/h placar ${r.games} ${r.score}`);
    }
  }, 120000);
});
