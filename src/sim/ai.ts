import { clamp, lerp } from './ball';
import { type Controller, type Intent, type Match, SERVE_CONTACT } from './match';
import { type Side, other } from './rules';
import type { Target } from './solver';
import { FAMILY, type Shot, shotAim } from './shots';
import { CHARGE_TIME, SWING_LEAD, type StrokeType, sgn } from './strokes';

export interface AiProfile {
  reaction: number; // s até começar a se mover
  timingSigma: number; // s
  power: [number, number];
  aggression: number; // 0..1: ângulos, profundidade e ataque
  chop: number; // 0..1: preferência por backspin longe da mesa
  pivot: number; // 0..1: dá a volta para bater de forehand
  spinRead: number; // 0..1: chance de escolher o golpe certo para o efeito
}

/** IA que joga pelas mesmas regras do humano: só produz um Intent, sem trapaça na física. */
export class AiController implements Controller {
  private planId = -1;
  private seenAt = 0;
  private stroke: StrokeType = 'topspin';
  private shot: Shot = 'drive';
  private aim: Target = { x: 0, z: 0 };
  private releaseAt = 0;
  private startAt = 0;
  private side = 0;
  private serveFor = -1;

  constructor(readonly profile: AiProfile) {}

  update(m: Match, me: Side): Intent {
    const idle: Intent = { hold: null, aim: this.aim, sideSpin: this.side };
    if (m.server === me && (m.phase === 'ready' || m.phase === 'toss')) return this.serve(m, me, idle);
    const plan = m.players[me].plan;
    if (!plan || m.phase !== 'rally') return idle;
    if (plan.id !== this.planId) {
      this.planId = plan.id;
      this.seenAt = m.time;
      this.decide(m, me);
    }
    if (m.time < this.seenAt + this.profile.reaction) {
      // ainda lendo a bola: segura a posição
      return { ...idle, wait: true };
    }
    if (m.time >= this.startAt && m.time < this.releaseAt) return { ...idle, hold: this.stroke, shot: this.shot };
    return { ...idle, shot: this.shot };
  }

  private decide(m: Match, me: Side): void {
    const { rng } = m;
    const st = m.style(me);
    // no nível baixo as preferências pesam menos: ali cada bola passiva ou agressiva a mais decide o ponto
    const bias = lerp(0.35, 1, clamp(this.profile.aggression / 0.7, 0, 1));
    const pr = { ...this.profile, aggression: clamp(this.profile.aggression + st.attack * bias, 0, 1) };
    const plan = m.players[me].plan!;
    const under = plan.incomingTop < -60;
    const reads = rng.next() < pr.spinRead;
    let charge = rng.range(pr.power[0], pr.power[1]);
    const foeFar = Math.abs(m.players[other(me)].z) > 2.5;
    const r = rng.next();

    this.shot = 'drive';
    if (plan.kind === 'high' && r < 0.45 + pr.aggression * 0.55) {
      this.shot = 'smash';
      charge = Math.max(charge, 0.45 + 0.4 * pr.aggression);
    } else if (foeFar && plan.kind !== 'deep' && plan.pressure < 0.5 && r < 0.12 + pr.aggression * 0.3 + st.touch) this.shot = 'drop';
    else if (plan.kind === 'deep' || (plan.pressure > 0.72 && r < 0.3)) this.shot = r < st.lob * (plan.kind === 'deep' ? 1 : 0.4) ? 'lob' : r < st.lob + st.chop ? 'chop' : 'loop';
    else if (plan.kind === 'short') this.shot = r < 0.3 + pr.aggression * 0.5 + st.flick ? (plan.hand === 'bh' ? 'chiquita' : 'flick') : r < 0.92 - st.touch ? 'push' : 'drop';
    else if (r < pr.chop + st.push * bias) this.shot = 'push';
    else if (under) {
      this.shot = rng.next() < 0.4 * (1 - pr.aggression * 0.5) ? 'push' : 'loop';
      if (reads) charge = Math.max(charge, 0.6);
    } else if (!reads && rng.next() < 0.3) this.shot = 'push';
    this.stroke = FAMILY[this.shot];

    const k = sgn(me);
    const foe = m.players[other(me)];
    const away = foe.x + 0.18 * m.handSign(other(me)) > 0 ? -1 : 1;
    const dirX = rng.next() < 0.5 + pr.aggression * 0.35 ? away : -away;
    const aim = shotAim(this.shot, charge);
    this.aim = { x: dirX * rng.range(0.1, Math.min(aim.wide, lerp(0.35, 0.66, pr.aggression) + st.angle)), z: -k * aim.depth * rng.range(lerp(0.86, 0.94, pr.aggression), 1) };
    this.side = rng.next() < 0.2 + st.side ? rng.range(-0.7, 0.7) : 0;
    this.releaseAt = plan.time - SWING_LEAD + rng.gauss() * pr.timingSigma * (1 + 0.8 * plan.pressure * plan.pressure);
    this.startAt = Math.max(m.time + pr.reaction, this.releaseAt - charge * CHARGE_TIME);
    this.releaseAt = Math.max(this.releaseAt, this.startAt + 0.02);
  }

  private serve(m: Match, me: Side, idle: Intent): Intent {
    const { rng } = m;
    const k = sgn(me);
    if (m.phase === 'ready') {
      this.serveFor = -1;
      if (m.phaseTime < 1.1) return idle;
    }
    if (this.serveFor < 0) {
      this.serveFor = SERVE_CONTACT - SWING_LEAD + clamp(rng.gauss() * this.profile.timingSigma * 0.7, -0.12, 0.08);
      const r = rng.next(), sv = m.style(me).serve;
      this.stroke = r < sv.back ? 'backspin' : r < sv.back + sv.top ? 'topspin' : 'flat';
      const short = this.stroke === 'backspin' && rng.next() < sv.short;
      this.shot = this.stroke === 'backspin' ? 'push' : 'drive';
      this.aim = { x: rng.range(-0.55, 0.55), z: -k * (short ? rng.range(0.42, 0.7) : rng.range(0.95, 1.2)) };
      this.side = rng.next() < sv.side ? rng.range(-1, 1) * this.profile.aggression : 0;
    }
    const hold = m.phase === 'ready' || m.phaseTime < this.serveFor;
    return { ...idle, aim: this.aim, sideSpin: this.side, hold: hold ? this.stroke : null };
  }
}

export interface Level { id: string; label: string; speed: number; ai: AiProfile; /** Velocidade do tempo e tolerância para o jogador. */ time: number; forgiveness: number }

export const LEVELS: Level[] = [
  { id: 'facil', label: 'Fácil', speed: 2.1, time: 0.86, forgiveness: 1.7,
    ai: { reaction: 0.2, timingSigma: 0.046, power: [0.05, 0.35], aggression: 0.1, chop: 0.1, pivot: 0.15, spinRead: 0.7 } },
  { id: 'medio', label: 'Médio', speed: 2.6, time: 0.92, forgiveness: 1.45,
    ai: { reaction: 0.15, timingSigma: 0.036, power: [0.2, 0.6], aggression: 0.35, chop: 0.08, pivot: 0.35, spinRead: 0.88 } },
  { id: 'dificil', label: 'Difícil', speed: 3.0, time: 0.96, forgiveness: 1.15,
    ai: { reaction: 0.11, timingSigma: 0.027, power: [0.4, 0.85], aggression: 0.7, chop: 0.05, pivot: 0.55, spinRead: 0.95 } },
  { id: 'real', label: 'Tempo real', speed: 3.4, time: 1, forgiveness: 1,
    ai: { reaction: 0.08, timingSigma: 0.02, power: [0.5, 1], aggression: 0.85, chop: 0.04, pivot: 0.7, spinRead: 0.98 } },
];
