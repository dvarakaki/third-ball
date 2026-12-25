import { lerp } from './ball';
import type { Swing3 } from './impact';

export type StrokeType = 'topspin' | 'backspin' | 'flat';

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
