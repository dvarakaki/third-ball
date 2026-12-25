import { type Head, HEADS } from './render/heads';
import { type Style, style } from './sim/style';

export type HairStyle = 'short' | 'fluffy' | 'messy' | 'curly' | 'mop' | 'crew' | 'quiff' | 'spiky' | 'bowl' | 'slick';
export type Pattern = 'plain' | 'yoke' | 'sash' | 'sides' | 'hoops' | 'chevron';

/** Aparência chapada: poucas cores, silhueta que se reconhece de longe. */
export interface Look {
  shirt: string; sleeve: string; trim: string; shorts: string; skin: string; hair: string; shoe: string;
  hairStyle: HairStyle; name: string; country: string;
  /** Rosto e cabelo. */
  head: Head;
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

const IDS = ['hugo', 'wang', 'truls', 'alexis', 'felix', 'fan', 'malong', 'harimoto', 'lin', 'ovtcharov'] as const;
export type AthleteId = (typeof IDS)[number];

export const ATHLETES: Record<AthleteId, Athlete> = {
  hugo: {
    id: 'hugo', name: 'Hugo Calderano', country: 'BRA', lefty: false,
    plays: 'Potência e contra-ataque', about: 'Recua um passo, aguenta a pancada e abre o ângulo dos dois lados.',
    style: style({ fh: 1.07, bh: 1.05, feet: 1.06, near: -0.6, attack: 0.08, angle: 0.06, lob: 0.15, chop: 0.05 }),
    look: { shirt: '#ffd93b', sleeve: '#0c5c45', trim: '#0c5c45', shorts: '#1b2450', skin: '#e0a57d', hair: '#33211a', shoe: '#ff6b4a', hairStyle: 'short', head: HEADS.hugo, name: 'CALDERANO', country: 'BRA' },
  },
  wang: {
    id: 'wang', name: 'Wang Chuqin', country: 'CHN', lefty: true,
    plays: 'Ataque com o backhand', about: 'Flick de backhand na bola curta e pressão o tempo todo.',
    style: style({ bh: 1.08, fh: 1.05, near: 0.3, attack: 0.12, flick: 0.3, banana: 0.8, pivot: -0.1, chop: 0.1 }),
    look: { shirt: '#ef3b36', sleeve: '#c4231f', trim: '#ffd15c', shorts: '#23202b', skin: '#f2c49f', hair: '#1b1618', shoe: '#ffd15c', hairStyle: 'fluffy', head: HEADS.wang, band: '#ffffff', name: 'WANG CHUQIN', country: 'CHN' },
  },
  truls: {
    id: 'truls', name: 'Truls Möregårdh', country: 'SWE', lefty: false,
    plays: 'Criativo', about: 'Mistura efeito, curva, deixada e balão: nunca vem a mesma bola.',
    style: style({ spin: 1.08, curve: 1.6, near: -0.35, attack: -0.05, push: 0.1, touch: 0.12, side: 0.35, lob: 0.55, serve: { back: 0.45, top: 0.35, short: 0.6, side: 0.95 } }),
    look: { shirt: '#1667c9', sleeve: '#ffcf33', trim: '#ffcf33', shorts: '#122a5c', skin: '#f3c6a8', hair: '#f2ead6', brow: '#b08d5c', shoe: '#ffffff', hairStyle: 'messy', head: HEADS.truls, pattern: 'yoke', accent: ['#0f4f9f'], hex: true, name: 'MÖREGÅRDH', country: 'SWE' },
  },
  alexis: {
    id: 'alexis', name: 'Alexis Lebrun', country: 'FRA', lefty: false,
    plays: 'Forehand pesado', about: 'Topspin carregado, muito pivô e muita perna.',
    style: style({ fh: 1.1, bh: 0.97, spin: 1.06, feet: 1.06, control: 0.97, near: -0.2, attack: 0.1, pivot: 0.25, chop: 0.1 }),
    look: { shirt: '#f6f4ee', sleeve: '#2a4fc4', trim: '#22398f', shorts: '#22398f', skin: '#efbd99', hair: '#8b5b36', shoe: '#ef4444', hairStyle: 'curly', head: HEADS.alexis, pattern: 'sides', accent: ['#ef4444'], name: 'A. LEBRUN', country: 'FRA' },
  },
  felix: {
    id: 'felix', name: 'Félix Lebrun', country: 'FRA', lefty: false, penhold: true,
    plays: 'Saque e primeira bola', about: 'Saque com muito efeito e backhand veloz perto da mesa.',
    style: style({ bh: 1.06, spin: 1.05, curve: 1.3, feet: 1.03, near: 0.45, attack: 0.06, flick: 0.2, banana: 0.4, side: 0.1, serve: { back: 0.6, top: 0.3, short: 0.8, side: 0.95 } }),
    look: { shirt: '#2b3a9e', sleeve: '#ef4444', trim: '#ffffff', shorts: '#f2f0ea', skin: '#f3c8a9', hair: '#54361f', shoe: '#ef4444', hairStyle: 'mop', head: HEADS.felix, build: 0.93, pattern: 'chevron', accent: ['#ef4444'], glasses: '#15131a', name: 'F. LEBRUN', country: 'FRA' },
  },
  fan: {
    id: 'fan', name: 'Fan Zhendong', country: 'CHN', lefty: false,
    plays: 'Força dos dois lados', about: 'Golpes pesados e contra-ataque: quase não defende.',
    style: style({ fh: 1.07, bh: 1.09, spin: 1.03, control: 0.98, feet: 0.98, near: 0.1, attack: 0.1, flick: 0.25, banana: 0.6, lob: 0.1, chop: 0.05 }),
    look: { shirt: '#26222e', sleeve: '#e0342f', trim: '#ffd15c', shorts: '#17151d', skin: '#efbf98', hair: '#17130f', shoe: '#e0342f', hairStyle: 'crew', head: HEADS.fan, build: 1.12, pattern: 'yoke', accent: ['#e0342f'], name: 'FAN ZHENDONG', country: 'CHN' },
  },
  malong: {
    id: 'malong', name: 'Ma Long', country: 'CHN', lefty: false,
    plays: 'Controle total', about: 'Erra pouco, comanda o jogo curto e escolhe a hora de atacar de forehand.',
    style: style({ fh: 1.04, control: 1.12, attack: -0.02, pivot: 0.15, push: 0.08, touch: 0.08, angle: 0.03, serve: { back: 0.65, top: 0.25, short: 0.85, side: 0.6 } }),
    look: { shirt: '#d92b2b', sleeve: '#ffffff', trim: '#ffffff', shorts: '#8f1620', skin: '#eebd95', hair: '#14110f', shoe: '#ffffff', hairStyle: 'quiff', head: HEADS.malong, pattern: 'chevron', accent: ['#f2b632'], name: 'MA LONG', country: 'CHN' },
  },
  harimoto: {
    id: 'harimoto', name: 'Tomokazu Harimoto', country: 'JPN', lefty: false,
    plays: 'Colado na mesa', about: 'Bate a bola subindo e não dá tempo de respirar.',
    style: style({ bh: 1.07, control: 1.02, near: 1, attack: 0.08, flick: 0.25, banana: 0.6, pivot: -0.25, lob: 0.1, chop: 0.1 }),
    look: { shirt: '#f04e7a', sleeve: '#1d1f45', trim: '#ffffff', shorts: '#1d1f45', skin: '#f0c29c', hair: '#1a1514', shoe: '#ffffff', hairStyle: 'spiky', head: HEADS.harimoto, pattern: 'sash', accent: ['#1d1f45'], name: 'HARIMOTO', country: 'JPN' },
  },
  lin: {
    id: 'lin', name: 'Lin Yun-Ju', country: 'TPE', lefty: true,
    plays: 'Mãos rápidas', about: 'Pernas leves, abre o ponto cedo e muda a direção.',
    style: style({ feet: 1.08, control: 1.04, curve: 1.2, near: 0.6, attack: 0.04, flick: 0.35, banana: 0.7, angle: 0.06, side: 0.1 }),
    look: { shirt: '#63bdf0', sleeve: '#ffffff', trim: '#17386b', shorts: '#17386b', skin: '#f4caa6', hair: '#181416', shoe: '#ffffff', hairStyle: 'bowl', head: HEADS.lin, build: 0.93, pattern: 'sides', accent: ['#ffffff'], name: 'LIN YUN-JU', country: 'TPE' },
  },
  ovtcharov: {
    id: 'ovtcharov', name: 'Dimitrij Ovtcharov', country: 'GER', lefty: false,
    plays: 'Backhand de longe', about: 'Saque venenoso e backhand de meia distância.',
    style: style({ bh: 1.09, spin: 1.03, control: 0.96, curve: 1.3, feet: 0.97, near: -0.45, attack: 0.05, pivot: -0.15, chop: 0.15, serve: { back: 0.55, top: 0.4, short: 0.55, side: 1 } }),
    look: { shirt: '#f3f1ea', sleeve: '#1b1a20', trim: '#1b1a20', shorts: '#1b1a20', skin: '#e9b690', hair: '#3b271a', shoe: '#ffc531', hairStyle: 'slick', head: HEADS.ovtcharov, build: 1.05, pattern: 'hoops', accent: ['#1b1a20', '#e23b34', '#ffc531'], beard: true, name: 'OVTCHAROV', country: 'GER' },
  },
};
