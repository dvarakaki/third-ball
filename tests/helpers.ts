import { AiController, LEVELS } from '../src/sim/ai';
import { Match, type MatchEvent } from '../src/sim/match';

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
