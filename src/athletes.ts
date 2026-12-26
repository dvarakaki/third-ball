import { type Head, HEADS } from './render/heads';
import { type Skills, type Style, style } from './sim/style';

export type Pattern = 'plain' | 'yoke' | 'sash' | 'sides' | 'hoops' | 'chevron';

/** Aparência chapada: poucas cores, silhueta que se reconhece de longe. */
export interface Look {
  shirt: string; sleeve: string; trim: string; shorts: string; skin: string; shoe: string;
  /** Rosto e cabelo. */
  head: Head; name: string; country: string;
  /** Desenho da camisa; `accent` é a cor dele (uma ou mais faixas). */
  pattern?: Pattern; accent?: string[];
  /** Porte: 1 é o padrão. */
  build?: number;
  /** Raquete hexagonal em vez de redonda. */
  hex?: boolean;
}
export interface Athlete { id: AthleteId; name: string; country: string; lefty: boolean; penhold?: boolean; look: Look; /** Estilo de jogo: nome e frase do menu. */ plays: string; about: string;
  /** Nível geral hoje, de 0 a 99. Só aparece no menu: quem joga são as notas. */ overall: number; skills: Skills; style: Style }

const game = (skills: Skills, prefs: Parameters<typeof style>[1]) => ({ skills, style: style(skills, prefs) });

const IDS = ['hugo', 'wang', 'truls', 'alexis', 'felix', 'fan', 'malong', 'harimoto', 'lin', 'ovtcharov'] as const;
export type AthleteId = (typeof IDS)[number];

export const ATHLETES: Record<AthleteId, Athlete> = {
  hugo: {
    id: 'hugo', name: 'Hugo Calderano', country: 'BRA', lefty: false,
    plays: 'Potência e contra-ataque', about: 'Recua um passo, aguenta a pancada e abre o ângulo dos dois lados.',
    overall: 97, ...game({ fh: 96, bh: 96, spin: 94, control: 91, feet: 98 }, { near: -0.6, attack: 0.08, angle: 0.06, lob: 0.15, chop: 0.05 }),
    look: { shirt: '#ffd93b', sleeve: '#0c5c45', trim: '#0c5c45', shorts: '#1b2450', skin: '#e6b394', shoe: '#ff6b4a', head: HEADS.hugo, name: 'CALDERANO', country: 'BRA' },
  },
  wang: {
    id: 'wang', name: 'Wang Chuqin', country: 'CHN', lefty: true,
    plays: 'Ataque com o backhand', about: 'Flick de backhand na bola curta e pressão o tempo todo.',
    overall: 97, ...game({ fh: 95, bh: 97, spin: 95, control: 93, feet: 95 }, { near: 0.3, attack: 0.12, flick: 0.3, banana: 0.8, pivot: -0.1, chop: 0.1 }),
    look: { shirt: '#e8302b', sleeve: '#c4231f', trim: '#ffd15c', shorts: '#23202b', skin: '#f3d3bb', shoe: '#ffd15c', head: HEADS.wang, name: 'WANG CHUQIN', country: 'CHN' },
  },
  truls: {
    id: 'truls', name: 'Truls Möregårdh', country: 'SWE', lefty: false,
    plays: 'Criativo', about: 'Mistura efeito, curva, deixada e balão: nunca vem a mesma bola.',
    overall: 95, ...game({ fh: 94, bh: 91, spin: 98, control: 92, feet: 90 }, { curve: 1.6, near: -0.35, attack: -0.05, push: 0.1, touch: 0.12, side: 0.35, lob: 0.55, serve: { back: 0.45, top: 0.35, short: 0.6, side: 0.95 } }),
    look: { shirt: '#1667c9', sleeve: '#ffcf33', trim: '#ffcf33', shorts: '#122a5c', skin: '#efc0a2', shoe: '#ffffff', head: HEADS.truls, build: 1.03, pattern: 'yoke', accent: ['#0f4f9f'], hex: true, name: 'MÖREGÅRDH', country: 'SWE' },
  },
  alexis: {
    id: 'alexis', name: 'Alexis Lebrun', country: 'FRA', lefty: false,
    plays: 'Forehand pesado', about: 'Topspin carregado, muito pivô e muita perna.',
    overall: 91, ...game({ fh: 96, bh: 87, spin: 92, control: 83, feet: 93 }, { near: -0.2, attack: 0.1, pivot: 0.25, chop: 0.1 }),
    look: { shirt: '#f6f4ee', sleeve: '#2a4fc4', trim: '#22398f', shorts: '#22398f', skin: '#ecbda3', shoe: '#ef4444', head: HEADS.alexis, build: 1.07, pattern: 'sides', accent: ['#ef4444'], name: 'A. LEBRUN', country: 'FRA' },
  },
  felix: {
    id: 'felix', name: 'Félix Lebrun', country: 'FRA', lefty: false, penhold: true,
    plays: 'Saque e primeira bola', about: 'Saque com muito efeito e backhand veloz perto da mesa.',
    overall: 96, ...game({ fh: 91, bh: 97, spin: 97, control: 92, feet: 94 }, { curve: 1.3, near: 0.45, attack: 0.06, flick: 0.2, banana: 0.4, side: 0.1, serve: { back: 0.6, top: 0.3, short: 0.8, side: 0.95 } }),
    look: { shirt: '#1f4fc4', sleeve: '#ef4444', trim: '#ffffff', shorts: '#f2f0ea', skin: '#f3cbb8', shoe: '#ef4444', head: HEADS.felix, build: 0.94, pattern: 'chevron', accent: ['#ef4444'], name: 'F. LEBRUN', country: 'FRA' },
  },
  fan: {
    id: 'fan', name: 'Fan Zhendong', country: 'CHN', lefty: false,
    plays: 'Força dos dois lados', about: 'Golpes pesados e contra-ataque: quase não defende.',
    overall: 98, ...game({ fh: 97, bh: 99, spin: 95, control: 94, feet: 93 }, { near: 0.1, attack: 0.1, flick: 0.25, banana: 0.6, lob: 0.1, chop: 0.05 }),
    look: { shirt: '#1d1b26', sleeve: '#4a3fc0', trim: '#ffffff', shorts: '#17151d', skin: '#f0c9b0', shoe: '#e0342f', head: HEADS.fan, build: 1.13, pattern: 'sash', accent: ['#e0569e'], name: 'FAN ZHENDONG', country: 'CHN' },
  },
  malong: {
    id: 'malong', name: 'Ma Long', country: 'CHN', lefty: false,
    plays: 'Controle total', about: 'Erra pouco, comanda o jogo curto e decide com o forehand.',
    overall: 99, ...game({ fh: 99, bh: 93, spin: 96, control: 99, feet: 93 }, { attack: -0.02, pivot: 0.15, push: 0.08, touch: 0.08, angle: 0.03, serve: { back: 0.65, top: 0.25, short: 0.85, side: 0.6 } }),
    look: { shirt: '#d92b2b', sleeve: '#ffffff', trim: '#ffffff', shorts: '#8f1620', skin: '#eec5a6', shoe: '#ffffff', head: HEADS.malong, pattern: 'chevron', accent: ['#f2b632'], name: 'MA LONG', country: 'CHN' },
  },
  harimoto: {
    id: 'harimoto', name: 'Tomokazu Harimoto', country: 'JPN', lefty: false,
    plays: 'Colado na mesa', about: 'Bate a bola subindo e não dá tempo de respirar.',
    overall: 96, ...game({ fh: 91, bh: 98, spin: 92, control: 96, feet: 92 }, { near: 1, attack: 0.08, flick: 0.25, banana: 0.6, pivot: -0.25, lob: 0.1, chop: 0.1 }),
    look: { shirt: '#2a5bd0', sleeve: '#ffffff', trim: '#ffffff', shorts: '#16224f', skin: '#f3c5b0', shoe: '#ffffff', head: HEADS.harimoto, pattern: 'sash', accent: ['#7fb2f0'], name: 'HARIMOTO', country: 'JPN' },
  },
  lin: {
    id: 'lin', name: 'Lin Yun-Ju', country: 'TPE', lefty: true,
    plays: 'Mãos rápidas', about: 'Abre o ponto cedo com o flick de backhand e muda a direção.',
    overall: 94, ...game({ fh: 89, bh: 95, spin: 91, control: 95, feet: 93 }, { curve: 1.2, near: 0.6, attack: 0.04, flick: 0.35, banana: 0.7, angle: 0.06, side: 0.1 }),
    look: { shirt: '#5e2c91', sleeve: '#e2307f', trim: '#ffffff', shorts: '#1b1e2b', skin: '#efc39d', shoe: '#ffffff', head: HEADS.lin, build: 0.94, pattern: 'sides', accent: ['#e2307f'], name: 'LIN YUN-JU', country: 'TPE' },
  },
  ovtcharov: {
    id: 'ovtcharov', name: 'Dimitrij Ovtcharov', country: 'GER', lefty: false,
    plays: 'Backhand de longe', about: 'Saque venenoso e backhand de meia distância.',
    overall: 88, ...game({ fh: 86, bh: 95, spin: 91, control: 85, feet: 79 }, { curve: 1.3, near: -0.45, attack: 0.05, pivot: -0.15, chop: 0.15, serve: { back: 0.55, top: 0.4, short: 0.55, side: 1 } }),
    look: { shirt: '#8c2024', sleeve: '#1b191d', trim: '#e8b850', shorts: '#141317', skin: '#e6b299', shoe: '#ffc531', head: HEADS.ovtcharov, build: 1.07, pattern: 'sides', accent: ['#1b191d'], name: 'OVTCHAROV', country: 'GER' },
  },
};
