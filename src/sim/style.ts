/**
 * Jeito de jogar de um atleta. A primeira parte muda a física e vale para quem estiver no controle,
 * humano ou IA; a segunda são preferências, que só a IA consulta. Tudo zerado (ou 1) = estilo neutro.
 */
export interface Style {
  /** Velocidade da raquete para a frente, por lado. */
  fh: number;
  bh: number;
  /** Escovada: mais efeito para cima ou para baixo. */
  spin: number;
  /** Efeito lateral. */
  curve: number;
  /** Divide o erro do golpe. */
  control: number;
  feet: number;
  /** -1 (longe da mesa, espera a bola) .. 1 (colado, bate cedo). */
  near: number;

  /** Somam à agressividade, ao pivô, à cozinhada, ao ataque na bola curta e à deixada da IA. */
  attack: number;
  pivot: number;
  push: number;
  flick: number;
  touch: number;
  /** Chance de buscar a bola curta com o backhand, mesmo no lado do forehand (chiquita). */
  banana: number;
  /** Abre mais os ângulos (m) e usa mais efeito lateral. */
  angle: number;
  side: number;
  /** Defesa recuada: chance de balão e de cortada; o resto é contra-ataque. */
  lob: number;
  chop: number;
  /** Saque: chance de backspin, de topspin (o resto é chapado), de ser curto e de vir com lateral. */
  serve: { back: number; top: number; short: number; side: number };
}

export const NEUTRAL: Style = {
  fh: 1, bh: 1, spin: 1, curve: 1, control: 1, feet: 1, near: 0,
  attack: 0, pivot: 0, push: 0, flick: 0, touch: 0, banana: 0, angle: 0, side: 0, lob: 0.4, chop: 0.3,
  serve: { back: 0.5, top: 0.35, short: 0.7, side: 0.55 },
};

/** Notas de 0 a 99, as mesmas que o menu mostra. */
export interface Skills { fh: number; bh: number; spin: number; control: number; feet: number }
/** Nota que joga como o estilo neutro. Cada ponto acima ou abaixo dela vale 1% na física. */
const PAR = 90;
const factor = (rating: number) => 1 + (rating - PAR) / 100;

/** Junta as notas, que viram física, com o jeito de jogar. */
export const style = (k: Skills, s: Partial<Omit<Style, keyof Skills>>): Style => ({
  ...NEUTRAL, ...s, fh: factor(k.fh), bh: factor(k.bh), spin: factor(k.spin), control: factor(k.control), feet: factor(k.feet),
});
