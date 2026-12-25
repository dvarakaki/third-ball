import type { Match } from '../sim/match';
import { FAMILY, type Shot } from '../sim/shots';

/** Uma bola só: monta o pedaço da partida que o esqueleto lê, com contato em t = 0. */
export function sample(name: string, hand: 'fh' | 'bh', charge = 0.8, lefty = false): { match: Match; at(t: number): void } {
  const serve = name === 'saque', shot = (serve ? 'drive' : name) as Shot;
  const short = shot === 'flick' || shot === 'chiquita' || shot === 'drop', high = shot === 'smash';
  const px = 0, pz = short ? 1.55 : 1.95;
  const pos = serve ? { x: 0.12, y: 0.99, z: pz - 0.42 } : { x: px + (hand === 'fh' ? 0.52 : -0.16), y: high ? 1.36 : shot === 'lob' || shot === 'chop' ? 0.85 : 1, z: pz - 0.48 };
  if (lefty) pos.x *= -1;
  const T = 10, plan = { id: 1, time: T, pos, incomingTop: 0, pressure: 0, hand, zone: hand, pivot: false, kind: 'normal', rise: 0 };
  const swing = { type: FAMILY[shot], shot, hand, charge, start: T - 0.12, contactAt: T, pos, timing: 0, quality: 1, sideSpin: 0, aim: { x: 0, z: -1 }, done: false, serve };
  const me = { x: px, z: pz, vx: 0, vz: 0, plan: null as unknown, swing: null as unknown, hold: null, charge: 0, hand, prep: shot, racket: null, home: 2 };
  const m = { time: 0, phase: 'rally', phaseTime: 0, server: serve ? 0 : 1, players: [me, me], ball: { p: { ...pos }, v: { x: 0, y: 0, z: 4 }, w: { x: 0, y: 0, z: 0 } } };
  return {
    match: m as unknown as Match,
    at(t) {
      m.time = T + t;
      me.plan = !serve && t > -0.7 && t < 0 ? plan : null;
      me.swing = t >= -0.12 && t < 0.28 ? swing : null;
      if (serve) { m.phase = t < -0.6 ? 'ready' : t < 0 ? 'toss' : 'rally'; m.phaseTime = Math.max(0, t + 0.6); }
      const v = t < 0 ? { x: 0.3, y: serve ? -3 : -0.5, z: serve ? 0 : 4 } : { x: -0.8, y: 1, z: -7 };
      m.ball.p = { x: pos.x + v.x * t, y: pos.y + v.y * t, z: pos.z + v.z * t };
      m.ball.v = v;
    },
  };
}
