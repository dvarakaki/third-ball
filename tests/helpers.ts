import type { Athlete } from '../src/athletes';
import { AiController, LEVELS } from '../src/sim/ai';
import { type Controller, type Intent, Match, type MatchEvent, type Ray, SERVE_CONTACT } from '../src/sim/match';
import { SWING_LEAD } from '../src/sim/strokes';

/** Joga uma partida IA x IA sem renderização. */
export function playMatch(a: number, b: number, seed: number, maxSeconds = 1500, log?: (e: MatchEvent, m: Match) => void) {
  const [A, B] = [LEVELS[a], LEVELS[b]];
  const m = new Match(
    [new AiController(A.ai), new AiController(B.ai)],
    [{ speed: A.speed, forgiveness: 1, pivot: A.ai.pivot }, { speed: B.speed, forgiveness: 1, pivot: B.ai.pivot }],
    { bestOf: 1, seed },
  );
  const reasons: Record<string, number> = {};
  let hits = 0, lets = 0, n = 0, speed = 0;
  for (let i = 0; i < 240 * maxSeconds && m.phase !== 'done'; i++) {
    m.step();
    for (const e of m.events) {
      log?.(e, m);
      if (e.type === 'point') { reasons[e.reason] = (reasons[e.reason] ?? 0) + 1; hits += e.rally; }
      if (e.type === 'let') lets++;
      if (e.type === 'hit' && !e.serve) { n++; speed += e.speed; }
    }
    m.events.length = 0;
  }
  return { m, reasons, avgRally: hits / m.stats.points, lets, avgSpeed: speed / Math.max(1, n) };
}

export interface Tally { points: number; won: number; hits: number; rally: number; shots: Record<string, number>; fh: number; pivot: number; speed: number; spin: number; z: number }
const tally = (): Tally => ({ points: 0, won: 0, hits: 0, rally: 0, shots: {}, fh: 0, pivot: 0, speed: 0, spin: 0, z: 0 });

/** Dois atletas, com seus estilos, no mesmo nível, até somar `points` pontos. */
export function duel(a: Athlete, b: Athlete, level: number, points: number, seed: number): [Tally, Tally] {
  const l = LEVELS[level], cfg = (w: Athlete) => ({ speed: l.speed, forgiveness: 1, lefty: w.lefty, style: w.style, pivot: l.ai.pivot });
  const m = new Match([new AiController(l.ai), new AiController(l.ai)], [cfg(a), cfg(b)], { bestOf: 99, seed });
  const t: [Tally, Tally] = [tally(), tally()];
  for (let i = 0; i < 240 * 60 * 60 && t[0].points < points && m.phase !== 'done'; i++) {
    m.step();
    for (const e of m.events) {
      if (e.type === 'point') { t.forEach((q) => { q.points++; q.rally += e.rally; }); t[e.winner].won++; }
      if (e.type !== 'hit' || e.serve) continue;
      const q = t[e.side];
      q.hits++; q.speed += e.speed; q.spin += e.rpm; q.z += Math.abs(e.pos.z);
      q.shots[e.shot] = (q.shots[e.shot] ?? 0) + 1;
      if (e.hand === 'fh') q.fh++;
      if (e.pivot) q.pivot++;
    }
    m.events.length = 0;
  }
  return t;
}

/** Mão simulada: câmera real do jogo, gesto em rampa que cruza a bola em `lag` segundos após o ideal. */
export class Hand implements Controller {
  constructor(private g: { vx: number; vy: number; lag: number; off: number; pivot?: boolean }) {}
  update(m: Match): Intent {
    const p = m.players[0];
    const cam = { x: 0, y: 3.2, z: 5 };
    const toss = m.phase === 'toss';
    const c = toss || !p.plan ? { x: m.ball.p.x, y: 0.99, z: m.phase === 'rally' ? 1.5 : m.ball.p.z } : p.plan.pos;
    const t0 = (toss ? m.time - m.phaseTime + SERVE_CONTACT : p.plan?.time ?? m.time + 1) - SWING_LEAD;
    const t = Math.max(-0.12, Math.min(0.12, m.time - t0 - this.g.lag));
    const w = { x: c.x + this.g.vx * t + this.g.off, y: c.y + this.g.vy * t };
    const ray: Ray = { ...cam, ax: (w.x - cam.x) / (c.z - cam.z), ay: (w.y - cam.y) / (c.z - cam.z) };
    return { hold: null, aim: { x: 0, z: -1 }, sideSpin: 0, ray, toss: m.phase === 'ready' && m.phaseTime > 0.5, pivot: this.g.pivot };
  }
}
