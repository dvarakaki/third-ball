import { AIR, BALL, G } from './constants';

export interface V3 { x: number; y: number; z: number }
export interface Ball { p: V3; v: V3; w: V3 }

export const v3 = (x = 0, y = 0, z = 0): V3 => ({ x, y, z });
export const makeBall = (): Ball => ({ p: v3(), v: v3(), w: v3() });
export const cloneBall = (b: Ball): Ball => ({ p: { ...b.p }, v: { ...b.v }, w: { ...b.w } });
// sqrt direto: Math.hypot é várias vezes mais lento e isto roda milhões de vezes no solver
export const len = (a: V3): number => Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
export const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const AREA = Math.PI * BALL.r * BALL.r;
const KA = (0.5 * AIR * AREA) / BALL.m;

const acc = v3();
/** Gravidade + arrasto quadrático + Magnus (sustentação satura com o parâmetro de spin S = r·ω/v). */
function accel(v: V3, w: V3): V3 {
  const speed = len(v);
  const omega = len(w);
  const drag = KA * BALL.cd * speed;
  acc.x = -drag * v.x;
  acc.y = -G - drag * v.y;
  acc.z = -drag * v.z;
  if (omega > 1 && speed > 0.05) {
    const cx = w.y * v.z - w.z * v.y;
    const cy = w.z * v.x - w.x * v.z;
    const cz = w.x * v.y - w.y * v.x;
    const S = (BALL.r * omega) / speed;
    const cl = 1 / (2.02 + 0.981 / S);
    const k = (KA * cl * speed) / omega;
    acc.x += k * cx;
    acc.y += k * cy;
    acc.z += k * cz;
  }
  return acc;
}

const mid = v3();
/** Voo livre, integração de ponto médio. O solver usa exatamente esta função. */
export function fly(b: Ball, dt: number): void {
  const { p, v, w } = b;
  let a = accel(v, w);
  mid.x = v.x + a.x * dt * 0.5;
  mid.y = v.y + a.y * dt * 0.5;
  mid.z = v.z + a.z * dt * 0.5;
  a = accel(mid, w);
  p.x += mid.x * dt;
  p.y += mid.y * dt;
  p.z += mid.z * dt;
  v.x += a.x * dt;
  v.y += a.y * dt;
  v.z += a.z * dt;
  const d = 1 - BALL.spinDecay * dt;
  w.x *= d;
  w.y *= d;
  w.z *= d;
}

/**
 * Quique em superfície horizontal com atrito de Coulomb. A bola é uma casca
 * esférica (I = 2/3 m r²): desliza ou agarra, trocando velocidade por spin.
 */
export function bounce(b: Ball, e: number, mu: number): void {
  const { v, w } = b;
  const r = BALL.r;
  const vn = -v.y;
  const tx = v.x + w.z * r;
  const tz = v.z - w.x * r;
  const slip = Math.hypot(tx, tz);
  const a = slip < 1e-6 ? 0 : Math.min((mu * (1 + e) * vn) / slip, 0.4);
  v.x -= a * tx;
  v.z -= a * tz;
  v.y = e * vn;
  const k = (1.5 * a) / r;
  w.x += k * tz;
  w.z -= k * tx;
}
