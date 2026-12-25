import { type Ball, type BallEvent, type V3, clamp, fly, len, lerp, stepBall } from './ball';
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

interface ServeTry { ok: boolean; x2: number; z2: number; t2: number; clear: number }

function tryServe(from: V3, v: V3, spin: V3): ServeTry {
  const b: Ball = { p: { ...from }, v: { ...v }, w: { ...spin } };
  const own = from.z > 0 ? 0 : 1;
  const ev: BallEvent[] = [];
  let bounces = 0;
  let clear = -1;
  const fail: ServeTry = { ok: false, x2: 0, z2: 0, t2: 0, clear };
  for (let i = 0; i < 360; i++) {
    const pz = b.p.z, py = b.p.y;
    ev.length = 0;
    stepBall(b, DT, ev);
    if (pz * b.p.z < 0) clear = lerp(py, b.p.y, pz / (pz - b.p.z)) - NET.top - BALL.r;
    for (const e of ev) {
      if (e.type !== 'table') return fail;
      if (bounces === 0) {
        if (e.side !== own) return fail;
        bounces = 1;
      } else {
        return e.side === own ? fail : { ok: true, x2: e.x, z2: e.z, t2: (i + 1) * DT, clear };
      }
    }
    if (b.p.y < TABLE.top - 0.1) return fail;
    // já passou da rede baixo demais, ou voltou: não adianta continuar
    if (clear < 0 && b.p.z * from.z < 0) return fail;
  }
  return fail;
}

/** Saque: quica no próprio lado, passa a rede e quica no alvo. Busca em grade + refinamento local. */
export function solveServe(from: V3, spin: V3, target: Target, margin = 0.015): V3 {
  const dir = -Math.sign(from.z);
  const dz = Math.abs(target.z - from.z);
  const slope = (target.x - from.x) / dz;
  const cost = (s: ServeTry) =>
    !s.ok || s.clear < margin ? Infinity : Math.abs(s.z2 - target.z) + 0.25 * s.clear;
  let bz = 4, by = -1, bc = Infinity, vxk = slope;
  const probe = (vz: number, vy: number) => {
    const c = cost(tryServe(from, { x: vz * vxk, y: vy, z: dir * vz }, spin));
    if (c < bc) { bc = c; bz = vz; by = vy; }
  };
  for (let vz = 1.8; vz <= 9.5; vz += 0.5) for (let vy = -3.6; vy <= 1.4; vy += 0.35) probe(vz, vy);
  for (let pass = 0; pass < 2; pass++) {
    for (let h = 0.24; h > 0.01; h *= 0.5) {
      const cz = bz, cy = by;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) probe(cz + i * h, cy + j * h);
    }
    for (let i = 0; i < 4; i++) {
      const s = tryServe(from, { x: bz * vxk, y: by, z: dir * bz }, spin);
      if (!s.ok) break;
      vxk += (target.x - s.x2) / dz;
    }
    bc = cost(tryServe(from, { x: bz * vxk, y: by, z: dir * bz }, spin));
  }
  return { x: bz * vxk, y: by, z: dir * bz };
}

