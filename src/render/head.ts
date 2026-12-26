import * as THREE from 'three';
import { clamp, lerp } from '../sim/ball';
import type { Head } from './heads';
import { hull, type Pen, type Pt } from './pen';

type V = THREE.Vector3;
type XY = [number, number];
type XYZ = [number, number, number];
/** Corte horizontal da cabeça: elipse de meia largura `w` e meia profundidade `d`, centrada em `c`. */
interface Ring { w: number; d: number; c: number }

const DEG = Math.PI / 180;
/** Tamanho da cabeça (um pouco maior que a real, para o rosto se ler) e altura da linha dos olhos, em metros. */
const SIZE = 1.24, EYES = 0.028;
/** Alturas do rosto, em frações da distância dos olhos ao queixo, com a frente e a nuca em larguras do rosto. */
const LEVELS: XYZ[] = [[0.72, 0.9, -0.6], [0.5, 1.12, -0.8], [0.25, 1.18, -0.9], [0, 1.12, -0.9], [-0.25, 1.17, -0.5], [-0.5, 1.2, -0.38], [-0.7, 1.2, -0.12], [-0.8, 1.17, 0.1]];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const blend = (a: string, b: string, t: number) => { const p = rgb(a), q = rgb(b); return `#${p.map((v, i) => Math.round(lerp(v, q[i], t)).toString(16).padStart(2, '0')).join('')}`; };
const shade = (hex: string, t: number) => blend(hex, '#3a1208', t);

/** Valor interpolado numa tabela de alturas em ordem decrescente. */
function table(rows: number[][], y: number, col: number): number {
  if (y >= rows[0][0]) return rows[0][col];
  for (let i = 1; i < rows.length; i++) if (y >= rows[i][0]) return lerp(rows[i][col], rows[i - 1][col], (y - rows[i][0]) / (rows[i - 1][0] - rows[i][0]));
  return rows[rows.length - 1][col];
}
/** Refina uma tabela com uma curva suave que passa pelas mesmas linhas. */
function smooth(rows: number[][], steps = 4): number[][] {
  const q = (i: number) => rows[clamp(i, 0, rows.length - 1)];
  return rows.flatMap((b, i) => i === rows.length - 1 ? [b] : Array.from({ length: steps }, (_, n) => {
    const t = n / steps, a = q(i - 1), d = q(i + 1), e = q(i + 2);
    return b.map((v, j) => (j ? 0.5 * (2 * v + (d[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * d[j] - e[j]) * t * t + (3 * v - a[j] - 3 * d[j] + e[j]) * t * t * t) : lerp(v, d[j], t)));
  }));
}
/** Ruído fixo: a mesma mecha sai igual em todo quadro. */
const noise = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

/** O que não muda de um quadro para outro, montado uma vez por atleta. */
function model(h: Head) {
  const W = h.width[2], L = h.chin;
  const face = smooth(LEVELS.map(([t, f, b], i) => [t, h.depth?.[i][0] ?? f, h.depth?.[i][1] ?? b]).map(([t, front, back], i) => [t * L, i ? h.width[i - 1] : h.width[0] * 0.85, front * W, back * W]));
  // o queixo fecha em arco, a partir da profundidade do último nível
  const [cf, cb] = h.depth?.[7] ?? [1.17, 0.1];
  for (const a of [15, 30, 45, 60, 75, 86]) face.push([-L * (0.8 + 0.2 * Math.sin(a * DEG)), h.width[6] * 1.04 * Math.cos(a * DEG), W * (cf - 0.15 * Math.sin(a * DEG)), W * (cb + (0.6 - cb) * Math.sin(a * DEG))]);
  const mane = smooth([[h.hair[0][0] + 1, 4], ...h.hair], 6);
  const wide = Math.max(...h.hair.map(([, w]) => w)), fw = 1.18 * W + 5;
  const skin = (y: number): Ring => { const w = table(face, y, 1), f = table(face, y, 2), b = table(face, y, 3); return { w, d: (f - b) / 2, c: (f + b) / 2 }; };
  /** Superfície do cabelo; abaixo da testa o volume de trás não passa para a frente do rosto. */
  const hair = (y: number, behind = false, deg = 0): Ring => {
    const w = table(mane, y, 1), k = y > 40 ? w / wide : 1, f = behind && y < 40 ? (h.cropped && y > 12 ? 0.95 : 0.4) * W : (fw + h.quiff * clamp((y - 40) / 30, 0, 1)) * k ** 0.7, b = -((h.occiput ?? 1.72) * W + 4) * k ** 0.7 * (1 - 0.34 * clamp((14 - y) / 62, 0, 1) ** 1.3);
    const r = { w, d: (f - b) / 2, c: (f + b) / 2 }, t = behind ? 0 : clamp((16 - y) / 16, 0, 1) * clamp((112 - Math.abs(deg)) / 24, 0, 1), q = skin(y);
    // a costeleta encosta na pele em vez de sobrar para fora do rosto
    return { w: lerp(r.w, q.w + 0.6, t), d: lerp(r.d, q.d + 0.6, t), c: lerp(r.c, q.c, t) };
  };
  // linha do cabelo em volta da cabeça toda: nuca, atrás da orelha, costeleta, testa e de volta
  const back = (s: number): XY[] => [[180 * s, h.nape], [150 * s, h.nape], [124 * s, h.nape * 0.6], [106 * s, -6], [92 * s, 2]];
  const front = h.line.map(([x, y]): XY => [Math.asin(clamp(x / hair(y).w, -0.985, 0.985)) / DEG, y]);
  const line = [...back(-1), ...front, ...back(1).reverse()];
  const rings = (at: (y: number) => Ring, ys: number[]) => ys.flatMap((y): XYZ[] => { const r = at(y); return Array.from({ length: 24 }, (_, i) => { const a = i * 15 * DEG; return [r.w * Math.sin(a), y, r.c + r.d * Math.cos(a)]; }); });
  const hairBall = rings((y) => hair(y, true), mane.map(([y]) => y).filter((y) => y >= h.nape));
  // acima do ponto mais alto da testa é cabelo em volta toda
  const brink = Math.max(...h.line.map(([, y]) => y)), faceBall = rings(skin, face.map(([y]) => y).filter((y) => y < brink + 3)), crown = rings((y) => hair(y), [brink, ...mane.map(([y]) => y).filter((y) => y > brink)]);
  // pontas soltas que quebram o contorno liso do cabelo
  const tufts: XYZ[][] = [];
  const top = h.hair[0][0];
  if (h.spike) for (let i = 0; i < (h.tufts ?? 40); i++) {
    const y = lerp(38, top, noise(i + 0.3) ** 0.7), a = (i * 137.5 + noise(i) * 40) * DEG, r = hair(y), n = h.spike * (0.5 + noise(i * 1.9));
    const at = (da: number, k: number, up: number): XYZ => [(r.w + k) * Math.sin(a + da), y + up, r.c + (r.d + k) * Math.cos(a + da)];
    const lift = clamp((y - 20) / (top - 20), 0, 1), lean = (noise(i * 5.3) - 0.5) * 0.25 + h.sweep * 0.004;
    tufts.push([at(-0.26, -2, -6), at(lean, n * (0.9 - lift * 0.4), n * lift), at(0.26, -2, -6)]);
  }
  return { W, L, k: (h.length / L) * SIZE, skin, hair, line, faceBall, hairBall, crown, tufts, top, brink };
}
const cache = new WeakMap<Head, ReturnType<typeof model>>();

/** Curva suave que passa pelos pontos. */
function curve(c: CanvasRenderingContext2D, p: Pt[], closed: boolean, go = false): void {
  const n = p.length, q = (i: number) => (closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]);
  if (go) c.lineTo(p[0].x, p[0].y); else c.moveTo(p[0].x, p[0].y);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = q(i - 1), b = q(i), d = q(i + 1), e = q(i + 2);
    c.bezierCurveTo(b.x + (d.x - a.x) / 6, b.y + (d.y - a.y) / 6, d.x - (e.x - b.x) / 6, d.y - (e.y - b.y) / 6, d.x, d.y);
  }
}

/**
 * Cabeça de um atleta. As medidas vêm de retratos, com a origem entre os olhos: x para a direita de quem vê,
 * y para cima e z para a frente. `F` é o referencial do rosto, `neck` pinta o pescoço entre o cabelo de trás e o rosto.
 */
export function drawHead(pen: Pen, o: V, F: readonly V[], cam: V, h: Head, tone: string, lefty: boolean, lid: number, neck: () => void): void {
  let m = cache.get(h);
  if (!m) cache.set(h, (m = model(h)));
  const { W, L, k, skin, hair, line, top, brink } = m, c = pen.c, m1 = lefty ? 1 : -1;
  const at = (x: number, y: number, z: number) => pen.at({
    x: o.x + (F[0].x * x * m1 + F[1].x * y + F[2].x * z) * k + F[1].x * EYES,
    y: o.y + (F[0].y * x * m1 + F[1].y * y + F[2].y * z) * k + F[1].y * EYES,
    z: o.z + (F[0].z * x * m1 + F[1].z * y + F[2].z * z) * k + F[1].z * EYES,
  });
  const see = cam.clone().sub(o).normalize(), vx = see.dot(F[0]) * m1, vz = see.dot(F[2]), turn = Math.atan2(vx, vz) / DEG;
  const px = pen.at(o).s * k, near = px > 0.42, wash = (a: number) => { c.globalAlpha = a; };
  const outline = (pts: XYZ[]) => hull(pts.map(([x, y, z]) => at(x, y, z)));
  const stroke = (pts: Pt[], width: number, color: string) => { c.beginPath(); curve(c, pts, false); c.strokeStyle = color; c.lineWidth = Math.max(0.5, width * px); c.stroke(); };
  const shape = (pts: Pt[], color: string) => { c.beginPath(); curve(c, pts, true); c.fillStyle = color; c.fill(); };
  /** Ponto do rosto visto de frente, assentado na superfície. */
  const on = (x: number, y: number, z = 0) => { const r = skin(y), q = clamp(x / r.w, -0.99, 0.99); return at(x, y, r.c + r.d * Math.sqrt(1 - q * q) + z); };
  const facing = (x: number, y: number) => { const r = skin(y), q = clamp(x / r.w, -0.99, 0.99); return (q / r.w) * vx + (Math.sqrt(1 - q * q) / r.d) * vz; };
  const over = (deg: number, y: number, z = 0) => { const r = hair(y, false, ((deg + 540) % 360) - 180); return at((r.w + z) * Math.sin(deg * DEG), y, r.c + (r.d + z) * Math.cos(deg * DEG)); };

  /** Tudo que é cabelo do lado visível, da linha do cabelo até o alto. `drop` desce a linha, para a sombra. */
  const cover = (drop: number) => {
    const lo = turn - 89, hi = turn + 89, pts: XY[] = [];
    const all = [-360, 0, 360].flatMap((d) => line.map(([a, y]): XY => [a + d, y]));
    const cut = (a: number): XY => { const i = Math.max(1, all.findIndex(([b]) => b >= a)), [p, u] = all[i - 1], [q, v] = all[i]; return [a, lerp(u, v, (a - p) / (q - p || 1))]; };
    pts.push(cut(lo), ...all.filter(([a]) => a > lo && a < hi), cut(hi));
    c.beginPath();
    const low = pts.map(([a, y]) => over(a, y - drop));
    if (h.jagged) low.forEach((p, i) => { const b = low[i - 1]; if (b) c.quadraticCurveTo(lerp(b.x, p.x, p.y > b.y ? 0.25 : 0.4), lerp(b.y, p.y, p.y > b.y ? 0.6 : 0.35), p.x, p.y); else c.moveTo(p.x, p.y); }); else curve(c, low, false);
    const side = (a: number, from: number) => Array.from({ length: 15 }, (_, i) => over(a, lerp(from, top, Math.sin((i / 14) * 90 * DEG))));
    for (const p of [...side(hi, pts[pts.length - 1][1]), ...side(lo, pts[0][1]).reverse()]) c.lineTo(p.x, p.y);
    c.closePath();
    // vista de cima, aparece também o outro lado do cocuruto (mesmo sentido do resto, para somar)
    if (cam.clone().sub(o).dot(F[1]) > brink * k + EYES) { outline(m.crown).reverse().forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); }
  };
  const ear = (s: number) => {
    const r = skin(-10), y0 = -L * 0.02 + (h.earTop ?? 0), H = L * 0.45 + (h.earTop ?? 0), out = 14 * h.ear;
    const e = (u: number, v: number) => at(s * (r.w - 3 + out * u), y0 - H * v, -6 - 24 * u);
    shape([e(-0.1, 0.1), e(0.45, -0.02), e(1.05, 0.12), e(1.1, 0.42), e(0.72, 0.78), e(0.3, 1), e(-0.1, 0.82)], shade(tone, 0.1));
    if (near && vz > -0.3) shape([e(0.25, 0.2), e(0.72, 0.18), e(0.76, 0.42), e(0.42, 0.66), e(0.2, 0.55)], shade(tone, 0.3));
  };

  // ---- atrás do rosto
  for (const [r, s, t] of m.tufts) pen.path([at(...r), at(...s), at(...t)], h.color);
  pen.path(outline(m.hairBall), h.color);
  for (const [x, y, z, r] of h.lobes ?? []) { const p = at(x, y, z); c.beginPath(); c.arc(p.x, p.y, r * px, 0, 7); c.fillStyle = h.color; c.fill(); }
  neck();
  for (const s of [-1, 1]) if (s * vx < 0.3) ear(s);

  // ---- rosto
  const rim = outline(m.faceBall);
  pen.path(rim, tone);
  c.save();
  c.clip();
  const N = h.nose[1], [mw, my, up, down, smile] = h.mouth;
  if (vz > -0.35) {
    if (h.beard) for (const d of [0, 6]) {
      // duas camadas: a barba rala some aos poucos na bochecha. A cor é opaca porque de lado as duas metades se sobrepõem
      const edge: XY[] = [[1.02, 2], [0.93, -L * 0.2], [0.78, -L * 0.36], [0.56, my + 3], [0.42, (N + my) / 2], [0.2, N - 6]].map(([x, y]) => [x * W, y - d]);
      for (const s of [-1, 1]) {
        c.beginPath();
        curve(c, edge.map(([x, y]) => on(s * Math.min(x, skin(y).w * 0.99), y)), false);
        for (const p of [on(0, N - 6 - d), at(0, N, W * 2), at(0, -L * 1.3, W * 2), at(s * W, -L * 1.3, 0), at(s * W * 1.3, -L * 0.5, -W * 0.2)]) c.lineTo(p.x, p.y);
        c.fillStyle = blend(tone, h.beardColor ?? h.color, h.beard * (d ? 0.8 : 0.55)); c.fill();
      }
    }
    if (h.blush) for (const s of [-1, 1]) if (facing(s * W * 0.55, N) > 0) { const p = on(s * W * 0.56, N + 4); const r = W * 0.42 * px, g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); g.addColorStop(0, '#e0493c'); g.addColorStop(1, '#e0493c00'); wash(h.blush); c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fillStyle = g; c.fill(); wash(1); }
    if (h.lines && near) for (const s of [-1, 1]) if (facing(s * mw, my) > 0) { wash(h.lines); stroke([on(s * (h.nose[0] + 5), N + 1), on(s * (mw * 0.72 + 8), lerp(N, my, 0.45)), on(s * (mw + 7), my + 2)], 1.3, shade(tone, 0.55)); wash(1); }
    if (h.folds && near) for (const s of [-1, 1]) if (facing(s * mw, my) > 0) { wash(h.folds); stroke([on(s * (h.nose[0] + 3), N + 5), on(s * (mw + 3), lerp(N, my, 0.4)), on(s * (mw + 8.5), my - 1), on(s * (mw + 6), my - 11)], 1.5, shade(tone, 0.5)); wash(1); }
  }
  // sombra do rosto: uma faixa na borda do lado oposto à luz
  c.beginPath();
  for (const d of [0, 1]) { rim.forEach((p, i) => (i ? c.lineTo(p.x - 3.2 * d * px, p.y - 2.2 * d * px) : c.moveTo(p.x - 3.2 * d * px, p.y - 2.2 * d * px))); c.closePath(); }
  wash(0.15); c.fillStyle = '#3a1208'; c.fill('evenodd'); wash(1);
  if (near) for (const [x, y] of h.moles ?? []) if (facing(x, y) > 0) { const p = on(x, y); c.beginPath(); c.arc(p.x, p.y, 1.5 * px, 0, 7); c.fillStyle = shade(tone, 0.62); c.fill(); }
  // sombra do cabelo na testa
  cover(4.5);
  c.fillStyle = shade(tone, 0.2);
  c.fill();

  if (vz > -0.35) for (const s of [-1, 1]) {
    const { x: ex, w: ew, open, low, tilt, fold, iris } = h.eyes;
    if (facing(s * ex, 0) <= 0) continue;
    const p = (u: number, y: number, z = 0) => on(s * (ex + u * ew), y, z);
    const lash = [p(-1, -1.6), p(-0.55, open * 0.72), p(0.05, open), p(0.62, open * 0.66 + tilt * 0.4), p(1.04, tilt)];
    if (h.deep) {
      // olho fundo: sombra da sobrancelha até a pálpebra, mais larga do lado do nariz
      const [[ix, iy], [ax, ay], [tx, ty]] = h.brow;
      wash(h.deep);
      shape([on(s * (ix - 4), iy - 1), on(s * ax, ay), on(s * tx, ty), p(1.15, tilt - 1), p(0.2, -low * 0.4), p(-1.1, -3), on(s * 8, -7)], shade(tone, 0.45));
      wash(1);
    }
    const under = [p(1.04, tilt), p(0.55, -low * 0.72 + tilt * 0.4), p(-0.05, -low), p(-0.6, -low * 0.8), p(-1, -1.6)];
    if (lid) stroke(under, 2.4, '#2a1a17');
    else {
      c.save();
      c.beginPath(); curve(c, lash, false); curve(c, under, false, true); c.closePath();
      c.fillStyle = h.eyes.white ?? '#f3ebe4'; c.fill();
      c.clip();
      const q = p(0, 0.3), r = Math.max(5.7, open * 1.3) * px, wide = Math.max(0.45, Math.abs(p(0.3, 0).x - p(-0.3, 0).x) / (ew * 0.6 * px));
      const disc = (rr: number, color: string, dx = 0, dy = 0) => { c.beginPath(); c.ellipse(q.x + dx * px, q.y + dy * px, rr * Math.min(1, wide), rr, 0, 0, 7); c.fillStyle = color; c.fill(); };
      disc(r, shade(iris, 0.45)); disc(r * 0.82, iris); disc(r * 0.45, '#120c0c');
      if (near) disc(1.5 * px, '#ffffff', -1.8, -2);
      c.restore();
      if (near) { wash(0.45); stroke(under, 0.9, shade(tone, 0.6)); wash(1); }
      stroke(lash, 1.9, '#2a1a16');
    }
    if (fold && near) { wash(0.6); stroke([p(-0.7, open * 0.6 + fold * 0.7), p(-0.45, open + fold * 0.85), p(0.1, open + fold), p(0.7, open * 0.7 + fold), p(1.12, tilt + fold * 0.55)], 1.1, shade(tone, 0.5)); wash(1); }
    if (h.bags && near) { wash(h.bags); stroke([p(-0.85, -low - 2.2), p(-0.3, -low - 5), p(0.35, -low - 5.2), p(0.95, -low - 2.4)], 1.2, shade(tone, 0.5)); wash(1); }
    // sobrancelha: começo, arco e ponta
    const [[ix, iy], [ax, ay], [tx, ty]] = h.brow, t = h.browSize, b = (x: number, y: number) => on(s * x, y);
    const tail = (side: number) => (h.browTail ? [b(lerp(ax, tx, 0.62), lerp(ay, ty, 0.5) + side * t * 0.4 * h.browTail)] : []);
    wash(h.browAlpha);
    shape([b(ix, iy - t * 0.2), b(ix + 1.5, iy + t * 0.3), b((ix + ax) / 2, (iy + ay) / 2 + t * 0.52), b(ax, ay + t * 0.4), ...tail(1), b(tx, ty), ...tail(-1), b(ax, ay - t * 0.4), b((ix + ax) / 2, (iy + ay) / 2 - t * 0.44), b(ix + 2, iy - t * 0.4)], h.browColor);
    wash(1);
  }
  c.restore();

  // ---- nariz e boca saem do contorno de perfil
  if (vz > -0.2) {
    const nw = h.nose[0], tip = 14 + (h.nose[2] ?? 0), ball = h.bulb ?? 0;
    /** Meio da base do nariz: um ponto, ou um arco quando a ponta é redonda. */
    const round = (y: number, z: number) => (ball ? [on(-nw * 0.3, y - ball * 0.72, z), on(0, y - ball, z), on(nw * 0.3, y - ball * 0.72, z)] : [on(0, y, z)]);
    for (const s of vx > 0 ? [-1, 1] : [1, -1]) {
      const pts = [on(0, 3), on(0, N * 0.45, tip * 0.45), on(0, N + 7, tip), on(0, N - ball * 0.5, tip * 0.75), on(s * nw * 0.7, N - 0.5, 3), on(s * nw, N + 4, 0), on(s * nw * 0.8, N + 9, 0), on(s * nw * 0.34, N * 0.4, 0)];
      if (s * vx < -0.55) continue;
      pen.path(pts, tone);
      if (s > 0 === vx <= 0.35) { wash(0.34); pen.path(pts, shade(tone, 0.2)); wash(1); }
    }
    if (Math.abs(vx) < 0.92) {
      shape([on(-nw * 0.95, N + 2.5, 1), on(-nw * 0.5, N + 2.2, 5), ...round(N + 1.6, tip * 0.8), on(nw * 0.5, N + 2.2, 5), on(nw * 0.95, N + 2.5, 1), on(nw * 0.5, N - 1.8, 3), ...round(N - 3.2, 5).reverse(), on(-nw * 0.5, N - 1.8, 3)], shade(tone, 0.32));
      if (near) for (const s of [-1, 1]) if (s * vx > -0.5) {
        shape([on(s * nw * 0.22, N + 0.2, 7), on(s * nw * 0.45, N + 2, 5), on(s * nw * 0.7, N + 0.6, 3), on(s * nw * 0.45, N - 0.8, 4)], shade(tone, 0.75));
        wash(0.7); stroke([on(s * nw * 0.86, N + 11, 1), on(s * nw * 1.04, N + 5, 0), on(s * nw * 0.8, N - 0.5, 1)], 1.2, shade(tone, 0.45)); wash(1);
      }
    }
    if (facing(0, my) > 0) {
      const edge = (s: number) => (facing(s * mw, my) > 0 ? mw : mw * 0.35 * clamp((0.95 - Math.abs(vx)) / 0.25, 0, 1)) * s, l = edge(-1), r = edge(1), gap = h.teeth ?? 0, lip = blend(h.lips, tone, 0.3);
      const a = on(l, my + smile), b = on(r, my + smile * (h.smirk ?? 1));
      if (gap) shape([a, on(l * 0.5, my + 0.5 + smile * 0.2, 2), on(0, my, 3), on(r * 0.5, my + 0.5 + smile * 0.2, 2), b, on(r * 0.5, my - gap, 2), on(0, my - gap * 1.25, 3), on(l * 0.5, my - gap, 2)], '#4a1f1c');
      if (gap) shape([on(l * 0.78, my + smile * 0.6, 2), on(0, my + 1, 3), on(r * 0.78, my + smile * 0.6, 2), on(r * 0.45, my - gap * 0.62, 2), on(0, my - gap * 0.85, 3), on(l * 0.45, my - gap * 0.62, 2)], '#f6f1ea');
      c.beginPath();
      curve(c, [a, on(l * 0.62, my + up * 0.62 + smile * 0.4, 2), on(l * 0.24, my + up, 4), on(0, my + up * 0.74, 4), on(r * 0.24, my + up, 4), on(r * 0.62, my + up * 0.62 + smile * 0.4, 2), b], false);
      curve(c, [b, on(r * 0.45, my + smile * 0.15, 3), on(0, my - 0.6, 4), on(l * 0.45, my + smile * 0.15, 3), a], false, true);
      c.fillStyle = shade(lip, 0.12); c.fill();
      c.beginPath();
      curve(c, [a, on(l * 0.45, my + smile * 0.15 - gap, 3), on(0, my - 0.6 - gap * 1.2, 4), on(r * 0.45, my + smile * 0.15 - gap, 3), b], false);
      curve(c, [b, on(r * 0.55, my - down * 0.76 - gap * 0.9 + smile * 0.25, 3), on(0, my - down - gap, 4), on(l * 0.55, my - down * 0.76 - gap * 0.9 + smile * 0.25, 3), a], false, true);
      c.fillStyle = lip; c.fill();
      if (!gap) stroke([a, on(l * 0.45, my + smile * 0.15, 3), on(0, my - 0.6, 4), on(r * 0.45, my + smile * 0.15, 3), b], 1.4, shade(lip, 0.62));
      if (near) { wash(0.3); stroke([on(-mw * 0.32, my - down - gap - 4.5, 0), on(0, my - down - gap - 5.5, 0), on(mw * 0.32, my - down - gap - 4.5, 0)], 1.6, shade(tone, 0.45)); wash(1); }
    }
  }

  // ---- cabelo da frente
  cover(0);
  c.fillStyle = h.color;
  c.fill();
  c.save();
  c.clip();
  if (h.fade) {
    // lados raspados: a pele aparece aos poucos, de cima para baixo
    for (const s of [-1, 1]) {
      const arc = Array.from({ length: 32 }, (_, i) => s * (56 + i * 4)).filter((a) => Math.abs(((a - turn + 900) % 360) - 180) < 89);
      if (arc.length < 2) continue;
      // o degradê começa no ponto mais baixo da borda, para ela não aparecer com a cabeça inclinada
      const low = arc.reduce((a, b) => (over(b, 52).y > over(a, 52).y ? b : a)), hi = over(low, 52), lo = over(low, -4), g = c.createLinearGradient(hi.x, hi.y, lo.x, lo.y);
      g.addColorStop(0, `${tone}00`); g.addColorStop(1, tone);
      wash(h.fade);
      pen.path([...arc.map((a) => over(a, 54)), ...arc.reverse().map((a) => over(a, -70))], g);
      wash(1);
    }
  }
  if (px > 0.18 && h.cropped) for (let i = 0; i < 150; i++) {
    // cabelo rente: riscos curtos espalhados, sem mechas compridas
    const a = i * 137.5 % 360 - 180, d = ((a - turn + 540) % 360) - 180;
    if (Math.abs(d) > 84) continue;
    const j = Math.max(1, line.findIndex(([b]) => b >= a)), low = Math.max(line[j][1], line[j - 1][1]) + 3, y = lerp(low, top - 12, noise(i * 3.1) ** 0.8);
    wash(i % 3 ? 0.55 : 0.8);
    stroke([over(a, y), over(a + h.sweep * 0.25, y + 5), over(a + h.sweep * 0.6, y + 9 + noise(i * 1.7) * 4)], 1.3, i % 3 ? h.light : h.dark);
    wash(1);
  } else if (px > 0.18) for (let i = 0; i < 46; i++) {
    // fios: seguem o penteado, do redemoinho até a linha do cabelo
    const a = -180 + (i + noise(i) * 0.8) * 7.9, d = ((a - turn + 540) % 360) - 180;
    if (Math.abs(d) > 86) continue;
    const j = Math.max(1, line.findIndex(([b]) => b >= a)), end = Math.min(line[j][1], line[j - 1][1]) + 3 + noise(i * 2.3) * 16, from = lerp(top - 5, 62, noise(i * 7.7) * 0.8);
    if (from < end + 8) continue;
    const mid = h.part === undefined ? h.sweep * clamp(1.5 - Math.abs(a) / 60, -0.2, 1) : clamp(h.part - a, -40, 40);
    wash(i % 3 ? 0.4 : 0.7);
    stroke([over(a + mid, from), over(a + mid * 0.5, lerp(from, end, 0.42)), over(a + mid * 0.12, lerp(from, end, 0.78)), over(a, end)], i % 3 ? 1.5 : 2.2, i % 3 ? h.light : h.dark);
    wash(1);
  }
  c.restore();
  if (h.part !== undefined && Math.abs(h.part - turn) < 80) { wash(0.7); stroke([over(h.part, line.reduce((v, [a, y]) => (Math.abs(a - h.part!) < 9 ? Math.max(v, y) : v), 40)), over(h.part, top - 14), over(h.part, top - 3)], 1.8, h.dark); wash(1); }
  for (const s of [-1, 1]) if (s * vx >= 0.3) ear(s);

  // ---- óculos por cima de tudo
  if (h.glasses && vz > -0.25) {
    const { color, inner, outer, top: gt, bottom, taper, rim: thick, clear } = h.glasses, mid = (inner + outer) / 2, half = (outer - inner) / 2, cy = (gt + bottom) / 2, hy = (gt - bottom) / 2;
    const z = (x: number) => 1.12 * W + 9 - (x * x) / (W * 2.6);
    for (const s of [-1, 1]) if (s * vx > -0.8) {
      const lens = Array.from({ length: 36 }, (_, i) => {
        const a = i * 10 * DEG, q = (v: number) => Math.sign(v) * Math.abs(v) ** 0.42, v = q(Math.sin(a)), x = s * (mid + half * q(Math.cos(a)) * (v < 0 ? 1 + v * taper : 1));
        return at(x, cy + hy * v, z(x));
      });
      pen.path(lens, 'rgb(235 244 255 / .2)');
      c.strokeStyle = color; c.lineWidth = Math.max(0.8, thick * px); c.stroke();
      if (clear) { c.beginPath(); lens.slice(0, 19).forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.lineWidth = Math.max(1, thick * 1.7 * px); c.stroke(); }
      if (s * vx > -0.2) stroke([at(s * outer, gt - 5, z(outer)), at(s * (W + 3), gt - 6, W * 0.45), ...(s * vx > 0.2 ? [at(s * (W + 4), gt - 9, -4)] : [])], thick * 0.95, color);
    }
    stroke([at(-inner, gt - 6, z(inner)), at(0, gt - 4, z(0) + 1), at(inner, gt - 6, z(inner))], thick * 1.15, color);
  }
}
