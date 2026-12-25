import { AIR, BALL, CONTACT_Y, COURT, G, NET, TABLE } from './constants';

export interface V3 { x: number; y: number; z: number }
export interface Ball { p: V3; v: V3; w: V3 }

export type BallEvent =
  | { type: 'table'; side: 0 | 1; x: number; z: number; speed: number }
  | { type: 'net'; cord: boolean; speed: number }
  | { type: 'floor'; x: number; z: number; speed: number };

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

/** Avança a bola um passo, com colisões contínuas (varridas) contra mesa, rede, piso e barreiras. */
export function stepBall(b: Ball, dt: number, out?: BallEvent[]): void {
  const { p, v, w } = b;
  const px = p.x, py = p.y, pz = p.z;
  fly(b, dt);

  // Rede
  if ((pz > 0 && p.z <= 0) || (pz < 0 && p.z >= 0)) {
    const f = pz / (pz - p.z);
    const y = py + (p.y - py) * f;
    const x = px + (p.x - px) * f;
    const depth = NET.top + BALL.r - y;
    if (depth > 0 && y > TABLE.top - BALL.r && Math.abs(x) < NET.halfW) {
      const speed = len(v);
      const cord = depth < BALL.r * 0.9;
      if (cord) {
        v.z *= 0.72;
        v.y = Math.abs(v.y) * 0.25 + 0.7;
        w.x *= 0.6; w.y *= 0.6; w.z *= 0.6;
        p.y = Math.max(p.y, NET.top + BALL.r);
      } else {
        p.x = x;
        p.y = y;
        p.z = Math.sign(pz) * (BALL.r + 0.002);
        v.x *= 0.3;
        v.y *= 0.3;
        v.z *= -0.1;
        w.x *= 0.2; w.y *= 0.2; w.z *= 0.2;
      }
      out?.push({ type: 'net', cord, speed });
    }
  }

  // Tampo
  if (v.y < 0 && py >= CONTACT_Y && p.y < CONTACT_Y) {
    const f = (py - CONTACT_Y) / (py - p.y);
    const x = px + (p.x - px) * f;
    const z = pz + (p.z - pz) * f;
    if (Math.abs(x) <= TABLE.halfW + 0.004 && Math.abs(z) <= TABLE.halfL + 0.004) {
      const speed = -v.y;
      bounce(b, BALL.eTable, BALL.muTable);
      const rem = (1 - f) * dt;
      p.x = x + v.x * rem;
      p.y = CONTACT_Y + v.y * rem;
      p.z = z + v.z * rem;
      out?.push({ type: 'table', side: z >= 0 ? 0 : 1, x, z, speed });
    }
  } else if (p.y < CONTACT_Y && p.y > TABLE.top - TABLE.thick - BALL.r) {
    // Lateral do tampo
    const hw = TABLE.halfW + BALL.r, hl = TABLE.halfL + BALL.r;
    if (Math.abs(p.x) < hw && Math.abs(p.z) < hl) {
      if (Math.abs(pz) >= hl) { v.z *= -0.6; p.z = Math.sign(pz) * hl; }
      else if (Math.abs(px) >= hw) { v.x *= -0.6; p.x = Math.sign(px) * hw; }
    }
  }

  // Piso
  if (p.y < BALL.r && v.y < 0) {
    p.y = BALL.r;
    const speed = -v.y;
    if (speed > 0.25) {
      bounce(b, BALL.eFloor, BALL.muFloor);
      out?.push({ type: 'floor', x: p.x, z: p.z, speed });
    } else {
      v.y = 0;
      v.x *= 0.995;
      v.z *= 0.995;
    }
  }

  // Barreiras da quadra
  if (p.y < COURT.barrierH) {
    if (Math.abs(p.x) > COURT.halfW && Math.abs(px) <= COURT.halfW) { v.x *= -0.4; p.x = Math.sign(p.x) * COURT.halfW; }
    if (Math.abs(p.z) > COURT.halfL && Math.abs(pz) <= COURT.halfL) { v.z *= -0.4; p.z = Math.sign(p.z) * COURT.halfL; }
  }
}
