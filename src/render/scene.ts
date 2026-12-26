import { COURT, NET, TABLE } from '../sim/constants';
import type { Pen } from './pen';
import type { Arena, TableLook } from './venues';

/** Paleta do Third Ball. As cores de cada arena e de cada mesa estão em `venues.ts`. */
export const INK = '#0b2b31', CREAM = '#fbf1dd', CORAL = '#ff6b4a';
const P = (x: number, y: number, z: number) => ({ x, y, z });
const quad = (x0: number, x1: number, y: number, z0: number, z1: number) => [P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)];

const ROWS = 6;
const seats: { x: number; y: number; z: number; j: number }[][] = [];
{
  let q = 11;
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < ROWS; r++) {
    const list: (typeof seats)[0] = [];
    const y = 0.95 + r * 0.5, d = 5 + r * 0.8, e = 8.2 + r * 0.85;
    for (const s of [-1, 1]) {
      for (let x = -d; x <= d; x += 0.6) if (rnd() < 0.93) list.push({ x: x + rnd() * 0.1, y, z: s * e, j: rnd() * 6.3 });
      for (let z = -7.6; z <= 7.6; z += 0.6) if (rnd() < 0.93) list.push({ x: s * d, y, z: z + rnd() * 0.1, j: rnd() * 6.3 });
    }
    seats.push(list);
  }
}

export function drawArena(pen: Pen, a: Arena, t: number, cheer: number): void {
  const c = pen.c;
  c.fillStyle = a.ink;
  c.fillRect(0, 0, pen.w, pen.h);
  for (let r = ROWS - 1; r >= 0; r--) {
    c.beginPath();
    for (const p of seats[r]) {
      const o = pen.at({ x: p.x, y: p.y + cheer * 0.22 * Math.max(0, Math.sin(t * 9 + p.j)), z: p.z });
      if (o.d < 1 || o.x < -60 || o.x > pen.w + 60 || o.y < -60) continue;
      const k = o.s;
      c.moveTo(o.x + 0.13 * k, o.y);
      c.arc(o.x, o.y, 0.13 * k, 0, Math.PI * 2);
      c.moveTo(o.x - 0.23 * k, o.y + 0.75 * k);
      c.lineTo(o.x - 0.23 * k, o.y + 0.38 * k);
      c.arc(o.x, o.y + 0.38 * k, 0.23 * k, Math.PI, 0);
      c.lineTo(o.x + 0.23 * k, o.y + 0.75 * k);
    }
    c.fillStyle = a.crowd[ROWS - 1 - r];
    c.fill();
  }
  const { halfW: W, halfL: L, barrierH: H } = COURT;
  pen.poly(quad(-W, W, 0, -L, L), a.floor);
  pen.poly(quad(-1.9, 1.9, 0, -L, L), a.lane);
  // painéis
  const wall = (p: [number, number], q: [number, number], fill: string) => {
    pen.poly([P(p[0], 0, p[1]), P(q[0], 0, q[1]), P(q[0], H, q[1]), P(p[0], H, p[1])], fill);
    pen.poly([P(p[0], 0, p[1]), P(q[0], 0, q[1]), P(q[0], 0.09, q[1]), P(p[0], 0.09, p[1])], a.glow);
  };
  wall([-W, -L], [-W, L], a.wall);
  wall([W, -L], [W, L], a.wall);
  wall([-W, L], [W, L], a.wall);
  wall([-W, -L], [W, -L], a.back);
  const u = P(0, 1, 0), y = H / 2 + 0.05;
  for (const z of [-4, -0.8, 2.4]) {
    pen.logo(P(-W, y, z), P(0, 0, -1), u, 0.36, CREAM, CORAL);
    pen.logo(P(W, y, z), P(0, 0, 1), u, 0.36, CREAM, CORAL);
  }
}

/** Contador do rali pintado no chão, ao lado da mesa. */
export function drawRally(pen: Pen, n: number, pulse: number): void {
  if (n < 3) return;
  const hot = n >= 12 ? CORAL : CREAM, u = P(0, 0, -1), r = P(1, 0, 0), s = 1 + 0.16 * pulse;
  pen.c.globalAlpha = 0.9;
  pen.text(String(n), P(-2.05, 0, 0.1), r, u, 1.15 * s, hot);
  pen.c.globalAlpha = 0.7;
  pen.text('RALI', P(-2.05, 0, 0.85), r, u, 0.3, CREAM, 600);
  pen.c.globalAlpha = 1;
}

export function drawTableShadow(pen: Pen, a: Arena): void {
  pen.poly(quad(-TABLE.halfW - 0.1, TABLE.halfW + 0.02, 0, -TABLE.halfL + 0.1, TABLE.halfL + 0.12), a.shade);
}

export function drawTable(pen: Pen, look: TableLook): void {
  const { halfW: W, halfL: L, top: Y } = TABLE;
  // pés em V
  for (const z of [-L + 0.45, L - 0.45]) for (const s of [-1, 1]) {
    pen.poly([P(s * 0.16, Y - 0.05, z), P(s * 0.34, Y - 0.05, z), P(s * 0.62, 0, z), P(s * 0.5, 0, z)], look.legs);
  }
  // os quatro lados: na troca de lado a câmera dá a volta, e o tampo cobre os que ficam atrás
  for (const z of [-L, L]) pen.poly([P(-W, Y - 0.07, z), P(W, Y - 0.07, z), P(W, Y, z), P(-W, Y, z)], look.side);
  for (const s of [-1, 1]) pen.poly([P(s * W, Y - 0.07, -L), P(s * W, Y - 0.07, L), P(s * W, Y, L), P(s * W, Y, -L)], look.side);
  pen.poly(quad(-W, W, Y, -L, L), CREAM);
  const e = 0.024;
  pen.poly(quad(-W + e, W - e, Y, -L + e, L - e), look.top);
  pen.poly(quad(-W + e, W - e, Y, 0, L - e), look.near);
  pen.poly(quad(-0.005, 0.005, Y, -L, L), CREAM);
}

export function drawNet(pen: Pen, look: TableLook): void {
  const x = NET.halfW, y0 = TABLE.top, y1 = NET.top, c = pen.c;
  pen.poly([P(-x, y0, 0), P(x, y0, 0), P(x, y1, 0), P(-x, y1, 0)], 'rgb(251 241 221 / .16)');
  c.beginPath();
  for (let i = -22; i <= 22; i++) { const a = pen.at(P((i / 22) * x, y0, 0)), b = pen.at(P((i / 22) * x, y1, 0)); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); }
  for (let i = 1; i < 4; i++) { const h = y0 + ((y1 - y0) * i) / 4, a = pen.at(P(-x, h, 0)), b = pen.at(P(x, h, 0)); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); }
  c.strokeStyle = 'rgb(251 241 221 / .3)';
  c.lineWidth = 1;
  c.stroke();
  pen.line(P(-x, y1, 0), P(x, y1, 0), 0.02, look.tape);
  for (const s of [-1, 1]) pen.line(P(s * x, y0 - 0.05, 0), P(s * x, y1 + 0.01, 0), 0.028, look.post);
}
