import type * as THREE from 'three';
import { LETTERS, LOGO_BALL, LOGO_H, LOGO_STROKE, LOGO_W } from '../logo';

type P = THREE.Vector3Like;
/** Ponto na tela com a escala local (pixels por metro) e a distância à câmera. */
export interface Pt { x: number; y: number; s: number; d: number }

export const FONT = '"Bahnschrift", "DIN Alternate", "Roboto Condensed", "Arial Narrow", sans-serif';
const NEAR = 0.25;
/** Traçados da logo, criados no primeiro uso: fora do navegador não há Path2D. */
let glyphs: [number, Path2D][] | undefined;

/** Casca convexa de pontos da tela. */
export function hull<T extends { x: number; y: number }>(pts: T[]): T[] {
  pts.sort((a, b) => a.x - b.x || a.y - b.y);
  const half = (list: T[]) => {
    const h: T[] = [];
    for (const p of list) {
      while (h.length > 1 && (h[h.length - 1].x - h[h.length - 2].x) * (p.y - h[h.length - 2].y) - (h[h.length - 1].y - h[h.length - 2].y) * (p.x - h[h.length - 2].x) <= 0) h.pop();
      h.push(p);
    }
    h.pop();
    return h;
  };
  return [...half(pts), ...half(pts.reverse())];
}

/** Desenho vetorial: projeta pontos do mundo e preenche formas chapadas. */
export class Pen {
  private v = new Float64Array(12);
  private f = 1;
  w = 1;
  h = 1;
  /** Onde está a câmera: decide que faces aparecem. */
  eye: P = { x: 0, y: 0, z: 0 };
  constructor(readonly c: CanvasRenderingContext2D) {}

  look(cam: THREE.PerspectiveCamera, w: number, h: number): void {
    const e = cam.matrixWorldInverse.elements;
    this.v.set([e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]]);
    this.f = h / 2 / Math.tan((cam.fov * Math.PI) / 360);
    this.w = w;
    this.h = h;
    this.eye = { x: cam.position.x, y: cam.position.y, z: cam.position.z };
  }
  private view(p: P): [number, number, number] {
    const v = this.v;
    return [v[0] * p.x + v[1] * p.y + v[2] * p.z + v[3], v[4] * p.x + v[5] * p.y + v[6] * p.z + v[7], -(v[8] * p.x + v[9] * p.y + v[10] * p.z + v[11])];
  }
  private flat([x, y, d]: [number, number, number]): Pt {
    const s = this.f / Math.max(NEAR, d);
    return { x: this.w / 2 + x * s, y: this.h / 2 - y * s, s, d };
  }
  at(p: P): Pt { return this.flat(this.view(p)); }

  /** Polígono do mundo, recortado no plano próximo. */
  poly(pts: P[], fill: string): void {
    const q = pts.map((p) => this.view(p)), out: Pt[] = [];
    q.forEach((a, i) => {
      const b = q[(i + 1) % q.length];
      if (a[2] >= NEAR) out.push(this.flat(a));
      if (a[2] >= NEAR !== b[2] >= NEAR) {
        const t = (NEAR - a[2]) / (b[2] - a[2]);
        out.push(this.flat([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]));
      }
    });
    if (out.length > 2) this.path(out, fill);
  }
  path(pts: { x: number; y: number }[], fill: string | CanvasGradient): void {
    const c = this.c;
    c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }

  /** Casca convexa de esferas projetadas: membros, tronco e tênis saem todos daqui. */
  blob(balls: [P, number][], fill: string): void {
    const pts: { x: number; y: number }[] = [];
    for (const [p, r] of balls) {
      const o = this.at(p), R = r * o.s, n = 26;
      for (let i = 0; i < n; i++) pts.push({ x: o.x + R * Math.cos((i * 2 * Math.PI) / n), y: o.y + R * Math.sin((i * 2 * Math.PI) / n) });
    }
    this.path(hull(pts), fill);
  }
  dot(p: P, r: number, fill: string, min = 0): void {
    const o = this.at(p), c = this.c;
    c.beginPath();
    c.arc(o.x, o.y, Math.max(min, r * o.s), 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
  }
  /** Elipse deitada no chão ou na mesa. */
  disc(x: number, y: number, z: number, rx: number, rz: number, fill: string): void {
    const pts: P[] = [];
    for (let i = 0; i < 36; i++) pts.push({ x: x + rx * Math.cos((i * Math.PI) / 18), y, z: z + rz * Math.sin((i * Math.PI) / 18) });
    this.poly(pts, fill);
  }
  line(a: P, b: P, width: number, color: string): void {
    const p = this.at(a), q = this.at(b), c = this.c;
    if (p.d < NEAR || q.d < NEAR) return;
    c.beginPath();
    c.moveTo(p.x, p.y);
    c.lineTo(q.x, q.y);
    c.strokeStyle = color;
    c.lineWidth = Math.max(0.6, (width * (p.s + q.s)) / 2);
    c.stroke();
  }
  /** Texto apoiado num plano do mundo: `r` e `u` são a direita e o cima (m). Letra a letra, segue a perspectiva. */
  text(str: string, o: P, r: P, u: P, size: number, fill: string, weight = 700): void {
    const c = this.c, px = 100;
    c.font = `${weight} ${px}px ${FONT}`;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.fillStyle = fill;
    const k = size / px;
    let x = -c.measureText(str).width / 2;
    for (const ch of str) {
      const w = c.measureText(ch).width;
      this.onPlane(o, r, u, k, x + w / 2, () => c.fillText(ch, -w / 2, px * 0.36));
      x += w;
    }
  }
  /** A logo apoiada num plano do mundo, com `size` metros de altura. */
  logo(o: P, r: P, u: P, size: number, fill: string, ball: string): void {
    const c = this.c, k = size / LOGO_H, B = LOGO_BALL;
    const at = (x: number, draw: () => void) => this.onPlane(o, r, u, k, x - LOGO_W / 2, () => { c.translate(-x, -LOGO_H / 2); draw(); });
    glyphs ??= LETTERS.map(([x, d]) => [x, new Path2D(d)]);
    c.save();
    c.strokeStyle = fill;
    c.lineWidth = LOGO_STROKE;
    c.lineCap = 'butt';
    c.lineJoin = 'miter';
    for (const [x, path] of glyphs) at(x, () => c.stroke(path));
    c.fillStyle = ball;
    at(B.x, () => { c.beginPath(); c.arc(B.x, B.y, B.r, 0, Math.PI * 2); c.fill(); });
    c.restore();
  }
  /** Desenha com a origem a `x` unidades de `o` ao longo de `r`; `k` são os metros por unidade. */
  private onPlane(o: P, r: P, u: P, k: number, x: number, draw: () => void): void {
    const c = this.c, m = x * k, e = 0.05;
    const mid = { x: o.x + r.x * m, y: o.y + r.y * m, z: o.z + r.z * m };
    const a = this.at(mid);
    if (a.d <= NEAR) return;
    const b = this.at({ x: mid.x + r.x * e, y: mid.y + r.y * e, z: mid.z + r.z * e });
    const t = this.at({ x: mid.x + u.x * e, y: mid.y + u.y * e, z: mid.z + u.z * e });
    c.save();
    c.transform(((b.x - a.x) / e) * k, ((b.y - a.y) / e) * k, (-(t.x - a.x) / e) * k, (-(t.y - a.y) / e) * k, a.x, a.y);
    draw();
    c.restore();
  }
}
