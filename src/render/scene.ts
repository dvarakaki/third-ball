import { COURT, NET, TABLE } from '../sim/constants';
import { type Pen, hull } from './pen';
import { type Arena, type TableLook, mix } from './venues';

/** Paleta do Third Ball. As cores de cada arena e de cada mesa estão em `venues.ts`. */
export const INK = '#0b2b31', CREAM = '#fbf1dd', CORAL = '#ff6b4a';
type V = { x: number; y: number; z: number };
type XZ = [number, number];
const P = (x: number, y: number, z: number): V => ({ x, y, z });
const quad = (x0: number, x1: number, y: number, z0: number, z1: number) => [P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)];
/** Lateral entre dois pontos do chão, de `y0` a `y1`. */
const side = (a: XZ, b: XZ, y0: number, y1: number) => [P(a[0], y0, a[1]), P(b[0], y0, b[1]), P(b[0], y1, b[1]), P(a[0], y1, a[1])];
const UP = P(0, 1, 0);

const ROWS = 6;
const seats: { x: number; y: number; z: number; j: number; end: number }[][] = [];
{
  let q = 11;
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < ROWS; r++) {
    const list: (typeof seats)[0] = [];
    const y = 0.95 + r * 0.5, d = 5 + r * 0.8, e = 8.2 + r * 0.85;
    for (const s of [-1, 1]) {
      for (let x = -d; x <= d; x += 0.6) if (rnd() < 0.93) list.push({ x: x + rnd() * 0.1, y, z: s * e, j: rnd() * 6.3, end: s });
      for (let z = -7.6; z <= 7.6; z += 0.6) if (rnd() < 0.93) list.push({ x: s * d, y, z: z + rnd() * 0.1, j: rnd() * 6.3, end: 0 });
    }
    seats.push(list);
  }
}

const { halfW: CW, halfL: CL, barrierH: CH } = COURT;
/** Cantos da quadra, em volta: quatro ou oito. `k` encolhe em direção à mesa. */
const RECT: XZ[] = [[-CW, -CL], [-CW, CL], [CW, CL], [CW, -CL]];
const OCTO: XZ[] = [[-CW, -4.4], [-CW, 4.4], [-2, CL], [2, CL], [CW, 4.4], [CW, -4.4], [2, -CL], [-2, -CL]];
const octo = (k: number) => OCTO.map(([x, z]) => P(x - Math.sign(x) * k, 0, z - Math.sign(z) * k));

/** Palco numa das pontas: telão com a cidade, portal de oito lados e passarela. */
const STAGE = { z: -9.2, half: 6.8, y: 0.1, h: 3.3 };
function drawStage(pen: Pen, a: Arena, flash: number): void {
  const { z, half, y, h } = STAGE;
  if (pen.eye.z < z) return;
  const at = (x: number, v: number) => P(x, y + v, z), sky = mix(a.ink, a.glow, 0.34 + 0.12 * flash);
  pen.poly([at(-half, 0), at(half, 0), at(half, h), at(-half, h)], sky);
  const near = mix(a.glow, '#ffffff', 0.12 + 0.2 * flash), far = mix(a.ink, a.glow, 0.58);
  for (const s of a.city ?? []) pen.poly(s.pts.map(([px, py]) => at(px, py)), s.hole ? sky : s.far ? far : near);
  const ring = (r: number) => Array.from({ length: 8 }, (_, i) => { const t = ((i + 0.5) * Math.PI) / 4; return at(r * Math.cos(t), 1.45 + r * Math.sin(t)); });
  for (const [r, color] of [[1.75, a.ink], [1.6, near], [1.52, a.ink], [1.36, near], [1.28, a.ink], [1.12, near], [1.04, a.ink]] as const) pen.poly(ring(r), color);
  pen.poly(quad(-0.95, 0.95, 0, z, -CL), a.glow);
  pen.poly(quad(-0.88, 0.88, 0, z, -CL), a.wall);
}

/** Fachos que descem sobre os cantos da quadra e balançam quando a torcida vibra. */
function drawLights(pen: Pen, a: Arena, t: number, cheer: number): void {
  const c = pen.c, color = mix(a.glow, '#ffffff', 0.55);
  for (const sx of [-1, 1]) for (const [z, reach] of [[-5.1, 1.9], [-1.7, 2.75], [1.7, 2.75], [5.1, 1.9]]) {
    const top = P(sx * 5.2, 7.5, z * 1.5), sway = cheer * 0.7 * Math.sin(t * 2.6 + z), x = sx * reach + sway, o = pen.at(top);
    if (o.d < 1) continue;
    const rim: { x: number; y: number }[] = [];
    for (let i = 0; i < 28; i++) {
      const w = (i * Math.PI) / 14, q = pen.at(P(x + 0.62 * Math.cos(w), 0, z + 0.62 * Math.sin(w)));
      if (q.d < 0.6) { rim.length = 0; break; }
      rim.push(q);
    }
    if (!rim.length) continue;
    c.globalAlpha = 0.055 + 0.06 * cheer;
    pen.path(hull([...rim, { x: o.x - 0.12 * o.s, y: o.y }, { x: o.x + 0.12 * o.s, y: o.y }]), color);
    c.globalAlpha = 0.1 + 0.08 * cheer;
    pen.path(rim, color);
  }
  c.globalAlpha = 1;
}

export function drawArena(pen: Pen, a: Arena, t: number, cheer: number): void {
  const c = pen.c, show = !!a.city, flash = show ? cheer * (0.5 + 0.5 * Math.sin(t * 7)) : 0;
  c.fillStyle = a.ink;
  c.fillRect(0, 0, pen.w, pen.h);
  if (show) drawStage(pen, a, flash);
  for (let r = ROWS - 1; r >= 0; r--) {
    c.beginPath();
    for (const p of seats[r]) {
      if (show && p.end < 0) continue; // ali fica o palco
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
  if (show) {
    pen.poly(octo(0), a.floor);
    pen.poly(octo(0.42), a.glow);
    pen.poly(octo(0.46), a.floor);
    pen.poly(octo(1.25), a.lane);
  } else {
    pen.poly(quad(-CW, CW, 0, -CL, CL), a.floor);
    pen.poly(quad(-1.9, 1.9, 0, -CL, CL), a.lane);
  }
  drawWalls(pen, a, flash);
  if (show) drawLights(pen, a, t, cheer);
}

/** Painéis em volta da quadra, só os que mostram a face de dentro. */
function drawWalls(pen: Pen, a: Arena, flash: number): void {
  const pts = a.city ? OCTO : RECT, y = CH / 2 + 0.05;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    // `r` é a direita de quem olha o painel de dentro da quadra
    const r = P((p[0] - q[0]) / len, 0, (p[1] - q[1]) / len), on = (m: number): XZ => [p[0] - r.x * m, p[1] - r.z * m];
    if ((pen.eye.x - p[0]) * -r.z + (pen.eye.z - p[1]) * r.x < 0) return;
    pen.poly(side(p, q, 0, CH), p[1] === -CL && q[1] === -CL ? a.back : a.wall);
    const long = len > 5 && p[0] === q[0], spot = (m: number) => P(on(m)[0], y, on(m)[1]);
    if (!a.city) {
      pen.poly(side(p, q, 0, 0.09), a.glow);
      if (long) for (const z of [-4, -0.8, 2.4]) pen.logo(P(p[0], y, z), r, UP, 0.36, CREAM, CORAL);
      return;
    }
    if (long) {
      // aceso, apagado, aceso: o nome da cidade e a logo se revezam
      const w = len / 3, lit = mix(a.glow, '#ffffff', 0.25 * flash);
      for (const k of [0, 2]) {
        pen.poly(side(on(k * w), on((k + 1) * w), 0, CH), lit);
        pen.text(a.name.toUpperCase(), spot((k + 0.5) * w), r, UP, 0.36, a.ink);
      }
      pen.logo(spot(1.5 * w), r, UP, 0.34, CREAM, a.glow);
    } else if (p[0] !== q[0] && p[1] !== q[1]) {
      // cantos: três faixas inclinadas
      for (const k of [0.32, 0.5, 0.68]) {
        const m = on(k * len), n = on(k * len + 0.17), s = 0.22;
        pen.poly([P(m[0], 0.2, m[1]), P(n[0], 0.2, n[1]), P(n[0] - r.x * s, 0.56, n[1] - r.z * s), P(m[0] - r.x * s, 0.56, m[1] - r.z * s)], a.glow);
      }
    }
    pen.poly(side(p, q, CH - 0.05, CH), mix(a.glow, '#ffffff', 0.35));
    pen.poly(side(p, q, 0, 0.05), a.glow);
  });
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

export function drawTableShadow(pen: Pen, a: Arena, look: TableLook): void {
  pen.poly(quad(-TABLE.halfW - 0.1, TABLE.halfW + 0.02, 0, -TABLE.halfL + 0.1, TABLE.halfL + 0.12), a.shade);
  if (look.legs) return;
  // a base acesa clareia o chão em volta
  pen.c.globalAlpha = 0.2;
  pen.disc(0, 0, 0, 0.95, 1.5, look.led ?? a.glow);
  pen.disc(0, 0, 0, 0.72, 1.26, look.led ?? a.glow);
  pen.c.globalAlpha = 1;
}

/** Base inteiriça, estreita no meio, com o contorno aceso. */
const WAIST: XZ[] = [[0.5, 0], [0.23, 0.32], [0.44, TABLE.top - 0.07]];
function drawBase(pen: Pen, look: TableLook, led: string): void {
  const E = 1.08, body = mix(look.top, '#000000', 0.5), eye = pen.eye;
  const face = (z: number, k: number, up: number) => [...WAIST.map(([x, y]) => P(x - k, y + (y ? 0 : up), z)), ...[...WAIST].reverse().map(([x, y]) => P(k - x, y + (y ? 0 : up), z))];
  for (const s of [-1, 1]) {
    if (eye.x * s < 0.5) continue;
    for (const [i, color] of [[1, body], [0, mix(body, '#ffffff', 0.07)]] as const) {
      const [x0, y0] = WAIST[i], [x1, y1] = WAIST[i + 1];
      pen.poly([P(s * x0, y0, -E), P(s * x0, y0, E), P(s * x1, y1, E), P(s * x1, y1, -E)], color);
    }
    pen.poly([P(s * 0.25, 0.29, -E), P(s * 0.25, 0.29, E), P(s * 0.25, 0.35, E), P(s * 0.25, 0.35, -E)], led);
  }
  const z = eye.z > 0 ? E : -E;
  pen.poly(face(z, 0, 0), led);
  pen.poly(face(z, 0.045, 0.05), body);
}

export function drawTable(pen: Pen, a: Arena, look: TableLook): void {
  const { halfW: W, halfL: L, top: Y } = TABLE;
  if (look.legs) for (const z of [-L + 0.45, L - 0.45]) for (const s of [-1, 1]) {
    pen.poly([P(s * 0.16, Y - 0.05, z), P(s * 0.34, Y - 0.05, z), P(s * 0.62, 0, z), P(s * 0.5, 0, z)], look.legs);
  }
  else drawBase(pen, look, look.led ?? a.glow);
  // os quatro lados: na troca de lado a câmera dá a volta, e o tampo cobre os que ficam atrás
  for (const z of [-L, L]) pen.poly(side([-W, z], [W, z], Y - 0.07, Y), look.side);
  for (const s of [-1, 1]) pen.poly(side([s * W, -L], [s * W, L], Y - 0.07, Y), look.side);
  pen.poly(quad(-W, W, Y, -L, L), CREAM);
  const e = 0.024;
  pen.poly(quad(-W + e, W - e, Y, -L + e, L - e), look.top);
  pen.poly(quad(-W + e, W - e, Y, 0, L - e), look.near);
  pen.poly(quad(-0.005, 0.005, Y, -L, L), CREAM);
}

export function drawNet(pen: Pen, a: Arena, look: TableLook): void {
  const x = NET.halfW, y0 = TABLE.top, y1 = NET.top, c = pen.c;
  pen.poly([P(-x, y0, 0), P(x, y0, 0), P(x, y1, 0), P(-x, y1, 0)], 'rgb(251 241 221 / .16)');
  c.beginPath();
  for (let i = -22; i <= 22; i++) { const a = pen.at(P((i / 22) * x, y0, 0)), b = pen.at(P((i / 22) * x, y1, 0)); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); }
  for (let i = 1; i < 4; i++) { const h = y0 + ((y1 - y0) * i) / 4, a = pen.at(P(-x, h, 0)), b = pen.at(P(x, h, 0)); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); }
  c.strokeStyle = 'rgb(251 241 221 / .3)';
  c.lineWidth = 1;
  c.stroke();
  pen.line(P(-x, y1, 0), P(x, y1, 0), 0.02, look.tape ?? mix(a.glow, '#ffffff', 0.2));
  for (const s of [-1, 1]) pen.line(P(s * x, y0 - 0.05, 0), P(s * x, y1 + 0.01, 0), 0.028, look.post ?? a.glow);
}
