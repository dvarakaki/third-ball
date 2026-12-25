import { type Style, style } from './sim/style';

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
export interface Athlete { id: AthleteId; name: string; country: string; lefty: boolean; penhold?: boolean; look: Look; /** Estilo de jogo: nome, frase do menu e números. */ plays: string; about: string; style: Style }

const IDS = ['hugo', 'wang'] as const;
export type AthleteId = (typeof IDS)[number];

export const ATHLETES: Record<AthleteId, Athlete> = {
  hugo: {
    id: 'hugo', name: 'Hugo Calderano', country: 'BRA', lefty: false,
    plays: 'Potência e contra-ataque', about: 'Recua um passo, aguenta a pancada e abre o ângulo dos dois lados.',
    style: style({ fh: 1.07, bh: 1.05, feet: 1.06, near: -0.6, attack: 0.08, angle: 0.06, lob: 0.15, chop: 0.05 }),
    look: { shirt: '#ffd93b', sleeve: '#0c5c45', trim: '#0c5c45', shorts: '#1b2450', skin: '#e0a57d', hair: '#33211a', shoe: '#ff6b4a', hairStyle: 'short', name: 'CALDERANO', country: 'BRA' },
  },
  wang: {
    id: 'wang', name: 'Wang Chuqin', country: 'CHN', lefty: true,
    plays: 'Ataque com o backhand', about: 'Flick de backhand na bola curta e pressão o tempo todo.',
    style: style({ bh: 1.08, fh: 1.05, near: 0.3, attack: 0.12, flick: 0.3, banana: 0.8, pivot: -0.1, chop: 0.1 }),
    look: { shirt: '#ef3b36', sleeve: '#c4231f', trim: '#ffd15c', shorts: '#23202b', skin: '#f2c49f', hair: '#1b1618', shoe: '#ffd15c', hairStyle: 'fluffy', band: '#ffffff', name: 'WANG CHUQIN', country: 'CHN' },
  },
};
