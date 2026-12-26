import type { Shot } from '../sim/shots';

type A3 = [number, number, number];

/**
 * Técnica dos golpes, para um destro que olha para -z (+x é a sua direita, +z é atrás).
 * Cada golpe tem três momentos: armação, contato e terminação. Todos descrevem o corpo inteiro.
 */
export interface Key {
  /** Mão da raquete em relação ao centro dos ombros (m). No contato quem manda é a bola. */
  hand: A3;
  /** Para onde aponta a ponta da raquete. */
  tip: A3;
  /** Normal da borracha que bate: -z é a mesa, +y é raquete aberta, -y é fechada. */
  face: A3;
  /** Para onde aponta o cotovelo. */
  elbow: A3;
  /** Mão livre em relação ao centro dos ombros. */
  free: A3;
  /** Giro dos ombros e do quadril (rad): negativo abre para a direita. */
  yaw: number;
  hips: number;
  /** Quanto os joelhos dobram (m) e o tronco cai para a frente (rad). */
  crouch: number;
  lean: number;
  /** Inclinação lateral do tronco e peso: -1 perna esquerda, +1 perna direita. */
  side: number;
  weight: number;
}
/** Base: meia abertura e quanto cada pé recua (+) ou avança (-). */
export interface Feet { w: number; l: number; r: number }
export interface Stroke {
  back: Key; hit: Key; end: Key; feet: Feet;
  /** A terminação é medida a partir do contato (golpes de toque) e não do corpo. */
  touch?: boolean;
  /** Duração da terminação (s). */
  follow: number;
}

const BASE: Key = {
  hand: [0.13, -0.27, -0.36], tip: [-0.2, 0.4, -1], face: [-1, 0, -0.25], elbow: [0.6, -0.8, 0.3], free: [-0.2, -0.24, -0.32],
  yaw: 0, hips: 0, crouch: 0.13, lean: 0.62, side: 0, weight: 0,
};
const key = (k: Partial<Key>): Key => ({ ...BASE, ...k });

/** Posição de espera: baixo, raquete à frente do corpo, ponta para a mesa. */
export const READY = key({});
export const READY_FEET: Feet = { w: 0.37, l: -0.05, r: 0.08 };
export const WIN = key({ hand: [0.26, 0.2, -0.26], tip: [-0.1, 1, -0.1], free: [-0.27, 0.22, -0.22], elbow: [0.6, -0.7, 0], crouch: 0.02, lean: 0.02 });
export const LOSE = key({ hand: [0.24, -0.5, -0.05], tip: [0, -1, -0.2], free: [-0.24, -0.5, 0], elbow: [0.4, 0, 1], crouch: 0, lean: 0.2 });
/** Andando entre um game e outro: ereto, braços soltos, raquete para baixo. */
export const WALK = key({ hand: [0.25, -0.47, -0.06], tip: [0.05, -0.8, -0.6], free: [-0.25, -0.49, -0.04], elbow: [0.4, 0, 1], crouch: 0.05, lean: 0.07 });
/** Saque: de lado para a mesa, raquete perto da bola. */
export const SERVE_READY = key({ hand: [0.2, -0.16, -0.3], tip: [-0.4, 0.2, -0.8], face: [-0.5, 0.6, -0.6], yaw: -0.6, hips: -0.6, crouch: 0.12, lean: 0.6 });

const FH_FEET: Feet = { w: 0.42, l: -0.12, r: 0.2 };
const BH_FEET: Feet = { w: 0.4, l: 0.02, r: 0.03 };
/** Bola curta: o pé direito entra embaixo da mesa. */
const STEP: Feet = { w: 0.27, l: 0.12, r: -0.3 };

// mão livre: acompanha o giro na armação e abre na terminação, como contrapeso
const FREE_IN: A3 = [0.1, -0.14, -0.42], FREE_OUT: A3 = [-0.34, -0.2, 0.02];

const FH: Record<Shot, Stroke> = {
  // Topspin: quadril abre, peso na direita, braço quase esticado atrás; termina em "continência"
  drive: {
    feet: FH_FEET, follow: 0.24,
    back: key({ hand: [0.46, -0.36, 0.27], tip: [0.6, -0.45, 0.6], face: [-0.15, -0.45, -1], elbow: [0.3, -0.5, 1], free: FREE_IN, yaw: -0.98, hips: -0.62, crouch: 0.2, lean: 0.6, side: 0.1, weight: 0.9 }),
    hit: key({ tip: [0.85, 0.12, -0.4], face: [-0.12, -0.4, -1], elbow: [0.5, -0.8, 0.5], free: [-0.2, -0.16, -0.36], yaw: -0.05, hips: 0.2, crouch: 0.14, lean: 0.56, side: 0.02, weight: 0 }),
    end: key({ hand: [-0.08, 0.2, -0.36], tip: [-0.5, 0.8, -0.2], face: [-0.65, -0.7, -0.35], elbow: [0.7, -0.6, -0.4], free: FREE_OUT, yaw: 0.62, hips: 0.55, crouch: 0.11, lean: 0.48, side: -0.08, weight: -0.85 }),
  },
  // Contra backspin: raquete desce até o joelho e o corpo inteiro sobe
  loop: {
    feet: { w: 0.45, l: -0.12, r: 0.22 }, follow: 0.27,
    back: key({ hand: [0.36, -0.5, 0.26], tip: [0.45, -0.75, 0.45], face: [-0.1, -0.35, -1], elbow: [0.3, -0.4, 1], free: FREE_IN, yaw: -1.1, hips: -0.72, crouch: 0.31, lean: 0.66, side: 0.2, weight: 1 }),
    hit: key({ tip: [0.85, -0.05, -0.35], face: [-0.1, -0.28, -1], elbow: [0.5, -0.8, 0.5], free: [-0.2, -0.16, -0.36], yaw: -0.08, hips: 0.2, crouch: 0.17, lean: 0.5, side: 0.05, weight: 0 }),
    end: key({ hand: [-0.03, 0.34, -0.28], tip: [-0.3, 0.95, 0.05], face: [-0.75, -0.55, -0.35], elbow: [0.8, -0.4, -0.4], free: FREE_OUT, yaw: 0.6, hips: 0.55, crouch: 0.05, lean: 0.34, side: -0.1, weight: -0.9 }),
  },
  // Smash: raquete alta atrás, corpo desaba para a esquerda
  smash: {
    feet: { w: 0.42, l: -0.16, r: 0.26 }, follow: 0.26,
    back: key({ hand: [0.42, 0.14, 0.36], tip: [0.35, 0.75, 0.5], face: [-0.2, 0, -1], elbow: [0.5, -0.4, 0.8], free: [0.08, 0.12, -0.42], yaw: -1.25, hips: -0.8, crouch: 0.08, lean: 0.32, side: 0.14, weight: 1 }),
    hit: key({ tip: [0.6, 0.65, -0.35], face: [-0.1, -0.45, -1], elbow: [0.7, -0.6, 0.3], free: [-0.26, -0.04, -0.3], yaw: -0.02, hips: 0.3, crouch: 0.04, lean: 0.36, side: -0.02, weight: -0.1 }),
    end: key({ hand: [-0.3, -0.34, -0.24], tip: [-0.75, -0.5, 0.1], face: [-0.5, -0.65, 0.5], elbow: [0.4, -0.2, -0.9], free: [-0.36, -0.1, 0.14], yaw: 0.98, hips: 0.75, crouch: 0.14, lean: 0.62, side: -0.14, weight: -1 }),
  },
  // Flick: entra com o pé, braço sobre a mesa, só antebraço e punho
  flick: {
    feet: STEP, follow: 0.18, touch: true,
    back: key({ hand: [0.32, -0.2, -0.32], tip: [0.85, -0.2, 0.15], face: [-0.1, 0.15, -1], free: [-0.2, -0.14, -0.3], yaw: -0.38, hips: -0.2, crouch: 0.15, lean: 0.74, weight: 0.3 }),
    hit: key({ tip: [0.8, 0, -0.55], face: [-0.12, -0.12, -1], free: [-0.28, -0.14, -0.2], yaw: -0.08, hips: 0, crouch: 0.17, lean: 0.84, weight: 0.8 }),
    end: key({ hand: [-0.2, 0.2, -0.04], tip: [-0.15, 0.75, -0.65], face: [-0.75, -0.45, -0.5], elbow: [0.7, -0.7, 0], free: [-0.34, -0.14, -0.1], yaw: 0.2, hips: 0.12, crouch: 0.15, lean: 0.76, weight: 0.8 }),
  },
  // Não existe chiquita de forehand: cai no flick
  get chiquita(): Stroke { return this.flick; },
  // Balão: longe da mesa, de baixo do joelho até acima da cabeça
  lob: {
    feet: FH_FEET, follow: 0.3,
    back: key({ hand: [0.4, -0.5, 0.16], tip: [0.35, -0.8, 0.35], face: [0, 0.2, -1], elbow: [0.3, -0.3, 1], free: FREE_IN, yaw: -0.85, hips: -0.5, crouch: 0.26, lean: 0.5, side: 0.16, weight: 0.8 }),
    hit: key({ tip: [0.8, -0.35, -0.35], face: [0, 0.3, -1], free: [-0.26, -0.14, -0.3], yaw: -0.1, hips: 0.1, crouch: 0.15, lean: 0.36, weight: 0.1 }),
    end: key({ hand: [0.1, 0.42, -0.3], tip: [-0.1, 1, 0.05], face: [-0.7, 0.1, -0.7], elbow: [0.8, -0.3, -0.3], free: FREE_OUT, yaw: 0.35, hips: 0.35, crouch: 0.02, lean: 0.12, weight: -0.5 }),
  },
  // Cozinhada: arma alto e curto, raquete aberta, desce e avança por baixo da bola
  push: {
    feet: { w: 0.31, l: 0.08, r: -0.16 }, follow: 0.2, touch: true,
    back: key({ hand: [0.34, -0.02, -0.14], tip: [0.55, 0.8, -0.1], face: [-0.1, 0.55, -1], elbow: [0.5, -0.8, 0.4], free: [-0.18, -0.18, -0.32], yaw: -0.45, hips: -0.25, crouch: 0.12, lean: 0.58, weight: 0.1 }),
    hit: key({ tip: [0.8, 0.12, -0.6], face: [-0.05, 0.8, -0.85], free: [-0.26, -0.16, -0.24], yaw: -0.12, hips: -0.05, crouch: 0.18, lean: 0.74, weight: 0.5 }),
    end: key({ hand: [-0.09, -0.12, -0.2], tip: [0.35, -0.12, -1], face: [0, 1, -0.3], free: [-0.32, -0.16, -0.12], yaw: 0.02, hips: 0.02, crouch: 0.21, lean: 0.84, weight: 0.8 }),
  },
  // Cortada de defesa: da orelha até perto do joelho, dobrando as pernas
  chop: {
    feet: { w: 0.4, l: -0.14, r: 0.26 }, follow: 0.27, touch: true,
    back: key({ hand: [0.34, 0.16, 0.2], tip: [0.3, 0.9, 0.2], face: [-0.1, 0.35, -1], elbow: [0.6, -0.7, 0.5], free: [0, -0.06, -0.4], yaw: -1.05, hips: -0.7, crouch: 0.06, lean: 0.34, side: 0.08, weight: 0.8 }),
    hit: key({ tip: [0.85, -0.1, -0.4], face: [0, 0.6, -1], free: [-0.26, -0.1, -0.26], yaw: -0.4, hips: -0.2, crouch: 0.2, lean: 0.5, weight: 0.1 }),
    end: key({ hand: [-0.14, -0.32, -0.2], tip: [0.35, -0.45, -0.85], face: [0, 1, -0.4], free: [-0.38, -0.08, 0.02], yaw: 0.08, hips: 0.1, crouch: 0.3, lean: 0.64, weight: -0.6 }),
  },
  // Deixada: a mesma preparação da cozinhada, quase sem movimento
  drop: {
    feet: STEP, follow: 0.16, touch: true,
    back: key({ hand: [0.32, -0.08, -0.26], tip: [0.7, 0.5, -0.4], face: [-0.05, 0.7, -1], free: [-0.2, -0.16, -0.3], yaw: -0.3, hips: -0.15, crouch: 0.15, lean: 0.74, weight: 0.4 }),
    hit: key({ tip: [0.8, 0.05, -0.6], face: [0, 0.9, -0.8], free: [-0.28, -0.14, -0.2], yaw: -0.12, hips: 0, crouch: 0.18, lean: 0.84, weight: 0.8 }),
    end: key({ hand: [0, -0.03, -0.05], tip: [0.7, 0.02, -0.7], face: [0, 0.95, -0.6], free: [-0.3, -0.14, -0.18], yaw: -0.1, hips: 0, crouch: 0.18, lean: 0.84, weight: 0.8 }),
  },
  // Bloqueio: compacto, raquete fechada na frente, a bola faz o trabalho
  block: {
    feet: READY_FEET, follow: 0.16, touch: true,
    back: key({ hand: [0.36, -0.16, -0.24], tip: [0.75, 0.5, -0.35], face: [-0.1, -0.25, -1], yaw: -0.35, hips: -0.18, crouch: 0.17, lean: 0.58, weight: 0.3 }),
    hit: key({ tip: [0.8, 0.35, -0.4], face: [-0.08, -0.3, -1], yaw: -0.15, hips: -0.05, crouch: 0.17, lean: 0.6, weight: 0.1 }),
    end: key({ hand: [-0.03, 0, -0.07], tip: [0.75, 0.38, -0.5], face: [-0.12, -0.4, -1], yaw: -0.08, hips: 0, crouch: 0.17, lean: 0.62 }),
  },
};

const BH_IN: A3 = [-0.24, -0.2, -0.3], BH_OUT: A3 = [-0.42, -0.2, -0.06];
const BH: Record<Shot, Stroke> = {
  // Topspin de backhand: raquete no umbigo com a ponta para trás, cotovelo à frente, o antebraço abre
  drive: {
    feet: BH_FEET, follow: 0.22,
    back: key({ hand: [-0.1, -0.35, -0.24], tip: [-0.65, -0.45, 0.45], face: [0.1, -0.5, -1], elbow: [0.9, -0.1, -0.5], free: BH_IN, yaw: 0.42, hips: 0.2, crouch: 0.22, lean: 0.72, side: -0.05, weight: -0.5 }),
    hit: key({ tip: [-0.85, 0.25, -0.4], face: [0.1, -0.42, -1], elbow: [0.9, -0.4, -0.1], free: [-0.3, -0.2, -0.24], yaw: 0.12, hips: 0.02, crouch: 0.15, lean: 0.58, weight: 0 }),
    end: key({ hand: [0.36, 0.1, -0.42], tip: [0.55, 0.65, -0.5], face: [0.6, -0.6, -0.55], elbow: [0.7, -0.7, 0], free: BH_OUT, yaw: -0.36, hips: -0.18, crouch: 0.1, lean: 0.48, side: 0.04, weight: 0.5 }),
  },
  loop: {
    feet: { w: 0.44, l: 0.02, r: 0.03 }, follow: 0.26,
    back: key({ hand: [-0.03, -0.5, -0.18], tip: [-0.5, -0.65, 0.5], face: [0.1, -0.35, -1], elbow: [0.9, -0.2, -0.4], free: BH_IN, yaw: 0.45, hips: 0.22, crouch: 0.32, lean: 0.8, side: -0.05, weight: -0.5 }),
    hit: key({ tip: [-0.88, 0.05, -0.4], face: [0.08, -0.3, -1], elbow: [0.9, -0.4, -0.1], free: [-0.32, -0.2, -0.24], yaw: 0.12, hips: 0, crouch: 0.18, lean: 0.52, weight: 0 }),
    end: key({ hand: [0.36, 0.26, -0.34], tip: [0.45, 0.85, -0.25], face: [0.65, -0.5, -0.55], elbow: [0.8, -0.5, 0], free: BH_OUT, yaw: -0.42, hips: -0.2, crouch: 0.05, lean: 0.32, side: 0.05, weight: 0.5 }),
  },
  smash: {
    feet: BH_FEET, follow: 0.24,
    back: key({ hand: [-0.2, 0.02, -0.16], tip: [-0.65, 0.5, 0.35], face: [0, -0.1, -1], elbow: [0.8, 0.1, -0.5], free: BH_IN, yaw: 0.72, hips: 0.4, crouch: 0.08, lean: 0.4, weight: -0.8 }),
    hit: key({ tip: [-0.8, 0.45, -0.3], face: [0.08, -0.4, -1], elbow: [0.9, -0.2, -0.1], free: [-0.34, -0.12, -0.2], yaw: 0.15, hips: 0, crouch: 0.05, lean: 0.4, weight: 0 }),
    end: key({ hand: [0.42, -0.08, -0.34], tip: [0.8, -0.1, -0.5], face: [0.6, -0.6, -0.5], elbow: [0.6, -0.8, 0.2], free: BH_OUT, yaw: -0.5, hips: -0.25, crouch: 0.12, lean: 0.56, weight: 0.8 }),
  },
  get flick(): Stroke { return this.chiquita; },
  // Chiquita: cotovelo alto, raquete pendurada para dentro, contorna a bola por fora
  chiquita: {
    feet: STEP, follow: 0.2, touch: true,
    back: key({ hand: [0.05, -0.16, -0.36], tip: [-0.6, -0.65, 0.4], face: [-0.3, -0.35, -1], elbow: [0.9, 0.55, -0.2], free: [-0.32, -0.16, -0.2], yaw: 0.34, hips: 0.15, crouch: 0.17, lean: 0.82, weight: 0.5 }),
    hit: key({ tip: [-0.85, -0.35, -0.35], face: [-0.15, -0.4, -1], elbow: [0.9, 0.4, 0], free: [-0.36, -0.16, -0.14], yaw: 0.16, hips: 0.05, crouch: 0.17, lean: 0.86, weight: 0.8 }),
    end: key({ hand: [0.28, 0.14, -0.06], tip: [0.75, 0.4, -0.5], face: [0.6, -0.55, -0.6], elbow: [0.8, -0.3, 0.1], free: [-0.4, -0.16, -0.06], yaw: -0.16, hips: -0.05, crouch: 0.14, lean: 0.74, weight: 0.8 }),
  },
  lob: {
    feet: BH_FEET, follow: 0.3,
    back: key({ hand: [-0.08, -0.5, -0.12], tip: [-0.55, -0.7, 0.3], face: [0, 0.15, -1], elbow: [0.9, -0.2, -0.3], free: BH_IN, yaw: 0.45, hips: 0.25, crouch: 0.26, lean: 0.54, weight: -0.4 }),
    hit: key({ tip: [-0.85, -0.25, -0.35], face: [0, 0.3, -1], elbow: [0.9, -0.4, 0], free: [-0.32, -0.2, -0.2], yaw: 0.12, hips: 0.02, crouch: 0.14, lean: 0.34, weight: 0 }),
    end: key({ hand: [0.26, 0.4, -0.3], tip: [0.2, 1, 0], face: [0.6, 0, -0.75], elbow: [0.9, -0.3, 0], free: BH_OUT, yaw: -0.3, hips: -0.15, crouch: 0.02, lean: 0.14, weight: 0.4 }),
  },
  // Cozinhada de backhand: do peito para a frente e para baixo, cotovelo é a dobradiça
  push: {
    feet: { w: 0.31, l: 0.08, r: -0.14 }, follow: 0.2, touch: true,
    back: key({ hand: [-0.04, -0.06, -0.22], tip: [-0.8, 0.6, 0.05], face: [0, 0.55, -1], elbow: [0.9, -0.3, 0], free: [-0.3, -0.22, -0.24], yaw: 0.36, hips: 0.16, crouch: 0.12, lean: 0.6, weight: -0.1 }),
    hit: key({ tip: [-0.85, 0.12, -0.45], face: [0, 0.8, -0.85], elbow: [0.9, -0.5, 0.1], free: [-0.34, -0.2, -0.18], yaw: 0.18, hips: 0.05, crouch: 0.18, lean: 0.74, weight: 0.4 }),
    end: key({ hand: [0.08, -0.11, -0.2], tip: [-0.3, -0.12, -1], face: [0, 1, -0.3], elbow: [0.8, -0.7, 0.2], free: [-0.38, -0.18, -0.08], yaw: 0.02, hips: 0, crouch: 0.21, lean: 0.84, weight: 0.7 }),
  },
  chop: {
    feet: { w: 0.4, l: 0.22, r: -0.1 }, follow: 0.27, touch: true,
    back: key({ hand: [-0.24, 0.14, -0.1], tip: [-0.35, 0.9, 0.2], face: [0, 0.35, -1], elbow: [0.9, 0, -0.3], free: [-0.3, -0.2, -0.16], yaw: 0.85, hips: 0.5, crouch: 0.06, lean: 0.36, side: -0.06, weight: -0.8 }),
    hit: key({ tip: [-0.85, -0.05, -0.4], face: [0, 0.6, -1], elbow: [0.9, -0.4, 0], free: [-0.38, -0.16, -0.08], yaw: 0.38, hips: 0.2, crouch: 0.2, lean: 0.52, weight: 0 }),
    end: key({ hand: [0.14, -0.32, -0.2], tip: [-0.2, -0.5, -0.85], face: [0, 1, -0.4], elbow: [0.8, -0.6, 0.3], free: [-0.44, -0.1, 0.06], yaw: -0.06, hips: 0, crouch: 0.3, lean: 0.66, weight: 0.6 }),
  },
  drop: {
    feet: STEP, follow: 0.16, touch: true,
    back: key({ hand: [0, -0.1, -0.3], tip: [-0.85, 0.35, -0.15], face: [0, 0.7, -1], elbow: [0.9, -0.3, 0], free: [-0.32, -0.18, -0.2], yaw: 0.26, hips: 0.1, crouch: 0.15, lean: 0.74, weight: 0.4 }),
    hit: key({ tip: [-0.85, 0.05, -0.45], face: [0, 0.9, -0.8], elbow: [0.9, -0.4, 0.1], free: [-0.36, -0.18, -0.14], yaw: 0.16, hips: 0.04, crouch: 0.18, lean: 0.84, weight: 0.8 }),
    end: key({ hand: [0, -0.03, -0.05], tip: [-0.8, 0.02, -0.55], face: [0, 0.95, -0.6], elbow: [0.9, -0.4, 0.1], free: [-0.36, -0.18, -0.12], yaw: 0.14, hips: 0.04, crouch: 0.18, lean: 0.84, weight: 0.8 }),
  },
  block: {
    feet: READY_FEET, follow: 0.16, touch: true,
    back: key({ hand: [0, -0.2, -0.26], tip: [-0.9, 0.2, 0], face: [0, -0.25, -1], elbow: [0.9, -0.3, -0.2], yaw: 0.22, hips: 0.1, crouch: 0.18, lean: 0.62 }),
    hit: key({ tip: [-0.9, 0.22, -0.3], face: [0.05, -0.32, -1], elbow: [0.9, -0.4, -0.1], yaw: 0.12, hips: 0.04, crouch: 0.17, lean: 0.62 }),
    end: key({ hand: [0.04, 0.02, -0.08], tip: [-0.85, 0.25, -0.4], face: [0.08, -0.42, -1], elbow: [0.9, -0.4, -0.1], yaw: 0.06, hips: 0, crouch: 0.17, lean: 0.64 }),
  },
};

/** Saque pêndulo: cotovelo alto, raquete pendurada, varre a bola na frente da barriga. */
export const SERVE: Stroke = {
  feet: { w: 0.34, l: -0.2, r: 0.2 }, follow: 0.24, touch: true,
  back: key({ hand: [0.42, 0.06, 0.12], tip: [0.55, 0.6, 0.5], face: [-0.4, 0.3, -0.8], elbow: [0.7, 0.1, 0.6], free: [-0.12, 0.04, -0.42], yaw: -1.15, hips: -0.95, crouch: 0.08, lean: 0.5, side: 0.1, weight: 0.8 }),
  hit: key({ tip: [0.1, -0.95, -0.35], face: [-0.6, 0.15, -0.8], elbow: [0.9, 0.35, 0.2], free: [-0.3, -0.12, -0.2], yaw: -0.5, hips: -0.4, crouch: 0.17, lean: 0.72, weight: 0 }),
  end: key({ hand: [-0.2, 0.04, 0.08], tip: [-0.85, -0.3, 0.2], face: [-0.4, 0.3, 0.85], elbow: [0.8, 0.2, -0.4], free: [-0.38, -0.14, -0.04], yaw: 0.1, hips: 0.05, crouch: 0.17, lean: 0.66, weight: -0.7 }),
};

export const strokeOf = (shot: Shot, hand: 'fh' | 'bh'): Stroke => (hand === 'fh' ? FH : BH)[shot];
