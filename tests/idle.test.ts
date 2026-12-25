import { describe, expect, it } from 'vitest';
import { AiController, LEVELS } from '../src/sim/ai';
import { Match, type Ray } from '../src/sim/match';

/** Ponteiro largado em um ponto da tela. `jitter` simula a mão apoiada, tremendo de leve (m). */
function idle(level: number, x: number, y: number, jitter = 0) {
  const o = LEVELS[level], cam = { x: 0, y: 3.7, z: 5.3 };
  let i = 0, mine = 0, returns = 0;
  const hand = {
    update: () => {
      i++;
      const jx = jitter * Math.sin(i / 37), jy = jitter * Math.cos(i / 53);
      const ray: Ray = { ...cam, ax: (x + jx - cam.x) / (1.5 - cam.z), ay: (y + jy - cam.y) / (1.5 - cam.z) };
      return { hold: null, aim: { x: 0, z: -1 }, sideSpin: 0, ray, toss: false };
    },
  };
  // o adversário começa sacando; quando o saque seria do jogador, a partida fica à espera do clique
  const m = new Match([hand, new AiController(o.ai)], [{ speed: 4.2, forgiveness: o.forgiveness }, { speed: o.speed, forgiveness: 1, pivot: o.ai.pivot }], { bestOf: 7, seed: 3, firstServer: 1 });
  for (let q = 0; q < 240 * 40; q++) {
    m.step();
    for (const e of m.events) { if (e.type === 'hit' && e.side === 0) returns++; if (e.type === 'point') mine++; }
    m.events.length = 0;
  }
  return { returns, points: mine, longest: m.stats.longestRally };
}

describe('mouse parado', () => {
  it('ninguém joga pelo jogador', () => {
    let worst = 0;
    for (const l of [0, 1, 2, 3]) for (const x of [-0.5, -0.2, 0, 0.2, 0.5]) for (const y of [0.85, 1, 1.15]) for (const j of [0, 0.004]) {
      const r = idle(l, x, y, j);
      worst = Math.max(worst, r.returns);
      if (process.env.IDLE && r.returns) console.log('idle', LEVELS[l].id, x, y, j, JSON.stringify(r));
    }
    expect(worst).toBe(0);
  }, 120000);
});
