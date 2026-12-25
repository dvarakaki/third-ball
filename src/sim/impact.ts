import { type Ball, type V3, lerp } from './ball';
import { BALL } from './constants';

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
