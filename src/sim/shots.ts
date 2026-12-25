import { clamp, lerp } from './ball';
import type { Swing3 } from './impact';
import type { StrokeType } from './strokes';

export type Shot = 'drive' | 'loop' | 'smash' | 'flick' | 'chiquita' | 'lob' | 'push' | 'chop' | 'drop' | 'block';
/** Que bola está chegando: alta pede smash, curta pede flick, funda pede defesa. */
export type BallKind = 'normal' | 'high' | 'short' | 'deep';

/** Família de cada golpe: decide o erro com o efeito recebido, o som e a cor. */
export const FAMILY: Record<Shot, StrokeType> = {
  drive: 'topspin', loop: 'topspin', flick: 'topspin', chiquita: 'topspin', lob: 'topspin',
  smash: 'flat', block: 'flat', push: 'backspin', chop: 'backspin', drop: 'backspin',
};

export interface Gesture {
  /** Velocidade (m/s); 0 = parado. */
  speed: number;
  /** -1 (para baixo) .. 1 (para cima). */
  up: number;
}

/** O gesto diz a intenção; a bola que chega decide qual golpe isso vira. */
export function pickShot(g: Gesture, kind: BallKind, hand: 'fh' | 'bh', incomingTop: number, pressure: number): Shot {
  if (g.speed === 0) return 'block';
  if (kind === 'high') return g.up < 0 && g.speed < 2.4 ? 'drop' : 'smash';
  const pressed = kind === 'deep' || pressure > 0.55;
  if (g.up > -0.35) {
    if (pressed && g.speed < 2.4) return 'lob';
    if (kind === 'short') return hand === 'bh' ? 'chiquita' : 'flick';
    return incomingTop < -60 ? 'loop' : 'drive';
  }
  if (pressed) return 'chop';
  return kind === 'short' && g.speed < 2.6 ? 'drop' : 'push';
}

/** Movimento da raquete no contato. `v` = velocidade do gesto (1,5 a 7 m/s), `side` já em x do mundo. */
export function shotMotion(shot: Shot, v: number, up: number, side: number, hand: 1 | -1): Swing3 {
  switch (shot) {
    case 'drive': return { drive: 0.7 + 0.88 * v, brush: 2.4 * Math.max(0.35, up) * v, side: side * v * 1.8, soft: 0 };
    case 'loop': return { drive: 0.6 + 0.74 * v, brush: 3.1 * Math.max(0.5, up) * v, side: side * v * 1.8, soft: 0 };
    case 'flick': return { drive: 0.9 + 0.76 * v, brush: 1.7 * v, side: side * v * 1.2, soft: 0 };
    case 'chiquita': return { drive: 0.7 + 0.72 * v, brush: 2.1 * v, side: hand * (1 + 1.3 * v), soft: 0 };
    case 'smash': return { drive: 2.2 + 1.4 * v, brush: 0.4, side: 0, soft: 0 };
    case 'lob': return { drive: 0.5, brush: 7 + v, side: side * 2, soft: 0.2 };
    case 'push': return { drive: 0.35 + 0.42 * v, brush: -(2.2 + 2.2 * v), side: side * v * 1.6, soft: 0.55 };
    case 'chop': return { drive: 0.6 + 0.45 * v, brush: -(5 + 2.4 * v), side: side * v * 1.4, soft: 0.5 };
    case 'drop': return { drive: 0, brush: -3, side: 0, soft: 1 };
    case 'block': return { drive: 0.75, brush: 0.8, side: 0, soft: 0.2 };
  }
}

/** Profundidade do alvo (m depois da rede) e abertura lateral máxima. */
export function shotAim(shot: Shot, power: number): { depth: number; wide: number } {
  switch (shot) {
    case 'drop': return { depth: 0.42, wide: 0.45 };
    case 'push': return { depth: lerp(0.75, 1.12, power), wide: 0.6 };
    case 'chop': return { depth: 1.1, wide: 0.55 };
    case 'lob': return { depth: 1.12, wide: 0.45 };
    case 'smash': return { depth: lerp(1.0, 1.2, power), wide: 0.66 };
    case 'flick': case 'chiquita': return { depth: lerp(0.95, 1.15, power), wide: 0.64 };
    default: return { depth: lerp(0.98, 1.2, power), wide: 0.62 };
  }
}

/** Tempo de voo do balão. */
export const lobTime = (power: number): number => lerp(1.0, 1.14, clamp(power * 2, 0, 1));
