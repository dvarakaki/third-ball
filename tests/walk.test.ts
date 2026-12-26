import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Rig } from '../src/render/rig';
import { Walk } from '../src/render/walk';
import { NET, TABLE } from '../src/sim/constants';
import { CHANGE_TIME, type Match } from '../src/sim/match';

const FROMS = [{ x: -0.2, z: 2 }, { x: 1.1, z: 1.7 }, { x: -1.4, z: 3.1 }], TO = { x: 0.42, z: 1.95 };
const all = FROMS.flatMap((from) => ([1, -1] as const).map((way) => ({ from, way, walk: new Walk(from, TO, way) })));

describe('caminhada da troca de lado', () => {
  it('sai de onde o ponto acabou, dá a volta sem esbarrar na mesa e chega de frente para ela', () => {
    for (const { from, way, walk } of all) {
      const a = walk.at(0), b = walk.at(CHANGE_TIME);
      expect(Math.hypot(a.x - from.x, a.z - from.z)).toBeLessThan(0.01);
      expect(Math.hypot(b.x + TO.x, b.z + TO.z)).toBeLessThan(0.01);
      expect(a.heading).toBeCloseTo(0);
      expect(b.heading).toBeCloseTo(way * Math.PI);
      let last = a;
      for (let t = 0; t <= CHANGE_TIME; t += 1 / 60) {
        const p = walk.at(t);
        const gap = Math.hypot(Math.max(0, Math.abs(p.x) - TABLE.halfW), Math.max(0, Math.abs(p.z) - TABLE.halfL));
        expect(gap, `${t}`).toBeGreaterThan(0.3);
        expect(Math.hypot(Math.abs(p.x) - NET.halfW, p.z), `${t}`).toBeGreaterThan(0.5); // poste da rede
        expect(Math.hypot(p.x - last.x, p.z - last.z) * 60).toBeLessThan(2.6);
        expect(Math.abs(p.heading - last.heading) * 60).toBeLessThan(9);
        last = p;
      }
    }
  });
  it('sempre tem um pé no chão, que não escorrega, e termina com os dois', () => {
    for (const { walk } of all) {
      const now = [new THREE.Vector3(), new THREE.Vector3()], old = [new THREE.Vector3(), new THREE.Vector3()];
      for (let t = 0; t <= CHANGE_TIME; t += 1 / 120) {
        ([-1, 1] as const).forEach((s, i) => { old[i].copy(now[i]); walk.foot(t, s, now[i]); });
        if (t > 0) expect(Math.min(...now.map((f, i) => f.distanceTo(old[i]))), `${t}`).toBeLessThan(1e-9);
      }
      const end = walk.at(CHANGE_TIME);
      for (const f of now) expect(Math.hypot(f.x - end.x, f.z - end.z)).toBeLessThan(0.2);
    }
  });
  it('o corpo não salta quando a quadra completa a meia volta', () => {
    for (const lefty of [false, true]) for (const side of [0, 1] as const) {
      const k = side ? -1 : 1, me = { x: TO.x * k, z: TO.z * k, vx: 0, vz: 0, plan: null, swing: null, prep: 'drive' };
      const m = { time: 0, phase: 'change', phaseTime: 0, server: 1 - side, players: [me, me], ball: { p: { x: 0, y: 1, z: 0 } } };
      const rig = new Rig(side, lefty), walk = new Walk(FROMS[0], TO, 1);
      for (; m.phaseTime < CHANGE_TIME; m.phaseTime += 1 / 120, m.time += 1 / 120) rig.update(m as unknown as Match, 1 / 120, walk);
      const { hips, head, ankle } = rig.joints, before = [hips, head, ...ankle].map((v) => new THREE.Vector3(-v.x, v.y, -v.z));
      rig.turnAround();
      m.phase = 'over';
      rig.update(m as unknown as Match, 1 / 120);
      const j = rig.joints;
      [j.hips, j.head, ...j.ankle].forEach((v, i) => expect(v.distanceTo(before[i]), `${side} ${lefty} ${i}`).toBeLessThan(0.03));
    }
  });
});
