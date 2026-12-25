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
