import { type Ball, type BallEvent, type V3, clamp, cloneBall, len, lerp, makeBall, stepBall, v3 } from './ball';
import { CONTACT_Y, DT, TABLE } from './constants';
import { Rng } from './rng';
import { type PointReason, Referee, Score, type Side, other } from './rules';
import { type Target, flyTo, solveServe } from './solver';
import { type BallKind, FAMILY, type Shot, lobTime, pickShot, shotAim, shotMotion } from './shots';
import { type Swing3, flight, impact, isHigh, netMargin } from './impact';
import { NEUTRAL, type Style } from './style';
import { CHARGE_TIME, EARLY_WINDOW, LATE_WINDOW, SWING_LEAD, type StrokeType, sgn, spinError, spinVector, strokeMotion, topAmount } from './strokes';

/** O que um controlador (humano, IA ou rede) quer fazer neste tick. */
export interface Intent {
  /** Parado, ainda lendo a bola. */
  wait?: boolean;
  /** Golpe por gesto: o corpo se posiciona sozinho, o gesto dá tempo, força, efeito e direção. */
  ray?: Ray;
  /** Com raquete livre: lança a bola no saque. */
  toss?: boolean;
  /** Pedir o pivô: dar a volta na bola e bater de forehand no canto do backhand. */
  pivot?: boolean;
  /** Golpe escolhido pela IA. */
  shot?: Shot;
  hold: StrokeType | null; // golpe sendo preparado; soltar executa
  aim: Target; // coordenadas do mundo
  sideSpin: number; // -1 curva para a esquerda do jogador, +1 para a direita
}
/** Raio do ponteiro no mundo: x(z) = x + ax (z - z0), idem para y. */
export interface Ray { x: number; y: number; z: number; ax: number; ay: number }
export const rayAt = (r: Ray, z: number) => ({ x: r.x + r.ax * (z - r.z), y: r.y + r.ay * (z - r.z) });

/** Estado da raquete livre. */
export interface Racket {
  z: number;
  x: number;
  y: number;
  /** Velocidades recentes (m/s), da mais nova para a mais antiga. */
  trail: { x: number; y: number }[];
  ref: { x: number; y: number };
  /** Tempo desde que o gesto passou do limiar (0 = parado). */
  flick: number;
  /** Quanto o ponteiro andou (m) desde que esta bola (`ball`) começou a vir. */
  path: number;
  ball: number;
  /** 0..1: quanto o jogador puxou para armar antes de bater. */
  load: number;
  /** Gesto para baixo à espera: pode ser backspin ou só a armação do topspin. */
  pend: { x: number; y: number; best: number; at: number } | null;
  missed: number; // id do último plano já resolvido
}
export interface Controller {
  update(m: Match, me: Side, dt: number): Intent;
}

/** Previsão do ponto de contato ideal, refeita a cada evento da bola. */
export interface Plan {
  id: number;
  time: number;
  pos: V3;
  incomingTop: number;
  /** 0..1: bola rápida encurta a janela de tempo do golpe. */
  pressure: number;
  hand: Hand;
  /** Lado natural da bola em relação ao corpo; `mid` aceita os dois. */
  zone: Hand | 'mid';
  /** Forehand no canto do backhand. */
  pivot: boolean;
  kind: BallKind;
  /** 0..1: quanto a bola sobe depois do quique. Bola alta dá tempo de recuar e voltar em cima dela. */
  rise: number;
}
export type Hand = 'fh' | 'bh';

export interface Swing {
  type: StrokeType;
  shot: Shot;
  curve?: boolean;
  /** Início do gesto e quanto ele já curvou (-1..1, + para +x). */
  from?: { x: number; y: number; best: number };
  bend?: number;
  hand: Hand;
  charge: number;
  start: number;
  contactAt: number;
  pos: V3;
  timing: number; // segundos: negativo = cedo
  quality: number;
  aim: Target;
  sideSpin: number;
  done: boolean;
  serve: boolean;
  /** Movimento da raquete vindo do gesto. */
  motion?: Swing3;
  pivot?: boolean;
}

export interface PlayerState {
  x: number;
  z: number;
  vx: number;
  vz: number;
  hand: Hand;
  hold: StrokeType | null;
  charge: number;
  swing: Swing | null;
  plan: Plan | null;
  racket: Racket | null;
  /** Distância da rede (m) em que espera a próxima bola: recua sob ameaça, volta aos poucos. */
  home: number;
  /** Golpe que o corpo está armando. */
  prep: Shot;
}

export interface PlayerConfig {
  speed: number;
  /** Multiplica as janelas de tempo (1 = profissional). */
  forgiveness: number;
  lefty?: boolean;
  style?: Style;
  /** 0..1: vontade de pivotar (só para a IA). */
  pivot?: number;
}

export type MatchEvent =
  | { type: 'hit'; side: Side; stroke: StrokeType; shot: Shot; curve: boolean; speed: number; rpm: number; timing: number; quality: number; serve: boolean; hand: Hand; pivot: boolean; pos: V3; target: Target }
  | { type: 'ball'; e: BallEvent }
  | { type: 'whiff'; side: Side }
  | { type: 'toss'; side: Side }
  | { type: 'let' }
  | { type: 'point'; winner: Side; reason: PointReason; result: 'point' | 'game' | 'match'; rally: number }
  | { type: 'serveReady'; server: Side }
  | { type: 'changeEnds' };

/** `change`: entre um game e outro, os jogadores trocam de lado. */
export type Phase = 'ready' | 'toss' | 'rally' | 'over' | 'change' | 'done';

/** Duração da troca de lado (s). */
export const CHANGE_TIME = 4.8;

const TOSS_V = 2.7;
const TOSS_Y = 1.02;
const SERVE_Y = 0.99;
/** Instante do contato ideal do saque, contado do lançamento. */
export const SERVE_CONTACT = (TOSS_V + Math.sqrt(TOSS_V * TOSS_V + 2 * 9.81 * (TOSS_Y - SERVE_Y))) / 9.81;
/** Bloqueio: raio do anel (m) e quanto o ponteiro precisa andar em cada bola. */
const BLOCK = 0.16, REACH = 0.1;
const FH_OFFSET = 0.52;
const BH_OFFSET = -0.16;
const FRONT = 0.48;
/** Distância do ponteiro à bola em que o gesto vale (m), antes da tolerância. */
const CATCH = 0.27;
/** Velocidade que separa apontar de golpear (m/s). */
const FLICK = 1.5;
/** Quanto do estilo colado na mesa vale para quem joga com o mouse. */
const HUMAN_NEAR = 0.3;
const MIN_Z = TABLE.halfL + 0.28;
/** Base neutra e recuo máximo. Quem joga com o mouse recua menos: a câmera é fixa e fica atrás dele. */
const HOME = 2, FAR = 3.6, HUMAN_FAR = 3;
/** Passo para trás (m) logo depois de bater, para ter tempo na próxima bola. */
const RECOVER = 0.25;
/** Onde o sacador e o recebedor esperam o saque: x para o lado da mão que joga e distância da rede. */
const SERVE_SPOT = { x: -0.42, z: 1.95 }, WAIT_X = -0.18;

export interface Stats { winners: [number, number]; aces: [number, number]; topSpeed: [number, number]; longestRally: number; points: number }

export class Match {
  time = 0;
  phase: Phase = 'ready';
  phaseTime = 0;
  ball: Ball = makeBall();
  score: Score;
  ref: Referee;
  players: [PlayerState, PlayerState];
  events: MatchEvent[] = [];
  stats: Stats = { winners: [0, 0], aces: [0, 0], topSpeed: [0, 0], longestRally: 0, points: 0 };
  readonly rng: Rng;
  private planId = 0;
  private quiet = 0;
  private bev: BallEvent[] = [];
  /** O game acabou: depois da comemoração vem a troca de lado. */
  private swap = false;

  constructor(
    readonly controllers: [Controller, Controller],
    readonly config: [PlayerConfig, PlayerConfig],
    opts: { bestOf: number; seed: number; firstServer?: Side },
  ) {
    this.rng = new Rng(opts.seed);
    this.score = new Score(opts.bestOf, opts.firstServer ?? (this.rng.next() < 0.5 ? 0 : 1));
    this.ref = new Referee(this.score.server);
    const mk = (s: Side): PlayerState => ({
      x: -0.2 * sgn(s), z: 2 * sgn(s), vx: 0, vz: 0, hand: 'fh', hold: null, charge: 0, swing: null, plan: null, racket: null, home: HOME, prep: 'drive',
    });
    this.players = [mk(0), mk(1)];
    this.setupServe();
  }

  get server(): Side { return this.ref.server; }

  /** Sinal, em x do mundo, do lado da mão que joga. */
  handSign(s: Side): 1 | -1 { return (this.config[s].lefty ? -sgn(s) : sgn(s)) as 1 | -1; }

  style(s: Side): Style { return this.config[s].style ?? NEUTRAL; }

  /** Bater cedo tira tempo de reação: para o jogador, colar na mesa vale só uma parte. */
  private near(s: Side): number {
    const n = this.style(s).near;
    return this.players[s].racket && n > 0 ? n * HUMAN_NEAR : n;
  }

  private far(s: Side): number { return this.players[s].racket ? HUMAN_FAR : FAR; }

  /**
   * Onde esperar a resposta da bola que acabou de sair. Bola que sobe vai voltar forte: recua.
   * Bola curta traz para perto. No resto, quem estava longe volta só parte do caminho a cada golpe.
   */
  private settle(s: Side, shot: Shot): void {
    const p = this.players[s], plan = this.players[other(s)].plan, far = this.far(s);
    const now = Math.min(far, Math.abs(p.z));
    let home = lerp(HOME, now, shot === 'loop' ? 0.75 : 0.45);
    if (shot === 'chop') home = Math.max(home, 2.9);
    if (plan?.kind === 'short') home = Math.min(home, 1.85);
    if (plan) home = Math.max(home, lerp(HOME, far, plan.rise));
    p.home = clamp(home, 1.8, far);
  }

  private setPhase(p: Phase): void {
    this.phase = p;
    this.phaseTime = 0;
  }

  private setupServe(): void {
    this.ref = new Referee(this.score.server);
    this.setPhase('ready');
    for (const p of this.players) { p.plan = null; p.swing = null; p.hold = null; p.charge = 0; p.home = HOME; p.prep = 'drive'; }
    this.ball = makeBall();
    this.holdBall();
    this.events.push({ type: 'serveReady', server: this.server });
  }

  /**
   * Troca de lado. As coordenadas são sempre as do jogador (0 joga em +z), então aqui o tempo só passa,
   * com cada um já no lugar do próximo saque: quem mostra a caminhada e gira a quadra é o desenho.
   */
  private changeEnds(): void {
    this.swap = false;
    this.ref = new Referee(this.score.server);
    this.setPhase('change');
    for (const s of [0, 1] as Side[]) {
      const p = this.players[s], serving = s === this.server;
      Object.assign(p, { plan: null, swing: null, hold: null, charge: 0, home: HOME, prep: 'drive', vx: 0, vz: 0 });
      p.x = (serving ? SERVE_SPOT.x : WAIT_X) * this.handSign(s);
      p.z = (serving ? SERVE_SPOT.z : HOME - 0.2 * this.near(s)) * sgn(s);
    }
    this.ball = makeBall();
    this.holdBall();
    this.events.push({ type: 'changeEnds' });
  }

  private holdBall(): void {
    const s = this.server, k = sgn(s), p = this.players[s];
    this.ball.p = v3(p.x + 0.12 * this.handSign(s), TOSS_Y, p.z - 0.42 * k);
    this.ball.v = v3();
    this.ball.w = v3();
  }

  /** Avança exatamente um tick fixo (DT). */
  step(): void {
    this.time += DT;
    this.phaseTime += DT;
    for (const s of [0, 1] as Side[]) {
      const it = this.controllers[s].update(this, s, DT);
      if (this.phase !== 'change') this.stepPlayer(s, it);
    }

    if (this.phase === 'change') {
      if (this.phaseTime >= CHANGE_TIME) this.setupServe();
      return;
    }
    if (this.phase === 'ready') this.holdBall();
    else if (this.phase !== 'done') this.stepBallPhase();

    if (this.phase === 'over' && this.phaseTime > 2.1) { if (this.swap) this.changeEnds(); else this.setupServe(); }
  }

  private stepBallPhase(): void {
    this.bev.length = 0;
    stepBall(this.ball, DT, this.bev);
    this.quiet += DT;
    for (const e of this.bev) {
      this.events.push({ type: 'ball', e });
      if (this.phase !== 'rally') continue;
      const v = this.ref.onEvent(e);
      if (v?.type === 'let') { this.events.push({ type: 'let' }); this.setPhase('over'); this.clearPlans(); }
      else if (v) this.award(v.winner, v.reason);
      else if (e.type === 'net') this.replan();
      this.quiet = 0;
    }
    if (this.phase === 'toss') {
      const sw = this.players[this.server].swing;
      if (this.ball.p.y < 0.82 && this.ball.v.y < 0 && (!sw || sw.done)) this.setupServe();
    } else if (this.phase === 'rally' && this.quiet > 4) {
      this.events.push({ type: 'let' });
      this.setPhase('over');
    }
  }

  private clearPlans(): void {
    for (const p of this.players) p.plan = null;
  }

  private award(winner: Side, reason: PointReason): void {
    const st = this.stats;
    st.points++;
    st.longestRally = Math.max(st.longestRally, this.ref.hits);
    if (reason === 'ace') st.aces[winner]++;
    if (reason === 'winner' || reason === 'doubleBounce') st.winners[winner]++;
    const result = this.score.add(winner);
    this.events.push({ type: 'point', winner, reason, result, rally: this.ref.hits });
    this.swap = result === 'game';
    this.setPhase(result === 'match' ? 'done' : 'over');
    this.clearPlans();
  }

  // ---------------------------------------------------------------- previsão

  /** Simula o futuro da bola e escolhe onde o recebedor deve golpear. */
  private replan(): void {
    const s = other(this.ref.hitter);
    const k = sgn(s);
    const me = this.players[s];
    const b = cloneBall(this.ball);
    const ev: BallEvent[] = [];
    let bounced = this.ref.stage === 'bounced';
    let best: Plan | null = null;
    let bestCost = Infinity;
    const path: { i: number; b: Ball }[] = [];
    let apex = 0;
    for (let i = 1; i < 480; i++) {
      ev.length = 0;
      stepBall(b, DT, ev);
      let stop = false;
      for (const e of ev) {
        if (e.type === 'floor') stop = true;
        else if (e.type === 'table') {
          if (e.side === s && !bounced) bounced = true;
          else if (bounced || this.ref.stage === 'flight') stop = true;
        }
      }
      if (stop) break;
      const az = b.p.z * k;
      if (!bounced || az < 0.35 || az > 4.2 || b.p.y < 0.45 || b.p.y > 1.75) continue;
      if (az < TABLE.halfL && b.p.y < CONTACT_Y + 0.03) continue;
      path.push({ i, b: cloneBall(b) });
      apex = Math.max(apex, b.p.y);
    }
    // bola que sobe muito é esperada lá em cima; quem defende recuado espera mais atrás
    const wantY = apex > 1.24 ? Math.min(1.42, apex - 0.05) : TABLE.top + 0.24;
    const { feet, pivot, banana } = this.style(s), near = this.near(s);
    const rise = clamp((apex - 1.12) / 0.45, 0, 1);
    const wantZ = me.home - 0.27 + 0.5 * rise - 0.25 * near;
    for (const { i, b: c } of path) {
      const az = c.p.z * k;
      const cost =
        1.3 * Math.abs(c.p.y - wantY) +
        0.6 * Math.max(0, me.home - 0.75 - az) +
        0.5 * Math.max(0, az - wantZ) +
        0.25 * Math.abs(c.p.x - me.x) +
        (0.2 + 0.25 * Math.max(0, near)) * i * DT;
      if (cost < bestCost) {
        bestCost = cost;
        best = {
          id: 0, time: this.time + i * DT, pos: { ...c.p }, incomingTop: topAmount(c.w, c.v), pressure: clamp((len(c.v) - 3) / 7, 0, 1), hand: 'fh', zone: 'fh', pivot: false,
          kind: isHigh(c.p.y) ? 'high' : az > 2.2 ? 'deep' : az < 1.16 ? 'short' : 'normal', rise,
        };
      }
    }
    if (best) {
      best.id = ++this.planId;
      const lx = (best.pos.x - me.x) * this.handSign(s);
      best.zone = lx > 0.3 ? 'fh' : lx < 0.04 ? 'bh' : 'mid';
      best.hand = lx > 0.12 ? 'fh' : 'bh';
      // IA: dá a volta na bola quando há tempo de chegar
      const need = Math.abs(best.pos.x - this.handSign(s) * FH_OFFSET - me.x) / (this.config[s].speed * feet) + 0.18;
      const want = this.config[s].pivot ? clamp(this.config[s].pivot! + pivot, 0, 1) : 0;
      if (want > 0 && best.zone !== 'fh' && best.time - this.time > need && this.rng.next() < want) {
        best.pivot = best.zone === 'bh';
        best.hand = 'fh';
      }
      if (this.config[s].pivot && banana > 0 && best.kind === 'short' && this.rng.next() < banana) {
        best.hand = 'bh';
        best.pivot = false;
      }
      if (!me.swing || me.swing.done) me.hand = best.hand;
    }
    me.plan = best;
    this.players[other(s)].plan = null;
  }

  // ---------------------------------------------------------------- jogador

  private stepPlayer(s: Side, it: Intent): void {
    const p = this.players[s];
    const cfg = this.config[s];
    const k = sgn(s);
    this.move(s, p, it, cfg, k);

    if (p.swing && this.time >= p.swing.contactAt && !p.swing.done) this.contact(s, p, p.swing);
    if (p.swing && this.time > p.swing.contactAt + 0.28) p.swing = null;
    if (it.ray) { this.stepGesture(s, p, it, it.ray, cfg, k); return; }

    const serving = this.server === s;
    if (this.phase === 'ready') {
      if (serving && it.hold && this.phaseTime > 0.35) {
        this.setPhase('toss');
        this.ball.v = v3(0, TOSS_V, 0);
        p.hand = 'fh';
        p.charge = 0;
        this.events.push({ type: 'toss', side: s });
      } else {
        p.hold = null;
        p.charge = 0;
        return;
      }
    }
    if (this.phase === 'over' || this.phase === 'done') { p.hold = null; p.charge = 0; return; }
    if (this.phase === 'toss' && !serving) return;

    if (it.hold && !p.swing) {
      p.hold = it.hold;
      p.prep = it.shot ?? 'drive';
      p.charge = Math.min(1, p.charge + DT / CHARGE_TIME);
    } else if (p.hold && !it.hold) {
      this.release(s, p, p.hold, it, cfg);
      p.hold = null;
      p.charge = 0;
    }
  }

  private move(s: Side, p: PlayerState, it: Intent, cfg: PlayerConfig, k: number): void {
    const st = this.style(s), top = cfg.speed * st.feet;
    let tx = 0, tz = 0;
    const serving = this.server === s && (this.phase === 'ready' || this.phase === 'toss');
    if (!it.wait || serving) {
      const h = this.handSign(s);
      let gx = WAIT_X * h, gz = Math.min(this.far(s), p.home + (this.phase === 'rally' && p.home >= HOME ? RECOVER : 0)) - 0.2 * this.near(s);
      if (serving) {
        gz = SERVE_SPOT.z;
        // o sacador escolhe a posição com o mouse até lançar a bola
        gx = !p.racket ? SERVE_SPOT.x * h : this.phase === 'toss' ? p.x : clamp(p.racket.x - 0.3 * h, -0.8, 0.8);
      }
      else if (p.plan) {
        gx = p.plan.pos.x - h * (p.plan.hand === 'fh' ? FH_OFFSET : BH_OFFSET);
        gz = Math.max(MIN_Z, p.plan.pos.z * k + FRONT);
        // espera um passo atrás do ponto de contato, entra na bola e planta os pés antes de bater
        const room = clamp(p.plan.time - this.time - 0.4, 0, 0.6) * (p.plan.kind === 'short' ? 0 : 0.7 + 0.6 * p.plan.rise);
        gz = Math.max(gz, Math.min(this.far(s), gz + room));
      }
      tx = (gx - p.x) * 11;
      tz = (gz * k - p.z) * 11;
      const n = Math.hypot(tx, tz);
      if (n > top) { tx *= top / n; tz *= top / n; }
    }
    const a = 26 * DT;
    const dx = tx - p.vx, dz = tz - p.vz, d = Math.hypot(dx, dz);
    const f = d > a ? a / d : 1;
    p.vx += dx * f;
    p.vz += dz * f;
    p.x = clamp(p.x + p.vx * DT, -2.6, 2.6);
    p.z = k * clamp((p.z + p.vz * DT) * k, MIN_Z, 5);
  }

  /** Gesto em arco: enquanto a bola não chega, a raquete ainda pode contorná-la e dar curva. */
  private bend(sw: Swing, v: { x: number; y: number }): void {
    const a = sw.from!, la = Math.hypot(a.x, a.y), lv = Math.hypot(v.x, v.y);
    if (lv < 0.4 * a.best) return;
    const turn = Math.atan2(a.x * v.y - a.y * v.x, a.x * v.x + a.y * v.y);
    if (la < 0.5 || Math.abs(turn) < 0.5 || Math.abs(turn) > 2) return; // reto, ou já voltando
    const bend = -Math.sign(turn) * clamp((Math.abs(turn) - 0.3) / 0.8, 0, 1) * Math.sign(a.y || 1);
    if (Math.abs(bend) <= Math.abs(sw.bend ?? 0)) return;
    const extra = bend - (sw.bend ?? 0);
    sw.bend = bend;
    sw.curve = true;
    if (sw.motion) sw.motion.side += extra * Math.min(a.best, 6.5) * 1.8;
    else sw.sideSpin = clamp(sw.sideSpin + extra * 0.6, -1, 1);
  }

  /**
   * Golpe por gesto. O corpo já foi até a bola e armou do lado certo; o gesto perto do
   * anel solta uma batida completa no instante ideal. Parado sobre o anel, bloqueia.
   */
  private stepGesture(s: Side, p: PlayerState, it: Intent, ray: Ray, cfg: PlayerConfig, k: number): void {
    const ref = rayAt(ray, 1.5 * k);
    const r = (p.racket ??= { x: ref.x, y: ref.y, z: 1.5 * k, trail: [], ref, flick: 0, path: 0, ball: -1, load: 0, pend: null, missed: -1 });
    r.trail.unshift({ x: (ref.x - r.ref.x) / DT, y: (ref.y - r.ref.y) / DT });
    if (r.trail.length > 24) r.trail.pop();
    if (p.plan && p.plan.id !== r.ball) { r.ball = p.plan.id; r.path = 0; }
    r.path += Math.hypot(r.trail[0].x, r.trail[0].y) * DT;
    // puxar para baixo arma o golpe; parado, a armação se desfaz
    const vy = r.trail[0].y;
    r.load = clamp(r.load + (vy < -0.7 ? (-vy * DT) / 0.28 : -1.6 * DT), 0, 1);
    r.ref = ref;
    const serving = this.server === s && (this.phase === 'ready' || this.phase === 'toss');
    r.z += ((serving ? this.ball.p.z : p.plan ? p.plan.pos.z : 1.5 * k) - r.z) * (1 - Math.exp(-14 * DT));
    Object.assign(r, rayAt(ray, r.z));

    if (this.phase === 'ready' && serving && it.toss && this.phaseTime > 0.25) {
      this.setPhase('toss');
      this.ball.v = v3(0, TOSS_V, 0);
      p.hand = 'fh';
      r.flick = 0;
      this.events.push({ type: 'toss', side: s });
      return;
    }
    if (p.swing?.from && !p.swing.done) this.bend(p.swing, r.trail[0]);
    const toss = this.phase === 'toss' && serving;
    if (p.swing || (!toss && !(this.phase === 'rally' && p.plan && this.ref.canHit(s)))) { p.hold = null; p.charge = 0; r.flick = 0; r.pend = null; return; }

    const plan = p.plan;
    const id = toss ? -2 : plan!.id;
    const ideal = toss ? this.time - this.phaseTime + SERVE_CONTACT : plan!.time;
    const pos = toss ? v3(this.ball.p.x, SERVE_Y, this.ball.p.z) : plan!.pos;
    const at = rayAt(ray, pos.z);
    // ---- lado do golpe: zona natural, ponteiro decide no meio, botão pede o pivô
    if (!toss && r.missed !== id) {
      const side = (at.x - pos.x) * this.handSign(s);
      if (plan!.zone === 'mid') { if (it.pivot || side > 0.06) plan!.hand = 'fh'; else if (side < -0.06) plan!.hand = 'bh'; }
      else plan!.hand = plan!.zone === 'fh' || it.pivot ? 'fh' : 'bh';
      plan!.pivot = plan!.zone === 'bh' && plan!.hand === 'fh';
      p.hand = plan!.hand;
    }
    const left = ideal - this.time;
    if (r.missed !== id && left < 0.5) {
      p.hold = 'topspin';
      p.charge = clamp((1 - left / 0.5) * (0.75 + 0.35 * r.load), 0, 1);
      // ponteiro acima da bola: vai descer, então o corpo arma a cozinhada
      p.prep = toss ? 'drive' : pickShot({ speed: 3.5, up: at.y - pos.y > 0.07 ? -1 : 1 }, plan!.kind, p.hand, plan!.incomingTop, plan!.pressure);
    } else { p.hold = null; p.charge = 0; }

    const tight = cfg.forgiveness * (toss ? 1.2 : 1 - 0.3 * plan!.pressure);
    const t = this.time - (ideal - SWING_LEAD);
    const early = 0.17 * tight, late = 0.13 * tight, R = CATCH * cfg.forgiveness;
    if (r.missed === id) return;
    const d = Math.hypot(at.x - pos.x, (at.y - pos.y) * 0.7);

    // pico recente do gesto, dando mais peso ao que acabou de acontecer
    let g = { x: 0, y: 0 }, best = 0;
    const v0 = r.trail[0], n0 = Math.hypot(v0.x, v0.y);
    for (let i = 0; i < Math.min(16, r.trail.length); i++) {
      const v = r.trail[i], w = 1 - (0.6 * i) / 16;
      if (n0 > 0.6 && v.x * v0.x + v.y * v0.y < 0) break; // o gesto virou: só vale a parte nova
      const m = Math.hypot(v.x, v.y) * w;
      if (m > best) { best = m; g = { x: v.x * w, y: v.y * w }; }
    }
    const now = Math.hypot(r.trail[0].x, r.trail[0].y);
    if (t < -early) { r.flick = 0; r.pend = null; return; }
    const high = !toss && plan!.kind === 'high';
    if (best > FLICK && g.y / best <= -0.35 && !high) {
      // descendo antes da hora: pode ser só a armação. Decide perto do contato.
      if (d < R) r.pend = { ...g, best: Math.max(best, r.pend?.best ?? 0), at: this.time };
      if (t < -0.03) { r.flick = 0; return; }
    }
    let held = false;
    if (r.pend && t >= -0.03 && this.time - r.pend.at < 0.09 && !(best > FLICK && g.y > 0)) {
      g = { x: r.pend.x, y: r.pend.y };
      best = Math.hypot(g.x, g.y);
      held = true;
    }
    if (best > FLICK && (d < R || r.flick > 0)) r.flick += DT; else r.flick = 0;
    // bloquear é levar a raquete até a bola: mouse largado não joga sozinho
    const block = best < FLICK && t > SWING_LEAD + 0.02 && (toss ? d < R : d < BLOCK * Math.sqrt(cfg.forgiveness) && r.path > REACH);
    if (!held && !block && !(r.flick > 0.045 || (r.flick > 0.012 && now < best * 0.6))) {
      if (t > late) { r.missed = id; p.hold = null; if (!toss) this.events.push({ type: 'whiff', side: s }); }
      return;
    }
    if (block) best = 0;

    const gx = best ? (g.x / best) * k : 0, up = best ? g.y / best : 0; // gx: direita do jogador
    const load = up > 0 || high ? r.load : 0;
    const v = Math.min(best, 6.5) * (1 + 0.16 * load) * (!toss && plan!.pivot ? 1.12 : 1);
    const power = clamp((best * (1 + 0.16 * load) - 1.2) / 5, 0, 1);
    const shot: Shot = toss ? (up > -0.35 ? 'drive' : 'push') : pickShot({ speed: best, up }, plan!.kind, p.hand, plan!.incomingTop, plan!.pressure);
    const type = FAMILY[shot];
    const aim = toss ? { depth: type === 'backspin' ? lerp(0.5, 1.12, power) : lerp(0.8, 1.2, power), wide: 0.62 } : shotAim(shot, power);
    const n = Math.max(0, Math.abs(t) - 0.04) / ((t < 0 ? early : late) - 0.04);
    const near = clamp((d - 0.12) / (R - 0.12), 0, 1);
    const timing = block ? 0.9 : held ? 1 : 1 - 0.45 * Math.pow(clamp(n, 0, 1), 1.4);
    const contactAt = Math.max(ideal, this.time + 0.05);
    const b = cloneBall(this.ball);
    for (let q = this.time; q < contactAt - DT / 2; q += DT) stepBall(b, DT);
    const pivot = !toss && plan!.pivot;
    p.swing = {
      type, shot, hand: p.hand, charge: power, start: this.time, contactAt, pos: b.p, timing: held ? 0 : t, quality: clamp(timing - 0.15 * near * near, 0, 1),
      sideSpin: (Math.abs(gx) > 0.55 ? Math.sign(gx) * (Math.abs(gx) - 0.55) * 1.6 * power : 0),
      aim: { x: clamp(b.p.x * 0.15 + gx * k * 0.85, -aim.wide, aim.wide), z: -k * aim.depth }, done: false, serve: toss, pivot,
    };
    if (!toss) p.swing.motion = shotMotion(shot, v, up, gx * k, this.handSign(s));
    // direção em que o gesto começou, para medir o arco até o contato
    const first = r.trail.filter((c) => Math.hypot(c.x, c.y) > 0.5 * best && c.x * g.x + c.y * g.y > 0).at(-1);
    if (!block && !held && first && shot !== 'smash' && shot !== 'drop') p.swing.from = { x: first.x, y: first.y, best };
    p.hold = null;
    p.charge = 0;
    r.flick = 0;
    r.load = 0;
    r.pend = null;
    r.missed = toss ? -1 : id;
  }

  private release(s: Side, p: PlayerState, type: StrokeType, it: Intent, cfg: PlayerConfig): void {
    const serve = this.phase === 'toss';
    if (!serve && this.phase !== 'rally') return;
    const ideal = serve ? this.time - this.phaseTime + SERVE_CONTACT : p.plan?.time;
    const shot: Shot = it.shot ?? (type === 'backspin' ? 'push' : 'drive');
    const base = {
      type, shot, charge: p.charge, start: this.time, aim: { ...it.aim }, sideSpin: clamp(it.sideSpin, -1, 1), serve, pivot: !!p.plan?.pivot,
    };
    const timing = ideal === undefined ? -9 : this.time - (ideal - SWING_LEAD);
    const tight = cfg.forgiveness * (serve ? 1 : 1 - 0.45 * (p.plan?.pressure ?? 0));
    const early = EARLY_WINDOW * tight, late = LATE_WINDOW * tight;
    if (ideal === undefined || timing < -early || timing > late) {
      // Golpe no vazio (no saque, solto cedo demais: a bola volta para a mão)
      const pos = v3(p.x + this.handSign(s) * (p.hand === 'fh' ? FH_OFFSET : BH_OFFSET), 1, p.z - sgn(s) * FRONT);
      p.swing = { ...base, hand: p.hand, contactAt: this.time + SWING_LEAD, pos, timing, quality: 0, done: true };
      if (!serve) this.events.push({ type: 'whiff', side: s });
      return;
    }
    const n = timing < 0 ? -timing / early : timing / late;
    const dead = 0.1; // tolerância de "perfeito"
    const quality = 1 - Math.pow(Math.max(0, n - dead) / (1 - dead), 1.1);
    const contactAt = Math.max(ideal, this.time + 0.05);
    const b = cloneBall(this.ball);
    for (let t = this.time; t < contactAt - DT / 2; t += DT) stepBall(b, DT);
    p.swing = { ...base, hand: p.hand, contactAt, pos: b.p, timing, quality, done: false };
  }

  private contact(s: Side, p: PlayerState, sw: Swing): void {
    sw.done = true;
    const k = sgn(s);
    const b = this.ball;
    if (sw.serve) {
      if (this.phase !== 'toss') return;
      this.serve(s, sw);
      return;
    }
    if (this.phase !== 'rally' || !this.ref.canHit(s)) { this.events.push({ type: 'whiff', side: s }); return; }

    const ox = this.handSign(s) * (sw.hand === 'fh' ? FH_OFFSET : BH_OFFSET);
    const dx = b.p.x - (p.x + ox);
    const dz = (b.p.z - (p.z - k * FRONT)) * 0.55;
    const reach = Math.hypot(dx, dz);
    if (reach > 0.72) { this.events.push({ type: 'whiff', side: s }); return; }
    const stretch = clamp((reach - 0.24) / 0.48, 0, 1);
    const q = clamp(sw.quality * (1 - 0.7 * stretch), 0, 1);
    this.strike(s, sw, q, sw.charge * (1 - 0.5 * stretch));
  }

  /** Bola sai da raquete: alvo + efeito + erro -> velocidade física. */
  private strike(s: Side, sw: Swing, q: number, power: number): void {
    const b = this.ball;
    const dir = -sgn(s) as 1 | -1;
    const plain = sw.shot === 'drive' || sw.shot === 'push';
    const st = this.style(s);
    const raw = sw.motion ?? (plain ? strokeMotion(sw.type, power, sw.sideSpin) : shotMotion(sw.shot, lerp(1.6, 6, power), 1, sw.sideSpin, this.handSign(s)));
    const touch = sw.shot === 'drop' || sw.shot === 'block' || sw.shot === 'lob';
    const swing = touch ? raw : { ...raw, drive: raw.drive * st[sw.hand], brush: raw.brush * st.spin, side: raw.side * st.curve };
    const out = impact(b, dir, swing);
    const speed = out.speed * lerp(0.8, 1, q);
    // menos erro aleatório que na vida real: o rali é o coração do jogo
    const steady = 0.55 / st.control;
    const sigma = (0.02 + 0.3 * (1 - q)) * steady + (0.0035 * speed) / st.control;
    const pull = 0.3 * (1 - sw.quality) * (sw.timing < 0 ? -1 : 1) * (sw.hand === 'fh' ? 1 : -1) * this.handSign(s);
    const target = {
      x: sw.aim.x + pull + this.rng.gauss() * sigma,
      z: sw.aim.z + this.rng.gauss() * sigma * 1.2,
    };
    const spin = out.spin;
    // golpe mal acertado sobe: quem devolve alto leva smash
    const margin = netMargin(speed) + 0.3 * Math.pow(1 - q, 1.5);
    const f = sw.shot === 'lob' ? flyTo(b.p, spin, target, lobTime(power)) : flight(b.p, spin, target, Math.min(speed, 23), margin, 1.1);
    const tilt = spinError(sw.type, topAmount(b.w, b.v), sw.charge, q) * steady + this.rng.gauss() * (0.006 + 0.11 * (1 - q)) * steady;
    f.v.y += Math.hypot(f.v.x, f.v.z) * Math.tan(tilt);
    this.launch(s, sw, f.v, spin, q, target);
  }

  private serve(s: Side, sw: Swing): void {
    const q = sw.quality;
    const amount = { topspin: 330, backspin: -300, flat: 40 }[sw.type];
    const spin = spinVector(s, amount * this.style(s).spin * lerp(0.6, 1, q), sw.sideSpin * 280 * Math.min(1.35, this.style(s).curve));
    const sigma = 0.02 + 0.16 * (1 - q);
    const k = sgn(s);
    const target = {
      x: clamp(sw.aim.x + this.rng.gauss() * sigma, -0.85, 0.85),
      z: -k * clamp(-k * sw.aim.z + this.rng.gauss() * sigma, 0.3, 1.36),
    };
    const v = solveServe(this.ball.p, spin, target, 0.02);
    v.y += this.rng.gauss() * 0.22 * (1 - q);
    this.setPhase('rally');
    this.launch(s, sw, v, spin, q, target);
  }

  private launch(s: Side, sw: Swing, v: V3, spin: V3, quality: number, target: Target): void {
    this.ball.v = v;
    this.ball.w = spin;
    this.quiet = 0;
    this.ref.onHit(s);
    const speed = len(v);
    this.stats.topSpeed[s] = Math.max(this.stats.topSpeed[s], speed);
    this.events.push({
      type: 'hit', side: s, stroke: sw.type, shot: sw.shot, curve: !!sw.curve, speed, rpm: (len(spin) * 60) / (2 * Math.PI),
      timing: sw.timing, quality, serve: sw.serve, hand: sw.hand, pivot: !!sw.pivot, pos: { ...this.ball.p }, target,
    });
    this.replan();
    if (!sw.serve) this.settle(s, sw.shot);
  }
}
