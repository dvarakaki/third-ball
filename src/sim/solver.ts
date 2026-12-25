import { type Ball, type V3, clamp, fly, len, lerp } from './ball';
import { BALL, CONTACT_Y, DT, NET, TABLE } from './constants';

export interface Flight { v: V3; T: number; netClear: number; ownClear: boolean }
export interface Target { x: number; z: number }

/**
 * Método do tiro (shooting): acha a velocidade inicial que leva a bola de `from`
 * até `target` em T segundos, com arrasto e Magnus reais.
 */
export function flyTo(from: V3, spin: V3, target: Target, T: number): Flight {
  const n = Math.max(8, Math.round(T / DT));
  T = n * DT;
  const v: V3 = {
    x: (target.x - from.x) / T,
    y: (CONTACT_Y - from.y) / T + 0.5 * 9.81 * T,
    z: (target.z - from.z) / T,
  };
  let netClear = Infinity;
  let ownClear = true;
  for (let it = 0; it < 14; it++) {
    const b: Ball = { p: { ...from }, v: { ...v }, w: { ...spin } };
    netClear = Infinity;
    ownClear = true;
    for (let i = 0; i < n; i++) {
      const pz = b.p.z, py = b.p.y;
      fly(b, DT);
      if (pz * b.p.z <= 0 && pz !== b.p.z) netClear = lerp(py, b.p.y, pz / (pz - b.p.z)) - NET.top - BALL.r;
      const own = b.p.z * from.z > 0 && Math.abs(b.p.z) < TABLE.halfL + BALL.r && Math.abs(b.p.x) < TABLE.halfW + BALL.r;
      if (own && b.p.y < CONTACT_Y + 0.005) ownClear = false;
    }
    const ex = target.x - b.p.x, ey = CONTACT_Y - b.p.y, ez = target.z - b.p.z;
    if (Math.abs(ex) + Math.abs(ey) + Math.abs(ez) < 0.002) break;
    v.x += ex / T;
    v.y += ey / T;
    v.z += ez / T;
  }
  return { v, T, netClear, ownClear };
}

export interface ShotSpec { power: number; tSlow: number; vMax: number; netMargin: number }

/** Golpe de rali: a potência interpola entre o voo lento e o mais rápido fisicamente possível. */
export function solveShot(from: V3, spin: V3, target: Target, s: ShotSpec): Flight {
  const ok = (f: Flight) => f.ownClear && f.netClear >= s.netMargin && len(f.v) <= s.vMax;
  let hi = 1.2, lo = 0.12;
  let best = flyTo(from, spin, target, hi);
  for (let i = 0; i < 8; i++) {
    const m = (hi + lo) / 2;
    const f = flyTo(from, spin, target, m);
    if (ok(f)) { hi = m; best = f; } else lo = m;
  }
  // interpola em velocidade (1/T), para a carga ser sentida de forma linear
  const T = 1 / lerp(1 / Math.max(s.tSlow, hi), 1 / hi, clamp(s.power, 0, 1));
  if (T - hi < DT) return best;
  const f = flyTo(from, spin, target, T);
  return f.ownClear && f.netClear >= s.netMargin * 0.5 ? f : best;
}
