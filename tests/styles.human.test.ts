import { describe, expect, it } from 'vitest';
import { ATHLETES, type AthleteId } from '../src/athletes';
import { AiController, LEVELS } from '../src/sim/ai';
import { Match } from '../src/sim/match';
import { Hand } from './helpers';

const ids = Object.keys(ATHLETES) as AthleteId[];

describe('estilos', () => {
  it('o jogador consegue jogar com todos e contra todos', () => {
    const play = (me: AthleteId, foe: AthleteId, level: number) => {
      const l = LEVELS[level], a = ATHLETES[me], b = ATHLETES[foe];
      const m = new Match([new Hand({ vx: 0.6, vy: 3.5, lag: 0.02, off: 0.04 }), new AiController(l.ai)],
        [{ speed: 4.2, forgiveness: l.forgiveness, lefty: a.lefty, style: a.style }, { speed: l.speed, forgiveness: 1, lefty: b.lefty, style: b.style, pivot: l.ai.pivot }], { bestOf: 99, seed: 8, firstServer: 0 });
      let hits = 0, ok = 0, won = 0, whiffs = 0;
      for (let i = 0; i < 240 * 60; i++) {
        m.step();
        for (const e of m.events) {
          if (e.type === 'hit' && e.side === 0) hits++;
          if (e.type === 'whiff' && e.side === 0) whiffs++;
          if (e.type === 'ball' && e.e.type === 'table' && e.e.side === 1 && m.ref.hitter === 0 && m.ref.stage === 'bounced') ok++;
          if (e.type === 'point' && e.winner === 0) won++;
        }
        m.events.length = 0;
      }
      return { in: ok / hits, whiff: whiffs / hits, won: won / Math.max(1, m.stats.points), points: m.stats.points };
    };
    const rows: Record<string, ReturnType<typeof play>> = {};
    for (const id of ids) {
      rows[`com ${id}`] = play(id, id === 'hugo' ? 'wang' : 'hugo', 1);
      rows[`contra ${id}`] = play(id === 'hugo' ? 'wang' : 'hugo', id, 1);
    }
    if (process.env.STYLE) console.table(rows);
    for (const [k, r] of Object.entries(rows)) {
      expect(r.in, k).toBeGreaterThan(0.85);
      expect(r.whiff, k).toBeLessThan(0.1);
    }
  }, 120000);
});
