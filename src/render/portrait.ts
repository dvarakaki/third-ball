import * as THREE from 'three';
import type { Athlete } from '../athletes';
import { clamp } from '../sim/ball';
import { drawFigure } from './figure';
import { Pen } from './pen';
import type { Joints } from './rig';

type XYZ = [number, number, number];
/** O que se mexe num atleta parado de frente. Tudo descrito como destro; o canhoto é espelhado no fim. */
interface Motion { breath: number; sway: number; twist: number; yaw: number; pitch: number; hand: XYZ; tip: XYZ; lid: number }

const rest = (a: Athlete): Motion => ({
  breath: 0, sway: 0, twist: 0, yaw: 0, pitch: 0, lid: 0,
  // caneteiro segura com a ponta para baixo
  hand: a.penhold ? [0.3, 1.36, -0.22] : [0.335, 1.2, -0.2], tip: a.penhold ? [0.24, -0.97, 0] : [0.2, 0.98, 0],
});

const UPPER = 0.3, FORE = 0.27;
/** Cotovelo que liga ombro e mão, dobrado para fora e para baixo. */
function elbow(s: XYZ, h: XYZ): XYZ {
  const S = new THREE.Vector3(...s), d = new THREE.Vector3(...h).sub(S), D = clamp(d.length(), 0.06, UPPER + FORE - 0.005);
  d.normalize();
  const along = (UPPER * UPPER - FORE * FORE + D * D) / (2 * D), n = new THREE.Vector3(0.3, -0.5, 0.2);
  n.addScaledVector(d, -n.dot(d)).normalize();
  return S.addScaledVector(d, along).addScaledVector(n, Math.sqrt(Math.max(0, UPPER * UPPER - along * along))).toArray();
}

/** Atleta de frente. `armed` ergue a raquete. */
function pose(a: Athlete, armed: boolean, q: Motion = rest(a)): Joints {
  const m = a.lefty ? -1 : 1;
  const V = ([x, y, z]: XYZ) => new THREE.Vector3(x * m, y, z);
  const spin = ([x, y, z]: XYZ, t: number): XYZ => [x * Math.cos(t) + z * Math.sin(t), y, z * Math.cos(t) - x * Math.sin(t)];
  const up = (x: number, y: number, z: number, k = 1): XYZ => { const r = spin([x, y, z], q.twist * k); return [r[0] + q.sway, r[1] + q.breath, r[2]]; };
  const frame = (t: number, p = 0) => ([[1, 0, 0], [0, Math.cos(p), Math.sin(p)], [0, Math.sin(p), -Math.cos(p)]] as XYZ[]).map((v) => V(spin(v, t))) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
  const two = (x: number, y: number): [THREE.Vector3, THREE.Vector3] => [V([-x, y, 0]), V([x, y, 0])];
  const hand: XYZ = armed ? [q.hand[0] + q.sway, q.hand[1] + q.breath, q.hand[2]] : [0.29, 0.82, 0];
  const tip = V(armed ? q.tip : [0.24, -0.97, 0]).normalize(), shoulder = up(0.185, 1.345, 0);
  return {
    hips: V([q.sway * 0.4, 0.9, 0]), neck: V(up(0, 1.43, 0)), head: V(up(0, 1.585, -0.02, 0)),
    shoulder: [V(up(-0.185, 1.345, 0)), V(shoulder)], elbow: [V(up(-0.27, 1.08, 0.02)), V(armed ? elbow(shoulder, hand) : [0.27, 1.07, 0])],
    hand: [V(up(-0.24, 0.84, -0.06, 0.6)), V(hand)],
    hip: two(0.09, 0.87), knee: two(0.1, 0.46), ankle: two(0.12, 0.07), toe: two(0.14, 0.03),
    torso: frame(q.twist), pelvis: frame(q.twist * 0.3), face: frame(q.yaw, q.pitch), lid: q.lid,
    blade: V(hand).addScaledVector(tip, 0.17), normal: V([-0.15, 0.05, -1]).normalize(), grip: tip.negate(),
  };
}

type Shot = 'face' | 'hero';
const WIDE = 1.6;
/** Folha em branco com a câmera de retrato. `turn` 1 fica à esquerda da tela, -1 à direita. */
function easel(a: Athlete, size: number, shot: Shot, turn: 1 | -1) {
  const canvas = document.createElement('canvas'), k = Math.min(3, Math.max(2, devicePixelRatio));
  // o quadro do atleta inteiro é mais largo: a raquete armada cabe
  const wide = shot === 'hero' ? WIDE : 1;
  canvas.width = size * wide * k;
  canvas.height = size * k;
  const c = canvas.getContext('2d')!, pen = new Pen(c);
  c.scale(k, k);
  c.lineCap = c.lineJoin = 'round';
  const hero = shot === 'hero';
  const cam = new THREE.PerspectiveCamera(hero ? 18.5 : 13, 1, 0.1, 20);
  // a raquete do lado de lá da câmera precisa de mais espaço no quadro
  const m = a.lefty ? -1 : 1, x = hero ? (m === turn ? 0.03 : 0.12) * m : 0;
  cam.position.set(x + (hero ? 0.95 : 0.55) * turn, hero ? 1.5 : 1.68, hero ? -2.75 : -2.6);
  cam.lookAt(x, hero ? 1.38 : 1.555, 0);
  cam.updateMatrixWorld();
  pen.look(cam, size * wide, size);
  return { canvas, c, pen, cam };
}

/** Retrato parado, com o mesmo desenho do jogo: rosto e ombros, ou da cintura para cima. */
export function portrait(a: Athlete, size: number, shot: Shot = 'face', turn: 1 | -1 = 1): HTMLCanvasElement {
  const { canvas, pen, cam } = easel(a, size, shot, turn);
  drawFigure(pen, pose(a, shot === 'hero'), a.look, cam.position);
  return canvas;
}
