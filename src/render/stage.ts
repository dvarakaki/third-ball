import * as THREE from 'three';
import type { Athlete } from '../athletes';
import { clamp } from '../sim/ball';
import { BALL, TABLE } from '../sim/constants';
import { CHANGE_TIME, type Match, type Ray, SERVE_CONTACT } from '../sim/match';
import type { Side } from '../sim/rules';
import { drawFigure } from './figure';
import { FONT, Pen } from './pen';
import { Rig } from './rig';
import { CORAL, CREAM, INK, drawArena, drawNet, drawRally, drawTable, drawTableShadow } from './scene';
import { ARENAS, type Arena, TABLES, type TableLook } from './venues';
import { Walk } from './walk';

export const FH = '#ffc53d', BH = '#8fe4ff';
const APPROACH = 0.6; // s em que o anel fecha
/** Câmera: distância da rede e altura. De lado ela passa mais perto, para caber entre os painéis, e por isso sobe e abre o ângulo (graus). */
const CAM = { z: 5.3, y: 3.7, side: 3.3, lift: 1.6, open: 7 };
type Spot = { p: THREE.Vector3; t: number };

/** Palco 2D: vetor chapado sobre uma câmera em perspectiva. Só lê a simulação. */
export class Stage {
  readonly camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  showRing = true;
  /** Onde se joga: só muda o desenho, nunca a física. */
  arena: Arena = ARENAS.classica;
  table: TableLook = TABLES.marinho;
  /** Câmera do desenho: igual à do jogo, menos na troca de lado, quando dá a volta na mesa. */
  private view = new THREE.PerspectiveCamera();
  private walks: [Walk, Walk] | null = null;
  /** Quantas meias voltas a quadra já deu. O jogador 0 é sempre o de baixo; quem gira é o resto. */
  private turns = 0;
  private pen: Pen;
  private rigs: { rig: Rig; who: Athlete; swoosh: { a: THREE.Vector3; b: THREE.Vector3; t: number }[] }[] = [];
  private t = 0;
  private cheerV = 0;
  private trail: Spot[] = [];
  private burst = { p: new THREE.Vector3(), t: 1, good: false, big: false };
  private mark = { x: 0, z: 0, t: 0 };
  private cursor: { x: number; y: number; t: number }[] = [];
  private rally = { n: 0, pulse: 0 };
  private kick = 0;
  private dpr = 1;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.pen = new Pen(canvas.getContext('2d', { alpha: false })!);
    addEventListener('resize', () => this.resize());
    this.aim(this.camera, 0);
    this.reset();
  }

  /** Câmera a `a` radianos do lugar de sempre, atrás do jogador 0. */
  private aim(cam: THREE.PerspectiveCamera, a: number): void {
    const s = Math.sin(a), c = Math.cos(a);
    cam.position.set(CAM.side * s, CAM.y + CAM.lift * s * s, CAM.z * c);
    cam.lookAt(0.1 * s, 0.62 + 0.15 * s * s, 0.1 * c);
    cam.updateMatrixWorld();
  }
  /** Passa a desenhar visto de `a`. */
  private from(a: number): void {
    this.view.fov = this.camera.fov + CAM.open * Math.sin(a) ** 2;
    this.aim(this.view, a);
    this.pen.look(this.view, innerWidth, innerHeight);
  }

  private resize(): void {
    this.dpr = Math.min(devicePixelRatio, 2);
    this.canvas.width = Math.round(innerWidth * this.dpr);
    this.canvas.height = Math.round(innerHeight * this.dpr);
    const a = (this.camera.aspect = innerWidth / innerHeight);
    // em telas estreitas abre o ângulo para caber a largura de jogo
    const half = Math.tan((19.5 * Math.PI) / 180) * Math.max(1, 1.02 / a);
    this.camera.fov = clamp((2 * Math.atan(half) * 180) / Math.PI, 39, 74);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.pen.look(this.camera, innerWidth, innerHeight);
  }

  /** Partida nova: limpa os rastros e refaz a projeção. A câmera é fixa: a mão aprende o espaço e nada balança. */
  reset(): void {
    this.cursor.length = 0;
    this.walks = null;
    this.turns = 0;
    this.resize();
  }
  setPlayers(a: Athlete, b: Athlete): void {
    this.rigs = [a, b].map((who, i) => ({ rig: new Rig(i as Side, who.lefty, who.penhold), who, swoosh: [] }));
  }
  celebrate(winner: Side, power: number): void {
    this.rigs[winner].rig.mood = power;
    this.rigs[1 - winner].rig.mood = -power;
  }
  cheer(v: number): void { this.cheerV = Math.max(this.cheerV, v); }
  resetBall(): void { this.trail.length = 0; this.rally.n = 0; }
  clearMark(): void { this.mark.t = Math.min(this.mark.t, 0.35); }

  /** Qualquer golpe: estouro no contato e contador do rali. */
  hit(pos: THREE.Vector3Like, target: { x: number; z: number }, good: boolean, mine: boolean, rally: number, speed: number, smash: boolean): void {
    this.burst = { p: new THREE.Vector3().copy(pos), t: 0, good, big: smash };
    if (smash) this.kick = 2.2;
    this.rally = { n: rally, pulse: 1 };
    this.trail.length = 0;
    if (mine) { this.mark = { ...target, t: 1 }; this.kick = Math.max(this.kick, clamp((speed - 8) / 8, 0, 1)); }
  }

  /** Ponteiro (NDC) -> raio no mundo. */
  ray(nx: number, ny: number, out: Ray): void {
    const o = this.camera.position;
    const p = new THREE.Vector3(nx, ny, 0.5).unproject(this.camera).sub(o);
    const dz = Math.min(p.z, -1e-3);
    out.x = o.x; out.y = o.y; out.z = o.z;
    out.ax = p.x / dz;
    out.ay = p.y / dz;
  }
  /** Mundo -> pixels, para textos ancorados na cena. */
  project(p: THREE.Vector3Like): { x: number; y: number } { return this.pen.at(p); }

  /** Começa e termina a troca de lado. Devolve o ângulo da câmera em volta da mesa. */
  private changeEnds(m: Match): number {
    if (m.phase !== 'change') {
      if (this.walks) {
        this.walks = null;
        this.turns++;
        for (const r of this.rigs) r.rig.turnAround();
      }
      return 0;
    }
    if (!this.walks) {
      // cada um vai por um lado da mesa; o jogador 0 escolhe o mais perto
      const own = (i: Side) => { const k = i ? -1 : 1, a = this.rigs[i].rig.spot, b = m.players[i]; return [{ x: a.x * k, z: a.z * k }, { x: b.x * k, z: b.z * k }] as const; };
      const way = this.rigs[0].rig.spot.x < 0 ? -1 : 1;
      this.walks = [new Walk(...own(0), way), new Walk(...own(1), way)];
      this.mark.t = 0;
      this.trail.length = 0;
    }
    const u = clamp((m.phaseTime - 0.3) / (CHANGE_TIME - 0.6), 0, 1);
    return this.walks[0].way * Math.PI * u * u * (3 - 2 * u);
  }

  update(m: Match, dt: number, simDt: number, ahead: number, pointer: { x: number; y: number } | null): void {
    this.t += dt;
    const pen = this.pen, c = pen.c, cam = this.view.position;
    const angle = this.changeEnds(m), court = angle + this.turns * Math.PI;
    this.cheerV += (0.02 - this.cheerV) * (1 - Math.exp(-dt * 0.8));
    this.rally.pulse *= Math.exp(-dt * 9);
    this.kick *= Math.exp(-dt * 14);
    const z = 1 + 0.012 * this.kick;
    c.setTransform(this.dpr * z, 0, 0, this.dpr * z, (innerWidth * this.dpr * (1 - z)) / 2, (innerHeight * this.dpr * (1 - z)) / 2);
    c.lineCap = c.lineJoin = 'round';

    const b = m.ball;
    const ball = new THREE.Vector3(b.p.x + b.v.x * ahead, b.p.y + b.v.y * ahead, b.p.z + b.v.z * ahead);
    const live = m.phase === 'rally' || m.phase === 'over';
    if (live && simDt > 0) this.trail.unshift({ p: ball.clone(), t: m.time });
    while (this.trail.length && m.time - this.trail[this.trail.length - 1].t > 0.13) this.trail.pop();

    this.from(court);
    drawArena(pen, this.arena, this.t, this.cheerV);
    this.from(angle);
    if (m.phase === 'rally' || m.phase === 'over') drawRally(pen, this.rally.n, this.rally.pulse);
    drawTableShadow(pen, this.arena, this.table);
    for (const r of this.rigs) {
      r.rig.update(m, simDt, this.walks?.[r.rig.side]);
      const j = r.rig.joints;
      pen.disc(j.hips.x, 0, (j.ankle[0].z + j.ankle[1].z) / 2, 0.5, 0.27, this.arena.shade);
    }
    const overTable = Math.abs(ball.x) < TABLE.halfW && Math.abs(ball.z) < TABLE.halfL && ball.y > TABLE.top;
    const paintBall = () => this.drawBall(m, ball, overTable);
    const far = m.players[1].z, near = m.players[0].z;
    let done = m.phase === 'change'; // entre um game e outro a bola não aparece
    if (ball.z < far - 0.3) { paintBall(); done = true; }
    this.drawPlayer(1, m, simDt, cam);
    if (!done && !overTable && ball.z < TABLE.halfL && ball.y < TABLE.top) { paintBall(); done = true; }
    this.from(court);
    drawTable(pen, this.arena, this.table);
    this.from(angle);
    if (this.mark.t > 0) {
      this.mark.t = Math.max(0, this.mark.t - dt / 1.4);
      pen.disc(this.mark.x, TABLE.top, this.mark.z, 0.12, 0.12, `rgb(251 241 221 / ${0.45 * Math.min(1, this.mark.t * 2.5)})`);
    }
    if (!done && ball.z < 0) { paintBall(); done = true; }
    drawNet(pen, this.arena, this.table);
    if (!done && ball.z < near - 0.75) { paintBall(); done = true; }
    this.drawPlayer(0, m, simDt, cam);
    if (!done) paintBall();
    this.drawBurst(dt);
    if (pointer) this.drawGuides(m, pointer);
    c.setTransform(1, 0, 0, 1, 0, 0);
  }

  private drawPlayer(i: Side, m: Match, dt: number, cam: THREE.Vector3): void {
    const r = this.rigs[i];
    if (!r) return;
    const j = r.rig.joints, sw = m.players[i].swing;
    // rastro da raquete: forma cheia que afina
    if (dt > 0) r.swoosh.unshift({ a: j.blade.clone().addScaledVector(j.grip, -0.1), b: j.blade.clone().addScaledVector(j.grip, 0.06), t: m.time });
    while (r.swoosh.length && m.time - r.swoosh[r.swoosh.length - 1].t > 0.11) r.swoosh.pop();
    if (sw && m.time > sw.contactAt - 0.05 && r.swoosh.length > 2) {
      const n = r.swoosh.length, A: THREE.Vector3[] = [], B: THREE.Vector3[] = [];
      r.swoosh.forEach((s, k) => { const f = k / (n - 1); A.push(s.a); B.unshift(s.b.clone().lerp(s.a, f)); });
      this.pen.c.globalAlpha = 0.55 * clamp(1 - (m.time - sw.contactAt) / 0.24, 0, 1);
      this.pen.poly([...A, ...B], sw.hand === 'fh' ? FH : BH);
      this.pen.c.globalAlpha = 1;
    }
    drawFigure(this.pen, j, r.who.look, cam);
  }

  private drawBall(m: Match, p: THREE.Vector3, over: boolean): void {
    const pen = this.pen, r = BALL.r * 1.5;
    if (m.phase !== 'done') pen.disc(p.x, over ? TABLE.top : 0, p.z, r * 1.2, r * 1.2, 'rgb(5 16 30 / .45)');
    const top = m.ball.w.x * Math.sign(m.ball.v.z || 1);
    const color = Math.abs(top) < 60 ? CREAM : top > 0 ? FH : BH;
    if (this.trail.length > 2) {
      const n = this.trail.length, L: { x: number; y: number }[] = [], R: typeof L = [];
      this.trail.forEach((s, i) => {
        const a = pen.at(this.trail[Math.max(0, i - 1)].p), q = pen.at(this.trail[Math.min(n - 1, i + 1)].p), o = pen.at(s.p);
        const l = Math.hypot(q.x - a.x, q.y - a.y) || 1, w = r * o.s * (1 - i / (n - 1)) * 0.95;
        L.push({ x: o.x - ((q.y - a.y) / l) * w, y: o.y + ((q.x - a.x) / l) * w });
        R.unshift({ x: o.x + ((q.y - a.y) / l) * w, y: o.y - ((q.x - a.x) / l) * w });
      });
      pen.c.globalAlpha = 0.6;
      pen.path([...L, ...R], color);
      pen.c.globalAlpha = 1;
    }
    pen.dot(p, r + 0.007, INK, 5);
    pen.dot(p, r, '#ffffff', 3.8);
  }

  private drawBurst(dt: number): void {
    const b = this.burst, c = this.pen.c;
    b.t = Math.min(1, b.t + dt / (b.big ? 0.32 : 0.2));
    if (b.t >= 1) return;
    const o = this.pen.at(b.p), e = 1 - (1 - b.t) ** 3, R = o.s * (b.big ? 0.5 : b.good ? 0.24 : 0.16);
    c.strokeStyle = b.good ? FH : CREAM;
    c.lineWidth = o.s * 0.022 * (1 - b.t);
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.3;
      c.moveTo(o.x + Math.cos(a) * R * (0.35 + 0.5 * e), o.y + Math.sin(a) * R * (0.35 + 0.5 * e));
      c.lineTo(o.x + Math.cos(a) * R * (0.45 + 0.6 * e), o.y + Math.sin(a) * R * (0.45 + 0.6 * e));
    }
    c.stroke();
  }

  private drawGuides(m: Match, ptr: { x: number; y: number }): void {
    const c = this.pen.c, p = m.players[0];
    let left = -1, at: THREE.Vector3Like | null = null, label = '', color = FH;
    if (m.phase === 'toss' && m.server === 0 && !p.swing) { left = SERVE_CONTACT - m.phaseTime; at = { x: m.ball.p.x, y: 0.99, z: m.ball.p.z }; label = 'Saque'; }
    else if (m.phase === 'rally' && p.plan && !p.swing && p.racket?.missed !== p.plan.id) {
      left = p.plan.time - m.time;
      at = p.plan.pos;
      const fh = p.plan.hand === 'fh';
      color = fh ? FH : BH;
      label = p.plan.pivot ? 'Pivô' : fh ? 'Forehand' : 'Backhand';
      if (p.plan.kind === 'high') label += ', bola alta';
      else if (p.plan.kind === 'short') label += ', bola curta';
    }
    if (at && left > -0.08 && this.showRing) {
      const o = this.pen.at(at), R = o.s * 0.095, k = 1 + Math.max(0, left / APPROACH) * 2;
      c.globalAlpha = clamp(1.6 - left / APPROACH, 0.45, 1);
      c.beginPath();
      c.arc(o.x, o.y, R, 0, Math.PI * 2);
      c.fillStyle = 'rgb(251 241 221 / .16)';
      c.fill();
      c.beginPath();
      c.arc(o.x, o.y, R * k, 0, Math.PI * 2);
      c.strokeStyle = color;
      c.lineWidth = left < 0.12 ? 7 : 4.5;
      c.stroke();
      c.font = `700 19px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const w = c.measureText(label).width + 20, y = o.y - R * k - 22;
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(o.x - w / 2, y - 14, w, 28, 6);
      c.fill();
      c.fillStyle = INK;
      c.fillText(label, o.x, y + 1);
      c.globalAlpha = 1;
    }
    // ponteiro: ponto com cauda, mostra o gesto
    const x = ((ptr.x + 1) / 2) * innerWidth, y = ((1 - ptr.y) / 2) * innerHeight, now = performance.now();
    this.cursor.unshift({ x, y, t: now });
    while (this.cursor.length > 1 && now - this.cursor[this.cursor.length - 1].t > 120) this.cursor.pop();
    c.strokeStyle = CREAM;
    for (let i = 1; i < this.cursor.length; i++) {
      const f = 1 - i / this.cursor.length;
      c.globalAlpha = 0.7 * f;
      c.lineWidth = 9 * f;
      c.beginPath();
      c.moveTo(this.cursor[i - 1].x, this.cursor[i - 1].y);
      c.lineTo(this.cursor[i].x, this.cursor[i].y);
      c.stroke();
    }
    c.globalAlpha = 1;
    c.beginPath();
    c.arc(x, y, 7, 0, Math.PI * 2);
    c.fillStyle = CORAL;
    c.fill();
    c.lineWidth = 2.5;
    c.stroke();
  }
}
