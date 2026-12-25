import { describe, expect, it } from 'vitest';
import { type BallEvent, makeBall, stepBall, v3 } from '../src/sim/ball';
import { CONTACT_Y, DT } from '../src/sim/constants';
import { solveServe, solveShot } from '../src/sim/solver';
import { sgn, spinVector } from '../src/sim/strokes';

const run = (from: { x: number; y: number; z: number }, v: { x: number; y: number; z: number }, w: { x: number; y: number; z: number }, n = 480) => {
  const b = { p: { ...from }, v: { ...v }, w: { ...w } };
  const ev: BallEvent[] = [];
  for (let i = 0; i < n; i++) stepBall(b, DT, ev);
  return ev;
};

describe('física da bola', () => {
  it('quique segue a ITTF: 30 cm de queda -> 24 a 26 cm', () => {
    const b = makeBall();
    b.p = v3(0, CONTACT_Y + 0.3, 0.7);
    let max = 0, hit = false;
    const ev: BallEvent[] = [];
    for (let i = 0; i < 160; i++) {
      stepBall(b, DT, ev);
      if (ev.length === 1) { hit = true; max = Math.max(max, b.p.y - CONTACT_Y); }
    }
    expect(hit).toBe(true);
    expect(max).toBeGreaterThan(0.235);
    expect(max).toBeLessThan(0.262);
  });

  it('topspin mergulha e backspin flutua', () => {
    const land = (wx: number) => {
      const e = run(v3(0, 1.1, 1.5), v3(0, 1, -7), v3(wx, 0, 0)).find((x) => x.type === 'table' || x.type === 'floor') as { z: number };
      return e.z;
    };
    // golpe rumo a -z: topspin = w.x negativo
    expect(land(-300)).toBeGreaterThan(land(0) + 0.1);
    expect(land(300)).toBeLessThan(land(0) - 0.1);
  });

  it('efeito lateral curva para o lado pedido, dos dois lados da mesa', () => {
    for (const s of [0, 1] as const)
      for (const side of [-1, 1]) {
        const k = sgn(s);
        const b = { p: v3(0, 1.5, 1.5 * k), v: v3(0, 1, -7 * k), w: spinVector(s, 0, side * 300) };
        for (let i = 0; i < 80; i++) stepBall(b, DT);
        expect(Math.sign(b.p.x * k)).toBe(side);
      }
  });

  it('topspin acelera no quique e backspin freia', () => {
    const after = (wx: number) => {
      const b = { p: v3(0, CONTACT_Y + 0.01, -0.5), v: v3(0, -3, -5), w: v3(wx, 0, 0) };
      for (let i = 0; i < 4; i++) stepBall(b, DT);
      return -b.v.z;
    };
    expect(after(-500)).toBeGreaterThan(after(0));
    expect(after(300)).toBeLessThan(after(0));
  });
});

describe('solver', () => {
  it('acerta o alvo passando a rede para vários contatos e efeitos', () => {
    for (const y of [0.7, 0.9, 1.1, 1.3])
      for (const wx of [-700, -300, 0, 350])
        for (const x of [-0.6, 0.6]) {
          const from = v3(0.3, y, 1.7);
          const w = v3(wx, 60, 0);
          const f = solveShot(from, w, { x, z: -1.1 }, { power: 0.7, tSlow: 0.6, vMax: 18, netMargin: 0.03 });
          const e = run(from, f.v, w)[0];
          expect(e.type).toBe('table');
          if (e.type === 'table') {
            expect(Math.abs(e.x - x)).toBeLessThan(0.03);
            expect(Math.abs(e.z + 1.1)).toBeLessThan(0.05);
          }
        }
  });

  it('saque quica nos dois lados e cai perto do alvo', () => {
    for (const wx of [-300, 0, 250])
      for (const wy of [-200, 0, 200])
        for (const z of [-0.45, -0.8, -1.2])
          for (const s of [1, -1]) {
            const from = v3(-0.4 * s, 0.98, 1.55 * s);
            const w = v3(wx * s, wy, 0);
            const v = solveServe(from, w, { x: 0.4 * s, z: z * s });
            const e = run(from, v, w).slice(0, 2);
            expect(e.map((q) => q.type)).toEqual(['table', 'table']);
            const [a, b] = e;
            if (a.type === 'table' && b.type === 'table') {
              expect(a.z * s).toBeGreaterThan(0);
              expect(Math.abs(b.z - z * s)).toBeLessThan(0.12);
              expect(Math.abs(b.x - 0.4 * s)).toBeLessThan(0.08);
            }
          }
  });
});
