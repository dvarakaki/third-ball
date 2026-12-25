import { type V3, clamp, lerp } from './ball';
import type { Swing3 } from './impact';
import type { Side } from './rules';

export type StrokeType = 'topspin' | 'backspin' | 'flat';

/** Quanto cada golpe sofre com topspin / backspin recebido. */
const VULN: Record<StrokeType, { top: number; back: number }> = {
  topspin: { top: 0.07, back: 0.75 },
  backspin: { top: 0.5, back: 0.12 },
  flat: { top: 0.25, back: 0.8 },
};

/** Movimento da raquete da IA para cada golpe e potência. */
export function strokeMotion(type: StrokeType, power: number, sideSpin: number): Swing3 {
  const side = sideSpin * 7;
  if (type === 'topspin') return { drive: lerp(0.9, 5.6, power), brush: lerp(3.5, 14, power), side, soft: 0 };
  if (type === 'backspin') return { drive: lerp(0.5, 1.7, power), brush: -lerp(4, 9, power), side, soft: 0.55 };
  return { drive: lerp(0.8, 8.5, power), brush: 0.5, side: 0, soft: 0 };
}

export const CHARGE_TIME = 0.45;
/** O ideal é soltar o golpe este tempo antes do contato (aceleração da raquete). */
export const SWING_LEAD = 0.09;
export const EARLY_WINDOW = 0.24;
export const LATE_WINDOW = 0.13;

/** +1 para o jogador em z>0, -1 para o adversário. */
export const sgn = (s: Side): 1 | -1 => (s === 0 ? 1 : -1);

/** Vetor de spin do golpe. O eixo y não muda de sinal entre os lados: girar a mesa 180° o preserva. */
export function spinVector(s: Side, amount: number, sideSpin: number): V3 {
  const d = -sgn(s);
  return { x: d * amount, y: -sideSpin, z: 0 };
}

/** Topspin (+) ou backspin (-) relativo à direção de viagem. */
export const topAmount = (w: V3, v: V3): number => w.x * Math.sign(v.z || 1);

/**
 * Erro angular vertical (rad) causado pelo spin recebido. Topspin joga a bola
 * para cima na borracha; backspin puxa para a rede. Carga e qualidade compensam.
 */
export function spinError(type: StrokeType, incomingTop: number, charge: number, quality: number): number {
  const s = VULN[type];
  const n = clamp(incomingTop / 550, -1.2, 1.2);
  const vuln = n > 0 ? s.top : s.back * (type === 'topspin' ? 1 - 0.85 * charge : 1);
  return n * vuln * lerp(0.17, 0.05, quality);
}
