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
} satisfies Record<string, Head>;
