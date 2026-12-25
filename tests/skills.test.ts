import { describe, expect, it } from 'vitest';
import { ATHLETES } from '../src/athletes';

const all = Object.values(ATHLETES);
const mean = (a: (typeof all)[number]) => { const v = Object.values(a.skills); return v.reduce((t, n) => t + n, 0) / v.length; };

describe('notas', () => {
  it('ficam de 0 a 99 e viram a física do atleta', () => {
    for (const a of all) {
      for (const v of [a.overall, ...Object.values(a.skills)]) expect(Number.isInteger(v) && v >= 0 && v <= 99, a.id).toBe(true);
      for (const k of ['fh', 'bh', 'spin', 'control', 'feet'] as const) expect(a.style[k], `${a.id} ${k}`).toBeCloseTo(1 + (a.skills[k] - 90) / 100);
    }
  });
  it('Ma Long tem o melhor forehand e Fan Zhendong o melhor backhand, sozinhos no máximo', () => {
    expect(all.filter((a) => a.skills.fh === 99).map((a) => a.id)).toEqual(['malong']);
    expect(all.filter((a) => a.skills.bh === 99).map((a) => a.id)).toEqual(['fan']);
  });
  it('quem tem overall maior tem notas melhores na média', () => {
    for (const a of all) for (const b of all) if (a.overall > b.overall) expect(mean(a), `${a.id} x ${b.id}`).toBeGreaterThan(mean(b));
  });
});
