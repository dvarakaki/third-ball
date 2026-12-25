import { type Ball, type V3, clamp, lerp } from './ball';
import { BALL, TABLE } from './constants';
import { type Flight, type Target, flyTo } from './solver';

/** Movimento da raquete no contato, no referencial do golpe (m/s). */
export interface Swing3 {
  /** Para a frente, atravessando a bola. */
  drive: number;
  /** Raspando a bola: + para cima (topspin), - para baixo (backspin). */
  brush: number;
  /** Raspando de lado, + para +x do mundo. */
  side: number;
  /** 0..1: mão solta absorve a bola (toque curto). */
  soft: number;
}

const GRIP = 0.56; // borracha: 0,4 (só aderência) + devolução elástica tangencial

/**
 * Impacto bola-raquete. A velocidade de saída vem da bola que chega E da raquete:
 * bloquear uma bola forte devolve forte; topspin recebido volta como efeito contrário.
 */
export function impact(b: Ball, dir: -1 | 1, s: Swing3): { speed: number; spin: V3 } {
  const incoming = Math.max(0, -b.v.z * dir); // vindo contra a raquete
  const e = lerp(0.78, 0.42, s.soft);
  const speed = e * incoming + (1 + e) * s.drive;
  // Velocidade relativa no ponto de contato, no plano da borracha
  const r = BALL.r;
  const uy = s.brush - b.v.y * 0.35 - dir * b.w.x * r;
  const ux = s.side - b.v.x * 0.35 + dir * b.w.y * r;
  const k = (1.5 * GRIP) / r;
  // topspin de saída = w.x com o sinal de dir
  return {
    speed,
    spin: { x: b.w.x + dir * k * uy, y: b.w.y - dir * k * ux, z: b.w.z * 0.4 },
  };
}

/**
 * Trajetória com a velocidade e o efeito do impacto. O jogador controla força, efeito e
 * direção; a assistência só acha o ângulo vertical. Se a bola não cabe na mesa com essa
 * força, ela perde no máximo `assist` da velocidade. Além disso, erra de verdade.
 */
export function flight(from: V3, spin: V3, target: Target, speed: number, margin: number, assist: number): Flight {
  const dist = Math.hypot(target.x - from.x, target.z - from.z);
  const T0 = clamp(dist / Math.max(3.2, speed * 0.93), 0.12, 0.85);
  const ok = (f: Flight) => f.ownClear && f.netClear >= margin;
  let f = flyTo(from, spin, target, T0);
  if (ok(f)) return f;
  let lo = T0, hi = Math.min(1, T0 * (1 + assist));
  const slow = flyTo(from, spin, target, hi);
  if (!ok(slow)) return slow;
  f = slow;
  for (let i = 0; i < 6; i++) {
    const m = (lo + hi) / 2, g = flyTo(from, spin, target, m);
    if (ok(g)) { hi = m; f = g; } else lo = m;
  }
  return f;
}

/** Folga sobre a rede: bola lenta sobe um pouco mais, bola rápida passa raspando. */
export const netMargin = (speed: number): number => lerp(0.09, 0.025, clamp((speed - 5) / 9, 0, 1));
/** Contato alto permite acelerar sem errar. */
export const isHigh = (y: number): boolean => y > TABLE.top + 0.42;
