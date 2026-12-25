/**
 * Rosto e cabelo de cada atleta, medidos em retratos de frente. A unidade é livre (cada retrato tem a sua escala):
 * `length` diz quantos metros há entre os olhos e o queixo e acerta o tamanho. Origem entre os olhos, x para a direita
 * de quem vê, y para cima.
 */
type XY = [number, number];
export interface Head {
  /** Distância dos olhos ao queixo, na unidade do retrato e em metros. */
  chin: number; length: number;
  /** Meia largura da testa ao queixo: 0,5 · 0,25 · 0 · -0,25 · -0,5 · -0,7 · -0,8 da distância até o queixo. */
  width: [number, number, number, number, number, number, number];
  ear: number;
  /** Centro, meia largura, abertura de cima e de baixo, subida do canto de fora, dobra da pálpebra e cor. */
  eyes: { x: number; w: number; open: number; low: number; tilt: number; fold: number; iris: string };
  /** Começo, arco e ponta da sobrancelha. */
  brow: [XY, XY, XY]; browSize: number; browColor: string; browAlpha: number;
  /** Meia largura, altura da base e quanto a ponta avança além do comum. */
  nose: [number, number, number?];
  /** Meia largura, altura, lábio de cima, lábio de baixo e subida dos cantos. */
  mouth: [number, number, number, number, number];
  lips: string; teeth?: number;
  /** Canto da direita em relação ao da esquerda, para sorriso torto. */
  smirk?: number;
  /** Marcas do sorriso, corado e barba: opacidade. */
  lines?: number; blush?: number; beard?: number; beardColor?: string;
  /** Pintas do rosto. */
  moles?: XY[];
  color: string; light: string; dark: string;
  /** Contorno do cabelo de frente: altura e meia largura, do alto para baixo. */
  hair: XY[];
  /** Volumes extras (x, y, z, raio), para risca e topete. */
  lobes?: [number, number, number, number][];
  /** Linha do cabelo sobre o rosto, da costeleta esquerda à direita de quem vê. */
  line: XY[]; jagged?: boolean;
  nape: number;
  /** Tamanho das pontas soltas, quanto o topo avança, e inclinação dos fios em graus. */
  spike: number; quiff: number; sweep: number;
  /** Ângulo da risca, quando os fios saem dela. */
  part?: number;
  /** Lados raspados: quanto da pele aparece. */
  fade?: number;
  glasses?: { color: string; inner: number; outer: number; top: number; bottom: number; taper: number; rim: number; clear?: boolean };
}

export const HEADS = {
  // testa alta, cabelo curto e arrumado, sobrancelha grossa, nariz comprido e sorriso
  hugo: {
    chin: 107, length: 0.123, width: [57, 61, 63, 62, 58, 51, 41], ear: 1.25,
    eyes: { x: 29, w: 15.5, open: 5.6, low: 4, tilt: 1, fold: 4.5, iris: '#4a3a34' },
    brow: [[12, 15.5], [33, 19.5], [52, 12.5]], browSize: 8.6, browColor: '#2c1f1c', browAlpha: 0.95,
    nose: [16, -36, 3], mouth: [28, -56, 4.6, 7.4, 3.4], lips: '#c9776f', lines: 0.24, beard: 0.12, beardColor: '#4a3a3a',
    color: '#2a1c1b', light: '#4b3531', dark: '#150d0d',
    hair: [[101, 14], [95, 40], [84, 56], [70, 66], [50, 72], [25, 73], [2, 66], [-16, 57], [-55, 48]],
    line: [[-64, -16], [-65, 6], [-61, 30], [-56, 48], [-48, 62], [-32, 70], [-12, 73], [8, 73], [28, 70], [44, 62], [53, 48], [59, 30], [64, 6], [63, -16]],
    nape: -50, spike: 0, quiff: 4, sweep: 24,
  },
} satisfies Record<string, Head>;
