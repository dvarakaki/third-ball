import type { Athlete } from '../athletes';
import { CONTACT, Hero } from '../render/portrait';
import { enter, still } from './motion';

const FLIGHT = 0.72, HITS = 6;
type P = { x: number; y: number };

/** Os dois atletas do menu. De tempos em tempos trocam bola por cima da rede, se ninguém estiver escolhendo. */
export class Duel {
  private heroes: Hero[] = [];
  private ball = document.createElement('i');
  private pointer: P | null = null;
  private now = 0;
  private rally: { from: 0 | 1; at: number; left: number } | null = null;
  private next = 1.9;

  constructor(private table: HTMLElement) {
    this.ball.className = 'rally';
    this.ball.setAttribute('aria-hidden', 'true');
    table.insertBefore(this.ball, table.lastElementChild);
    addEventListener('pointermove', (e) => { this.pointer = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null; });
    table.querySelectorAll('.hero').forEach((el, i) => el.addEventListener('pointerdown', () => { this.hush(); this.heroes[i].swing(this.now); }));
  }

  /** Troca o atleta: o antigo se abaixa atrás da borda e o novo surge batendo. */
  set(i: 0 | 1, a: Athlete): void {
    const box = this.table.querySelectorAll('.hero')[i], out = '0 102%', first = !this.heroes[i];
    const h = (this.heroes[i] = new Hero(a, i ? -1 : 1));
    for (const old of [...box.children]) {
      if (still() || old.getAnimations().some((n) => n.id === 'out')) { old.remove(); continue; }
      const go = old.animate([{}, { translate: out }], { duration: 150, easing: 'ease-in', id: 'out', fill: 'forwards' });
      go.onfinish = () => old.remove();
    }
    box.append(h.canvas);
    if (first) return;
    enter(h.canvas, { translate: out }, 400, 130, 'cubic-bezier(.2,1.25,.4,1)');
    h.swing(this.now + 0.2);
    this.hush();
  }

  /** Alguém está mexendo no menu: a troca de bola espera. */
  hush(): void { this.rally = null; this.next = this.now + 5; this.ball.style.opacity = '0'; }
  /** Os dois batem juntos quando a partida começa. */
  go(): void { this.hush(); for (const h of this.heroes) h.swing(this.now - 0.12); }

  tick(dt: number): void {
    if (still()) return;
    const t = (this.now += dt), boxes = this.heroes.map((h) => h.canvas.getBoundingClientRect());
    const beside = boxes[1].left > boxes[0].left + boxes[0].width / 2; // no celular um fica sobre o outro: sem troca de bola
    if (!this.rally && t > this.next) {
      this.next = t + 5;
      if (beside) { this.rally = { from: Math.random() < 0.5 ? 0 : 1, at: t + CONTACT, left: HITS }; this.heroes[this.rally.from].swing(t); }
    }
    const at = this.fly(t, boxes), eye = at ?? this.pointer;
    this.heroes.forEach((h, i) => {
      const b = boxes[i];
      h.draw(t, dt, eye && { x: ((eye.x - b.left) / b.width - 0.5) * 1.6, y: 0.35 - (eye.y - b.top) / b.height });
    });
  }

  private fly(t: number, boxes: DOMRect[]): P | null {
    const r = this.rally;
    if (!r || t < r.at) return null;
    const to = (1 - r.from) as 0 | 1, spot = (i: number): P => ({ x: boxes[i].left + this.heroes[i].contact.x * boxes[i].width, y: boxes[i].top + this.heroes[i].contact.y * boxes[i].height });
    const x = (t - r.at) / FLIGHT, last = r.left === 1;
    // o recebedor arma a tempo de bater quando a bola chega
    if (!last && t >= r.at + FLIGHT - CONTACT && r.left > 0) { this.heroes[to].swing(r.at + FLIGHT - CONTACT); r.left = -r.left; }
    if (x >= 1) {
      if (last) { this.rally = null; this.next = t + 6; this.ball.style.opacity = '0'; return null; }
      this.rally = { from: to, at: r.at + FLIGHT, left: Math.abs(r.left) - 1 };
      return this.fly(t, boxes);
    }
    const a = spot(r.from), b = spot(to), arc = 4 * x * (1 - x), o = this.table.getBoundingClientRect();
    const p = { x: a.x + (b.x - a.x) * x, y: a.y + (b.y - a.y) * x - arc * boxes[0].height * 0.2 };
    this.ball.style.opacity = String(last ? Math.min(1, (1 - x) * 3) : 1);
    this.ball.style.transform = `translate(${p.x - o.left}px, ${p.y - o.top}px) scale(${1 + arc * 0.35})`;
    return p;
  }
}
