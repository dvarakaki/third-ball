import * as THREE from 'three';
import type { Athlete } from '../athletes';
import { clamp, lerp } from '../sim/ball';
import { drawFigure } from './figure';
import { Pen } from './pen';
import type { Joints } from './rig';

type XYZ = [number, number, number];
/** O que se mexe num atleta parado de frente. Tudo descrito como destro; o canhoto é espelhado no fim. */
interface Motion { breath: number; sway: number; twist: number; yaw: number; pitch: number; hand: XYZ; tip: XYZ; lid: number }

const mix = (a: XYZ, b: XYZ, t: number): XYZ => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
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
  const cam = new THREE.PerspectiveCamera(hero ? 18.5 : 10.8, 1, 0.1, 20);
  // a raquete do lado de lá da câmera precisa de mais espaço no quadro
  const m = a.lefty ? -1 : 1, x = hero ? (m === turn ? 0.03 : 0.12) * m : 0;
  cam.position.set(x + (hero ? 0.95 : 0.55) * turn, hero ? 1.5 : 1.68, hero ? -2.75 : -2.6);
  cam.lookAt(x, hero ? 1.38 : 1.6, 0);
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

/** Instantes do golpe, em segundos: arma, bate, termina, volta. */
export const CONTACT = 0.36;
const KEYS = [0, 0.24, CONTACT, 0.52, 1.05];
const SIZE = 420;

/** Atleta vivo do menu: respira, pisca, acompanha algo com o olhar e solta um forehand quando pedem. */
export class Hero {
  readonly canvas: HTMLCanvasElement;
  /** Ponto de contato do golpe, em fração do quadro. */
  readonly contact: { x: number; y: number };
  private e: ReturnType<typeof easel>;
  private t0 = -9;
  private yaw = 0;
  private pitch = 0;
  private seed = Math.random() * 10;

  constructor(readonly a: Athlete, private turn: 1 | -1) {
    this.e = easel(a, SIZE, 'hero', turn);
    this.canvas = this.e.canvas;
    const p = this.e.pen.at(pose(a, true, this.motion(CONTACT, 0)).blade);
    this.contact = { x: p.x / (SIZE * WIDE), y: p.y / SIZE };
    this.draw(0, 0, null);
  }
  swing(t: number): void { this.t0 = t; }

  /** `u`: segundos desde o começo do golpe. */
  private motion(u: number, t: number): Motion {
    const r = rest(this.a), pen = !!this.a.penhold;
    const hands: XYZ[] = [r.hand, [0.44, 1.0, 0.1], [0.26, 1.2, -0.36], [-0.02, 1.22, -0.36], r.hand];
    const tips: XYZ[] = [r.tip, pen ? [0.6, -0.75, 0.3] : [0.8, 0.1, 0.45], pen ? [0.45, -0.8, -0.4] : [0.6, 0.65, -0.35], pen ? [-0.5, -0.6, -0.6] : [-0.72, 0.62, -0.3], r.tip];
    const twists = [0, -0.55, 0.12, 0.45, 0];
    const i = KEYS.findIndex((k, n) => u >= k && u < (KEYS[n + 1] ?? -1));
    if (i >= 0) {
      const x = (u - KEYS[i]) / (KEYS[i + 1] - KEYS[i]), s = i === 1 ? x * x : i === 2 ? x * (2 - x) : x * x * (3 - 2 * x);
      r.hand = mix(hands[i], hands[i + 1], s);
      r.tip = mix(tips[i], tips[i + 1], s);
      r.twist = lerp(twists[i], twists[i + 1], s);
    }
    const w = t + this.seed, idle = Math.sin(w * 1.25);
    r.breath = Math.sin(w * 2.1) * 0.005;
    r.sway = Math.sin(w * 0.8) * 0.011;
    r.twist += Math.sin(w * 0.8 + 0.6) * 0.035;
    r.hand = [r.hand[0], r.hand[1] + idle * 0.012, r.hand[2]];
    r.tip = [r.tip[0] + idle * 0.07, r.tip[1], r.tip[2]];
    const b = w % 3.7;
    r.lid = b < 0.13 || (b > 0.3 && b < 0.4 && w % 11 < 3.7) ? 1 : 0;
    return r;
  }

  /** `gaze`: para onde olhar, em quadros a partir do rosto (x para a direita, y para cima). */
  draw(t: number, dt: number, gaze: { x: number; y: number } | null): void {
    const { c, pen, cam, canvas } = this.e, k = 1 - Math.exp(-dt * 7), m = this.a.lefty ? -1 : 1;
    // sem alvo, olha um pouco para o adversário
    this.yaw += ((gaze ? clamp(gaze.x * 0.6, -0.42, 0.42) : 0.18 * this.turn) - this.yaw) * k;
    this.pitch += ((gaze ? clamp(gaze.y * 0.5, -0.3, 0.25) : 0) - this.pitch) * k;
    const q = this.motion(t - this.t0, t);
    q.yaw = this.yaw * m;
    q.pitch = this.pitch;
    c.clearRect(0, 0, canvas.width, canvas.height);
    drawFigure(pen, pose(this.a, true, q), this.a.look, cam.position);
  }
}
