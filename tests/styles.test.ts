import { describe, expect, it } from 'vitest';
import { ATHLETES, type AthleteId } from '../src/athletes';
import { type Tally, duel } from './helpers';

const ids = Object.keys(ATHLETES) as AthleteId[];

describe('estilos', () => {
  it('cada um joga do seu jeito', () => {
    // cada atleta enfrenta dois adversários fixos
    const t = Object.fromEntries(ids.map((id) => {
      const [a, b] = ['hugo', 'lin'].map((f, i) => duel(ATHLETES[id], ATHLETES[f as AthleteId], 2, 45, 70 + i)[0]);
      const sum = (f: (q: Tally) => number) => (f(a) + f(b)) / (a.hits + b.hits);
      return [id, { fh: sum((q) => q.fh), pivot: sum((q) => q.pivot), z: sum((q) => q.z), spin: sum((q) => q.spin), speed: sum((q) => q.speed), chiquita: sum((q) => q.shots.chiquita ?? 0), push: sum((q) => (q.shots.push ?? 0) + (q.shots.drop ?? 0)) }];
    })) as Record<AthleteId, Record<'fh' | 'pivot' | 'z' | 'spin' | 'speed' | 'chiquita' | 'push', number>>;
    if (process.env.STYLE) console.table(t);
    const rank = (k: keyof (typeof t)['hugo']) => [...ids].sort((a, b) => t[b][k] - t[a][k]);
    expect(rank('fh')[0]).toBe('alexis');
    expect(rank('pivot')[0]).toBe('alexis');
    expect(rank('z').at(-1)).toBe('harimoto');
    expect(rank('spin')[0]).toBe('truls');
    expect(rank('push').slice(0, 2).sort()).toEqual(['malong', 'truls']);
    expect(t.hugo.z).toBeGreaterThan(t.harimoto.z + 0.15);
    expect(t.wang.chiquita).toBeGreaterThan(t.alexis.chiquita);
    expect(t.fan.speed).toBeGreaterThan(t.malong.speed);
  }, 120000);
});
