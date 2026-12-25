export type HairStyle = 'short' | 'fluffy' | 'messy' | 'curly' | 'mop' | 'crew' | 'quiff' | 'spiky' | 'bowl' | 'slick';
export type Pattern = 'plain' | 'yoke' | 'sash' | 'sides' | 'hoops' | 'chevron';

/** Aparência chapada: poucas cores, silhueta que se reconhece de longe. */
export interface Look {
  shirt: string; sleeve: string; trim: string; shorts: string; skin: string; hair: string; shoe: string;
  hairStyle: HairStyle; name: string; country: string;
  /** Desenho da camisa; `accent` é a cor dele (uma ou mais faixas). */
  pattern?: Pattern; accent?: string[];
  /** Sobrancelha, quando não é da cor do cabelo. */
  brow?: string;
  band?: string; glasses?: string; beard?: boolean;
  /** Porte: 1 é o padrão. */
  build?: number;
  /** Raquete hexagonal em vez de redonda. */
  hex?: boolean;
}
