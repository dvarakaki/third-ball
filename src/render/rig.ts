import * as THREE from 'three';
import { clamp, lerp } from '../sim/ball';
import type { Match, Swing } from '../sim/match';
import type { Side } from '../sim/rules';
import { sgn } from '../sim/strokes';
import { type Feet, type Key, LOSE, READY, READY_FEET, SERVE, SERVE_READY, type Stroke, WALK, WIN, strokeOf } from './poses';
import type { Walk } from './walk';

/** Distância do centro da lâmina até a mão. */
const HAND_OFFSET = 0.17;
const UPPER_ARM = 0.3, FOREARM = 0.27, THIGH = 0.46, SHIN = 0.46, TRUNK = 0.53, SHOULDER = 0.185;
/** Tempo da raquete para a frente até o contato. */
const FORWARD = 0.13;
/** O punho não dobra mais que isto em relação ao antebraço (rad). */
const WRIST = 1.35;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

/**
 * Pose do corpo inteiro. Os vetores ficam no referencial do peito (giram com os ombros):
 * por isso, ao girar o tronco, o braço vai junto e a raquete anda em arco, como no golpe real.
 */
interface Body { hand: THREE.Vector3; tip: THREE.Vector3; face: THREE.Vector3; elbow: THREE.Vector3; free: THREE.Vector3; n: number[] }
/** Índices em `n`: ombros, quadril, joelhos, tronco, lado, peso. */
const YAW = 0, HIPS = 1, WEIGHT = 5;
const VECS = ['hand', 'tip', 'face', 'elbow', 'free'] as const;

const cache = [new Map<Key, Body>(), new Map<Key, Body>()];
/** Caneteiro segura a raquete como uma caneta: a ponta cai para o chão em vez de apontar para o lado. */
const penTip = ([x, y, z]: Key['tip']): Key['tip'] => [x * 0.6, y * 0.45 - 0.62, z * 0.6 - 0.1];
/** `flip`: no backhand quem bate é a outra borracha; guardamos sempre a normal da de forehand. */
function pose(k: Key, flip: boolean, pen: boolean): Body {
  const memo = cache[pen ? 1 : 0];
  let b = memo.get(k);
  if (!b) {
    const f = (v: readonly number[]) => V(v[0], v[1], v[2]).applyAxisAngle(UP, -k.yaw);
    b = { hand: f(k.hand), tip: f(pen ? penTip(k.tip) : k.tip).normalize(), face: f(k.face).normalize().multiplyScalar(flip ? -1 : 1), elbow: f(k.elbow).normalize(), free: f(k.free), n: [k.yaw, k.hips, k.crouch, k.lean, k.side, k.weight] };
    memo.set(k, b);
  }
  return b;
}
const copy = (b: Body): Body => ({ hand: b.hand.clone(), tip: b.tip.clone(), face: b.face.clone(), elbow: b.elbow.clone(), free: b.free.clone(), n: [...b.n] });
function blend(out: Body, a: Body, b: Body, t: number, wrist = t): void {
  for (const k of VECS) out[k].lerpVectors(a[k], b[k], k === 'tip' || k === 'face' ? wrist : t);
  out.tip.normalize(); out.face.normalize(); out.elbow.normalize();
  for (let i = 0; i < out.n.length; i++) out.n[i] = lerp(a.n[i], b.n[i], t);
}
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Curva por dois pontos com a velocidade dada em cada ponta. */
function hermite(out: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, ma: THREE.Vector3, mb: THREE.Vector3, t: number): void {
  const t2 = t * t, t3 = t2 * t;
  out.set(0, 0, 0).addScaledVector(a, 2 * t3 - 3 * t2 + 1).addScaledVector(b, 3 * t2 - 2 * t3).addScaledVector(ma, t3 - 2 * t2 + t).addScaledVector(mb, t3 - t2);
}

const tmpA = V(), tmpB = V(), tmpC = V(), tmpE = V();
/** IK analítica de dois ossos. `pole` indica para onde o cotovelo/joelho aponta. */
function ik(root: THREE.Vector3, end: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3, mid: THREE.Vector3): void {
  const d = tmpA.subVectors(end, root);
  let dist = d.length();
  const max = (l1 + l2) * 0.999;
  if (dist > max) { end.copy(root).addScaledVector(d, max / dist); dist = max; d.subVectors(end, root); }
  d.normalize();
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  tmpB.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
  mid.copy(root).addScaledVector(d, a).addScaledVector(tmpB, h);
}

interface Foot { cur: THREE.Vector3; from: THREE.Vector3; to: THREE.Vector3; t: number; local: THREE.Vector3 }
type Two = [THREE.Vector3, THREE.Vector3];
type Frame = [THREE.Vector3, THREE.Vector3, THREE.Vector3];

/** Articulações no mundo, prontas para desenhar. Índice 0 = lado livre, 1 = lado da raquete. */
export interface Joints {
  hips: THREE.Vector3; neck: THREE.Vector3; head: THREE.Vector3;
  shoulder: Two; elbow: Two; hand: Two; hip: Two; knee: Two; ankle: Two; toe: Two;
  /** Direita, cima e frente do tronco, do quadril e da cabeça. */
  torso: Frame; pelvis: Frame; face: Frame;
  /** Olhos fechados (1). Só os retratos piscam. */
  lid?: number;
  /** `normal` é a da borracha de forehand. */
  blade: THREE.Vector3; normal: THREE.Vector3; grip: THREE.Vector3;
}
/** Golpe em andamento. Continua até a terminação acabar, mesmo depois de a simulação esquecê-lo. */
interface Act { sw: Swing; st: Stroke; back: Body; hit: Body; end: Body; from: Body; t0: number }

/** Esqueleto procedural: lê a partida e produz a pose. Não sabe nada sobre desenho. */
export class Rig {
  joints!: Joints;
  mood = 0;
  private cur: Body;
  private act: Act | null = null;
  private lastSwing: Swing | null = null;
  private yaw = 0;
  private pitch = 0;
  private bounce = 0;
  /** Quanto o tronco se esticou atrás de uma bola longe. */
  private reach = V();
  /** Tempo desde o último golpe ou troca de lado. */
  private calm = 1;
  private planned: 'fh' | 'bh' | undefined;
  private pole = V(0.6, -0.8, 0);
  private stance: Feet = { ...READY_FEET };
  private handL = V(-0.3, 1, -0.3);
  private feet: [Foot, Foot];
  /** Onde o corpo está, no mundo. */
  readonly spot = { x: 0, z: 0 };
  /** Giro do corpo em relação a quem está de frente para a mesa. Só muda na troca de lado. */
  private heading = 0;
  /** -1 para canhotos: tudo é animado destro e espelhado. */
  private readonly m: 1 | -1;

  constructor(readonly side: Side, lefty: boolean, private readonly penhold = false) {
    this.cur = copy(pose(READY, false, penhold));
    this.m = lefty ? -1 : 1;
    const mk = (x: number): Foot => {
      const p = V(x * sgn(side) * this.m, 0, 2 * sgn(side));
      return { cur: p.clone(), from: p.clone(), to: p.clone(), t: 1, local: V() };
    };
    this.feet = [mk(-0.3), mk(0.3)];
  }

  private toLocal(w: { x: number; y: number; z: number }, px: number, pz: number, out: THREE.Vector3): THREE.Vector3 {
    const k = sgn(this.side), x = (w.x - px) * k, z = (w.z - pz) * k, c = Math.cos(this.heading), s = Math.sin(this.heading);
    return out.set((x * c - z * s) * this.m, w.y, x * s + z * c);
  }
  /** Direção do corpo -> direção do mundo. */
  private toWorld(q: THREE.Vector3): THREE.Vector3 {
    const k = sgn(this.side), x = q.x * this.m, c = Math.cos(this.heading), s = Math.sin(this.heading);
    return q.set((x * c + q.z * s) * k, q.y, (q.z * c - x * s) * k);
  }
  /** Fim da troca de lado: a quadra girou meia volta, e o que estava preso ao chão gira com ela. */
  turnAround(): void {
    for (const f of this.feet) for (const v of [f.cur, f.from, f.to]) v.set(-v.x, v.y, -v.z);
    this.heading = 0;
  }

  /** `walk`: durante a troca de lado, quem diz onde o corpo está é a caminhada. */
  update(m: Match, dt: number, walk?: Walk): void {
    const s = this.side, k = sgn(s), p = m.players[s], cur = this.cur, way = walk?.at(m.phaseTime);
    const o = way ? { x: way.x * k, z: way.z * k, vx: 0, vz: 0 } : p;
    this.heading = way?.heading ?? 0;
    this.spot.x = o.x;
    this.spot.z = o.z;
    const body = (q: Key, flip = false) => pose(q, flip, this.penhold);
    const ease = (r: number) => 1 - Math.exp(-r * dt);
    this.mood *= Math.exp(-dt * 0.55);
    const relaxed = m.phase === 'over' || m.phase === 'change' || m.phase === 'done';
    const serving = m.server === s && (m.phase === 'ready' || m.phase === 'toss');

    // ---- golpe novo
    if (p.swing && p.swing !== this.lastSwing) {
      const sw = (this.lastSwing = p.swing), st = sw.serve ? SERVE : strokeOf(sw.shot, sw.hand), bh = !sw.serve && sw.hand === 'bh';
      this.act = { sw, st, back: body(st.back, bh), hit: body(st.hit, bh), end: body(st.end, bh), from: copy(cur), t0: Math.max(sw.start, sw.contactAt - FORWARD) };
    }
    let act = this.act;
    // a terminação "respira" um instante antes de voltar à espera
    if (act && m.time > act.sw.contactAt + act.st.follow + (p.plan ? 0.02 : 0.1)) act = this.act = null;

    let hopT = 0, feet: Feet = READY_FEET, u = -1, v = -1;
    if (act) {
      this.calm = 0;
      const { sw, st } = act;
      feet = st.feet;
      if (sw.shot === 'smash') {
        const d = m.time - sw.contactAt;
        hopT = 0.13 * smooth(clamp(1 - Math.abs(d) / (d < 0 ? Math.max(0.05, sw.contactAt - sw.start) : 0.19), 0, 1));
      }
      if (m.time < act.t0) {
        blend(cur, cur, act.back, ease(24));
        act.from = copy(cur);
      } else if (m.time < sw.contactAt) {
        u = clamp((m.time - act.t0) / Math.max(0.02, sw.contactAt - act.t0), 0, 1);
        blend(cur, act.from, act.hit, u ** 1.5, u ** 2.2); // o punho chega por último
        // o quadril sai na frente e puxa os ombros
        cur.n[HIPS] = lerp(act.from.n[HIPS], act.hit.n[HIPS], 1 - (1 - u) ** 1.6);
        cur.n[WEIGHT] = lerp(act.from.n[WEIGHT], act.hit.n[WEIGHT], 1 - (1 - u) ** 1.4);
      } else {
        v = clamp((m.time - sw.contactAt) / st.follow, 0, 1);
        blend(cur, act.hit, act.end, 1 - (1 - v) ** 2.2, 1 - (1 - v) ** 1.8);
      }
    } else {
      let goal = body(READY), rate = 9;
      if (serving) {
        goal = m.phase === 'toss' && m.phaseTime > 0.12 ? body(SERVE.back) : body(SERVE_READY);
        feet = SERVE.feet;
      } else if (walk) {
        // braço e perna do mesmo lado se alternam; ombros e quadril torcem ao contrário um do outro
        const [a, b] = [this.feet[0].local.z, this.feet[1].local.z];
        goal = copy(body(WALK));
        goal.hand.z -= b * 0.5;
        goal.free.z -= a * 0.5;
        goal.n[YAW] = (b - a) * 0.16;
        goal.n[HIPS] = (a - b) * 0.2;
        feet = { w: 0.17, l: 0, r: 0 };
        rate = 12;
      } else if (relaxed) {
        goal = body(this.mood > 0.2 ? WIN : LOSE);
        feet = { w: 0.17, l: 0, r: 0.02 };
        rate = 5;
      } else if (m.phase === 'rally' && p.plan) {
        // arma cedo: vira o corpo assim que a bola sai do outro lado e chega ao fundo na hora de bater
        const st = strokeOf(p.prep, p.plan.hand), left = p.plan.time - m.time;
        const arm = smooth(clamp((0.72 - left) / 0.5, 0, 1));
        const pre = copy(cur);
        blend(pre, goal, body(st.back, p.plan.hand === 'bh'), arm);
        pre.hand.y += 0.07 * Math.sin(Math.PI * arm); // a raquete vai para trás e depois desce
        goal = pre;
        if (arm > 0.15) feet = st.feet;
        rate = 17;
      }
      // sai da terminação (ou troca de golpe) acelerando, sem arrancada
      if (p.plan?.hand !== this.planned) { this.planned = p.plan?.hand; this.calm = Math.min(this.calm, 0.05); }
      this.calm += dt;
      blend(cur, cur, goal, ease(rate * (0.2 + 0.8 * smooth(clamp(this.calm / 0.16, 0, 1)))));
    }
    for (const q of ['w', 'l', 'r'] as const) this.stance[q] = lerp(this.stance[q], feet[q], ease(16));

    // ---- pés: passadas procedurais; a base muda com o golpe
    this.feet.forEach((f, i) => {
      if (walk) {
        walk.foot(m.phaseTime, (i ? 1 : -1) * this.m as 1 | -1, tmpC);
        tmpC.x *= k;
        tmpC.z *= k;
        f.cur.lerp(tmpC, m.phaseTime < 0.35 ? ease(18) : 1); // sai da posição em que o ponto acabou
        f.from.copy(f.cur);
        f.to.copy(f.cur);
        f.t = 1;
        this.toLocal(f.cur, o.x, o.z, f.local);
        return;
      }
      const lx = (i ? 1 : -1) * this.stance.w, lz = i ? this.stance.r : this.stance.l;
      tmpC.set(o.x + lx * k * this.m + o.vx * 0.12, 0, o.z + lz * k + o.vz * 0.12);
      if (f.t >= 1) {
        const o = this.feet[1 - i], off = f.cur.distanceTo(tmpC);
        if (off > 0.5 || (off > 0.1 && o.t >= 0.7)) { f.from.copy(f.cur); f.to.copy(tmpC); f.t = 0; }
      } else {
        f.t = Math.min(1, f.t + dt / 0.13);
        f.to.lerp(tmpC, 0.3);
        f.cur.lerpVectors(f.from, f.to, smooth(f.t));
        f.cur.y = Math.sin(f.t * Math.PI) * 0.06;
      }
      this.toLocal(f.cur, o.x, o.z, f.local);
    });

    // ---- quadril e tronco
    const [tw, hw, crouch, lean, side, weight] = cur.n;
    const moving = clamp(Math.hypot(o.vx, o.vz) / 3, 0, 1);
    this.bounce = lerp(this.bounce, relaxed || act || p.plan ? 0 : 1, ease(8));
    const [fl, fr] = [this.feet[0].local, this.feet[1].local];
    const under = walk ? 0.3 : 1; // andando, o quadril avança por igual e não copia cada pé
    const hips = V(
      (under * (fl.x + fr.x)) / 2 + weight * 0.3 * Math.min(0.42, Math.abs(fr.x - fl.x) / 2),
      0.95 - crouch - 0.1 * lean - 0.03 * moving + this.bounce * Math.sin(m.time * 11 + s * 2) * 0.014 - (walk ? 0.05 * Math.abs(fl.z - fr.z) : 0),
      (under * (fl.z + fr.z)) / 2 + weight * 0.25 * (fr.z - fl.z) + 0.03 + 0.17 * lean,
    );
    const lead = hw * 0.45, bend = V(-Math.sin(lead) * Math.sin(lean) + side + o.vx * k * this.m * 0.02, 0, -Math.cos(lead) * Math.sin(lean));
    const R = V(Math.cos(tw), 0, -Math.sin(tw)), B = V(Math.sin(tw), 0, Math.cos(tw)); // direita e trás do peito
    const chest = (b: THREE.Vector3) => V().addScaledVector(R, b.x).addScaledVector(UP, b.y).addScaledVector(B, b.z);
    const neck = V(), base = V(), up = V(), right = V();
    const trunk = () => {
      const flat = Math.min(0.92, Math.hypot(bend.x, bend.z)), l = Math.hypot(bend.x, bend.z) || 1;
      up.set((bend.x / l) * flat, Math.sqrt(1 - flat * flat), (bend.z / l) * flat);
      neck.copy(hips).addScaledVector(up, TRUNK);
      base.copy(neck).addScaledVector(up, -0.085);
      right.copy(R).addScaledVector(up, -R.dot(up)).normalize();
    };
    if (!act || (u < 0 && v < 0)) this.reach.multiplyScalar(Math.exp(-9 * dt));
    else this.reach.set(0, 0, 0);
    bend.add(this.reach);
    trunk();

    // ---- mão da raquete: curva armação -> bola -> terminação
    const tip = chest(cur.tip), hand = V();
    const place = () => {
      hand.copy(base).add(chest(cur.hand));
      if (!act || u < 0 && v < 0) return;
      const hitTip = act.hit.tip.clone().applyAxisAngle(UP, act.hit.n[YAW]);
      const C = this.toLocal(act.sw.pos, o.x, o.z, V()).addScaledVector(hitTip, -HAND_OFFSET);
      C.y -= hopT;
      const A = V().copy(base).add(chest(act.from.hand));
      const E = act.st.touch ? C.clone().add(V().copy(act.end.hand).applyAxisAngle(UP, act.end.n[YAW])) : V().copy(base).add(chest(act.end.hand));
      const d1 = Math.max(0.02, act.sw.contactAt - act.t0), d2 = act.st.follow;
      const vel = E.clone().sub(A).multiplyScalar(1.7 / (d1 + d2)), sp = vel.length();
      const cap = (d: number, l: number) => Math.min(1, (2.4 * l) / (sp * d + 1e-6));
      if (u >= 0) hermite(hand, A, C, V(), vel.clone().multiplyScalar(d1 * cap(d1, A.distanceTo(C))), u);
      else hermite(hand, C, E, vel.clone().multiplyScalar(d2 * cap(d2, C.distanceTo(E))), V(), v);
    };
    const shoulder = () => V().copy(base).addScaledVector(right, SHOULDER);
    place();
    // bola longe: o tronco vai junto em vez de o braço esticar
    const far = hand.distanceTo(shoulder()) - (UPPER_ARM + FOREARM) * 0.97;
    if (far > 0 && act && (u >= 0 || v >= 0)) {
      this.reach.copy(hand).sub(shoulder()).setY(0).normalize().multiplyScalar(Math.min(0.34, far) * 1.9);
      bend.add(this.reach);
      trunk();
      place();
    }
    if (u >= 0 || v >= 0) cur.hand.copy(hand).sub(base).applyAxisAngle(UP, -tw); // a volta parte de onde a mão está
    const sh: Two = [V().copy(base).addScaledVector(right, -SHOULDER), shoulder()];

    // ---- braço e punho
    const elR = V(), elL = V(), fore = V();
    // o cotovelo tem inércia: não troca de lado de um quadro para o outro
    const axis = hand.clone().sub(sh[1]).normalize(), want = chest(cur.elbow);
    want.addScaledVector(axis, -want.dot(axis)).normalize();
    this.pole.lerp(want, ease(act ? 30 : 16)).addScaledVector(axis, -this.pole.dot(axis));
    if (this.pole.lengthSq() < 0.01) this.pole.copy(want);
    this.pole.normalize();
    const aim = hand.clone().addScaledVector(tip, HAND_OFFSET), free = tip.clone();
    const arm = () => {
      ik(sh[1], hand, UPPER_ARM, FOREARM, this.pole, elR);
      fore.subVectors(hand, elR).normalize();
      tip.copy(free);
      const ang = tip.angleTo(fore);
      if (ang > WRIST) tip.applyAxisAngle(V().crossVectors(tip, fore).normalize(), ang - WRIST);
    };
    arm();
    // punho no limite: a mão compensa, para a lâmina continuar chegando na bola
    const hold = u >= 0 ? smooth(u) : v >= 0 ? 1 - smooth(v) : 0;
    for (let i = 0; i < 4 && hold > 0; i++) {
      tmpC.copy(aim).sub(hand).addScaledVector(tip, -HAND_OFFSET);
      if (tmpC.lengthSq() < 1e-5) break;
      hand.addScaledVector(tmpC, hold);
      arm();
    }
    const blade = hand.clone().addScaledVector(tip, HAND_OFFSET);

    // ---- mão livre
    const goalL = base.clone().add(chest(cur.free));
    let rateL = 22;
    if (serving) {
      this.toLocal({ x: o.x + 0.12 * k * this.m, y: 1.02, z: o.z - 0.42 * k }, o.x, o.z, goalL);
      goalL.y -= m.phase === 'toss' ? 0.06 + clamp(m.phaseTime - 0.25, 0, 0.25) : 0.062;
      if (m.phase === 'toss') goalL.x -= clamp(m.phaseTime - 0.2, 0, 0.3);
      rateL = 16;
    }
    this.handL.lerp(goalL, ease(rateL));
    const handL = this.handL.clone();
    ik(sh[0], handL, UPPER_ARM, FOREARM, chest(tmpE.set(-0.7, -0.7, 0.35)), elL);

    // ---- cabeça: os olhos não saem da bola
    const head = V().copy(neck).addScaledVector(up, 0.06).add(V(0, 0.105, -0.03));
    const look = relaxed ? V(0, 1.1, -2) : this.toLocal(m.ball.p, o.x, o.z, V());
    look.sub(head);
    this.yaw = lerp(this.yaw, clamp(Math.atan2(-look.x, -look.z), Math.max(-0.9, tw - 1.2), Math.min(0.9, tw + 1.2)), ease(14));
    this.pitch = lerp(this.pitch, clamp(Math.atan2(look.y, Math.hypot(look.x, look.z)), -0.6, 0.4), ease(14));
    const turn = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');

    // ---- pernas: joelhos e pés seguem o quadril
    const pr = V(Math.cos(hw), 0, -Math.sin(hw)), pf = V(-Math.sin(hw), 0, -Math.cos(hw)); // direita e frente
    const hip: Two = [V(), V()], knee: Two = [V(), V()], ankle: Two = [V(), V()], toe: Two = [V(), V()];
    for (const i of [0, 1] as const) {
      const f = this.feet[i].local, d = i ? 1 : -1;
      hip[i].copy(hips).addScaledVector(pr, d * 0.09).setY(hips.y - 0.03);
      ankle[i].set(f.x, f.y + 0.075, f.z);
      // calcanhar sai do chão na perna que empurra
      const push = clamp(-weight * d, 0, 1) * Math.abs(hw) * 0.07;
      ankle[i].y += push;
      ik(hip[i], ankle[i], THIGH, SHIN, V().copy(pf).addScaledVector(pr, d * 0.45), knee[i]);
      const a = hw * 0.6 - d * 0.35;
      toe[i].set(f.x - Math.sin(a) * 0.155, f.y + 0.035, f.z - Math.cos(a) * 0.155);
    }

    const dir = (q: THREE.Vector3) => this.toWorld(q);
    const at = (q: THREE.Vector3) => { dir(q); return q.set(o.x + q.x, q.y + hopT, o.z + q.z); };
    const front = V().crossVectors(up, right);
    this.joints = {
      hips: at(hips), neck: at(neck), head: at(head),
      shoulder: [at(sh[0]), at(sh[1])], elbow: [at(elL), at(elR)], hand: [at(handL), at(hand)],
      hip: [at(hip[0]), at(hip[1])], knee: [at(knee[0]), at(knee[1])], ankle: [at(ankle[0]), at(ankle[1])], toe: [at(toe[0]), at(toe[1])],
      torso: [dir(right), dir(up), dir(front)], pelvis: [dir(pr), V(0, 1, 0), dir(pf)],
      face: [dir(V(1, 0, 0).applyEuler(turn)), dir(V(0, 1, 0).applyEuler(turn)), dir(V(0, 0, -1).applyEuler(turn))],
      blade: at(blade), normal: dir(chest(cur.face)), grip: dir(tip.negate()),
    };
  }
}
