import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { sample } from '../src/dev/sample';
import { type Joints, Rig } from '../src/render/rig';
import { AiController, LEVELS } from '../src/sim/ai';
import { Match } from '../src/sim/match';
import type { Shot } from '../src/sim/shots';

const FHS: Shot[] = ['drive', 'loop', 'smash', 'flick', 'lob', 'push', 'chop', 'drop', 'block'];
const BHS: Shot[] = ['drive', 'loop', 'smash', 'chiquita', 'lob', 'push', 'chop', 'drop', 'block'];
const every = [...FHS.map((s) => [s, 'fh'] as const), ...BHS.map((s) => [s, 'bh'] as const), ['saque', 'fh'] as const];

function run(shot: string, hand: 'fh' | 'bh', penhold = false) {
  const rig = new Rig(0, false, penhold), s = sample(shot, hand), f: { t: number; j: Joints; yaw: number; hips: number; wrist: number; ball: { x: number; y: number; z: number } }[] = [];
  for (let i = -216; i <= 130; i++) {
    s.at(i / 240);
    rig.update(s.match, 1 / 240);
    const j = rig.joints, fore = j.hand[1].clone().sub(j.elbow[1]).normalize();
    f.push({ t: i / 240, j, yaw: Math.atan2(-j.torso[0].z, j.torso[0].x), hips: Math.atan2(-j.pelvis[0].z, j.pelvis[0].x), wrist: j.grip.clone().negate().angleTo(fore), ball: s.match.ball.p });
  }
  const at = (t: number) => f.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a));
  return { f, at };
}

describe('técnica dos golpes', () => {
  it.each([['clássica', false], ['caneta', true]])('empunhadura %s: a raquete encontra a bola, o punho não quebra e nada salta', (_, penhold) => {
    const rows = every.map(([shot, hand]) => {
      const { f, at } = run(shot, hand, penhold), c = at(0);
      let v = 0, el = 0, when = 0;
      for (let i = 1; i < f.length; i++) { v = Math.max(v, f[i].j.blade.distanceTo(f[i - 1].j.blade) * 240); const e = f[i].j.elbow[1].distanceTo(f[i - 1].j.elbow[1]) * 240; if (e > el) { el = e; when = f[i].t; } }
      return { id: `${shot}-${hand}`, gap: c.j.blade.distanceTo(c.ball as never), wrist: (Math.max(...f.filter((x) => Math.abs(x.t) < 0.3).map((x) => x.wrist)) * 180) / Math.PI, v, el, when };
    });
    if (process.env.RIG) for (const r of rows) console.log('rig', r.id.padEnd(12), `folga ${(r.gap * 100).toFixed(1)}cm punho ${r.wrist.toFixed(0)}° raquete ${r.v.toFixed(1)}m/s cotovelo ${r.el.toFixed(1)}m/s em ${r.when.toFixed(3)}`);
    for (const r of rows) {
      expect(r.gap, r.id).toBeLessThan(0.06);
      expect(r.wrist, r.id).toBeLessThan(80);
      expect(r.v, r.id).toBeLessThan(24);
      expect(r.el, r.id).toBeLessThan(14);
    }
  });

  it('forehand: o corpo gira, o quadril puxa os ombros, o peso passa e a raquete termina no alto', () => {
    const { at } = run('drive', 'fh'), back = at(-0.13), mid = at(-0.06), hit = at(0), end = at(0.24);
    expect(end.yaw - back.yaw).toBeGreaterThan(1.2);
    expect((mid.hips - back.hips) / (hit.hips - back.hips)).toBeGreaterThan((mid.yaw - back.yaw) / (hit.yaw - back.yaw));
    expect(back.j.hips.x - end.j.hips.x).toBeGreaterThan(0.12);
    expect(back.j.blade.y).toBeLessThan(hit.j.blade.y - 0.12);
    expect(end.j.blade.y).toBeGreaterThan(end.j.neck.y);
    expect(end.j.blade.x).toBeLessThan(hit.j.blade.x - 0.4);
  });
  it('backhand: arma dentro do corpo e abre para fora, com menos giro que o forehand', () => {
    const { at } = run('drive', 'bh'), back = at(-0.13), end = at(0.22);
    expect(back.yaw - end.yaw).toBeGreaterThan(0.5);
    expect(back.yaw - end.yaw).toBeLessThan(1.2);
    expect(end.j.blade.x - back.j.blade.x).toBeGreaterThan(0.6);
    expect(end.j.blade.y).toBeGreaterThan(back.j.blade.y + 0.4);
  });
  it('cozinhada: curta, desce para a frente e termina com a raquete aberta', () => {
    for (const h of ['fh', 'bh'] as const) {
      const { at } = run('push', h), back = at(-0.13), end = at(0.2), n = end.j.normal.clone().multiplyScalar(h === 'fh' ? 1 : -1);
      expect(back.j.blade.y).toBeGreaterThan(end.j.blade.y + 0.15);
      expect(end.j.blade.z).toBeLessThan(back.j.blade.z - 0.2);
      expect(n.y).toBeGreaterThan(0.8);
      expect(Math.abs(end.yaw - back.yaw)).toBeLessThan(0.6);
    }
  });
  it('em partidas de verdade a raquete chega na bola e os membros não dão tranco', () => {
    const gaps: number[] = [], speeds: { v: number; tag: string }[] = [];
    // várias partidas: os picos são smashes e saques, e uma só varia muito com quantos deles saem
    for (const seed of [9, 19, 29]) for (const [l, lefty, penhold] of [[0, false, false], [1, true, false], [3, false, false], [2, false, true]] as const) {
      const o = LEVELS[l], c = { speed: o.speed, forgiveness: 1, pivot: o.ai.pivot };
      const m = new Match([new AiController(o.ai), new AiController(o.ai)], [c, { ...c, lefty }], { bestOf: 7, seed: seed + l });
      const rigs = [new Rig(0, false), new Rig(1, lefty, penhold)], prev: (THREE.Vector3 | null)[] = [null, null];
      for (let i = 0; i < 120 * 60; i++) {
        const seen: { side: 0 | 1; pos: { x: number; y: number; z: number } }[] = [];
        for (let q = 0; q < 2; q++) {
          m.step();
          for (const e of m.events) if (e.type === 'hit') seen.push({ side: e.side, pos: e.pos });
          m.events.length = 0;
        }
        rigs.forEach((r, s) => {
          r.update(m, 1 / 120);
          const el = r.joints.elbow[1], p = m.players[s];
          if (prev[s]) speeds.push({ v: el.distanceTo(prev[s]!) * 120, tag: `${s}${lefty ? ' canhoto' : ''}${penhold ? ' caneta' : ''} ${m.phase} ${p.swing ? `${p.swing.shot} ${(m.time - p.swing.contactAt).toFixed(3)}` : `arma ${p.prep} ${p.plan?.hand} ${p.plan ? (p.plan.time - m.time).toFixed(3) : ''}`}` });
          prev[s] = el.clone();
        });
        for (const h of seen) gaps.push(rigs[h.side].joints.blade.distanceTo(h.pos as THREE.Vector3));
      }
    }
    gaps.sort((a, b) => a - b); speeds.sort((a, b) => b.v - a.v);
    const at = (f: number) => gaps[Math.floor((gaps.length - 1) * f)];
    if (process.env.RIG) console.log('jogo', gaps.length, 'golpes; folga cm', [0.5, 0.9, 0.98, 1].map((f) => (at(f) * 100).toFixed(1)).join(' '), '\njogo cotovelo >14 m/s em', speeds.filter((x) => x.v > 14).length, 'de', speeds.length, '\njogo ' + speeds.filter((_, i) => i % 3 === 0).slice(0, 10).map((x) => `${x.v.toFixed(0)}: ${x.tag}`).join('\njogo '));
    expect(at(0.9)).toBeLessThan(0.12);
    expect(speeds[Math.floor(speeds.length * 0.0005)].v).toBeLessThan(16);
  }, 120000);
});
