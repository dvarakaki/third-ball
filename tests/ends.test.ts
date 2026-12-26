import { describe, expect, it } from 'vitest';
import { AiController, LEVELS } from '../src/sim/ai';
import { CHANGE_TIME, Match } from '../src/sim/match';

describe('troca de lado', () => {
  it('acontece depois de cada game, menos do último, e ninguém joga enquanto anda', () => {
    const l = LEVELS[2], c = { speed: l.speed, forgiveness: 1, pivot: l.ai.pivot };
    const m = new Match([new AiController(l.ai), new AiController(l.ai)], [c, { ...c, lefty: true }], { bestOf: 3, seed: 4 });
    let changes = 0, began = 0, spot = '';
    const where = () => JSON.stringify(m.players.map((p) => [p.x, p.z]));
    for (let i = 0; i < 240 * 1500 && m.phase !== 'done'; i++) {
      const before = m.phase;
      m.step();
      for (const e of m.events) {
        if (e.type === 'changeEnds') {
          changes++; began = m.time; spot = where();
          expect(m.score.points).toEqual([0, 0]);
          expect(m.server).toBe(m.score.server);
        } else expect(before === 'change' && e.type !== 'serveReady').toBe(false);
      }
      m.events.length = 0;
      if (m.phase === 'change') expect(where()).toBe(spot);
      if (before === 'change' && m.phase !== 'change') {
        expect(m.phase).toBe('ready');
        expect(m.time - began).toBeCloseTo(CHANGE_TIME, 1);
      }
    }
    expect(m.phase).toBe('done');
    expect(changes).toBe(m.score.history.length - 1);
  }, 120000);
});
