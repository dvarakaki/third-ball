import type { StrokeType } from './strokes';

export type Shot = 'drive' | 'loop' | 'smash' | 'flick' | 'chiquita' | 'lob' | 'push' | 'chop' | 'drop' | 'block';
/** Família de cada golpe: decide o erro com o efeito recebido, o som e a cor. */
export const FAMILY: Record<Shot, StrokeType> = {
  drive: 'topspin', loop: 'topspin', flick: 'topspin', chiquita: 'topspin', lob: 'topspin',
  smash: 'flat', block: 'flat', push: 'backspin', chop: 'backspin', drop: 'backspin',
};
