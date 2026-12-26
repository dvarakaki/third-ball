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
  /** Frente e fundo do rosto em cada altura, em larguras do rosto, para quem foge do molde comum. */
  depth?: XY[];
  /** Abertura da orelha e quanto ela começa acima do comum. */
  ear: number; earTop?: number;
  /** Centro, meia largura, abertura de cima e de baixo, subida do canto de fora, dobra da pálpebra e cor. */
  eyes: { x: number; w: number; open: number; low: number; tilt: number; fold: number; iris: string; /** Branco do olho, mais escuro em olhos sombreados. */ white?: string };
  /** Começo, arco e ponta da sobrancelha. */
  brow: [XY, XY, XY]; browSize: number; browColor: string; browAlpha: number;
  /** Quanto da grossura a sobrancelha guarda perto da ponta, em vez de afinar desde o arco. */
  browTail?: number;
  /** Meia largura, altura da base e quanto a ponta avança além do comum. */
  nose: [number, number, number?];
  /** Ponta redonda: quanto ela desce abaixo das asas. */
  bulb?: number;
  /** Meia largura, altura, lábio de cima, lábio de baixo e subida dos cantos. */
  mouth: [number, number, number, number, number];
  lips: string; teeth?: number;
  /** Canto da direita em relação ao da esquerda, para sorriso torto. */
  smirk?: number;
  /** Covas curvas do sorriso, do nariz até abaixo da boca, e dobra sob os olhos: opacidade. */
  folds?: number; bags?: number;
  /** Olhos fundos: opacidade da sombra entre a sobrancelha e a pálpebra. */
  deep?: number;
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
  /** Quantas pontas soltas, quando não são as 40 de sempre: muitas e curtas dão cabelo arrepiado. */
  tufts?: number;
  /** Cabelo rente: riscos curtos em vez de mechas. */
  cropped?: boolean;
  /** Quanto a nuca avança para trás, em larguras do rosto (1,72 é o comum). */
  occiput?: number;
  /** Ângulo da risca, quando os fios saem dela. */
  part?: number;
  /** Lados raspados: quanto da pele aparece. */
  fade?: number;
  glasses?: { color: string; inner: number; outer: number; top: number; bottom: number; taper: number; rim: number; clear?: boolean };
}

export const HEADS = {
  // cabelo quase preto e rente, testa de cantos quadrados, sobrancelha grossa que cai para fora, olhos estreitos e fundos,
  // orelha grande e aberta, mandíbula cheia e sorriso largo. Conferido sobrepondo o desenho a fotos na mesma posição
  hugo: {
    moles: [[50, -9]],
    chin: 107, length: 0.123, width: [58, 62.5, 63.5, 61, 56, 48, 38.5], ear: 1.5, earTop: 7,
    depth: [[0.9, -0.6], [1.1, -0.8], [1.16, -0.9], [1.1, -0.9], [1.14, -0.62], [1.14, -0.52], [1.1, -0.34], [1.06, -0.12]],
    eyes: { x: 29.3, w: 13.8, open: 3.9, low: 2.6, tilt: -0.6, fold: 2.4, iris: '#2b1810', white: '#dccabd' }, deep: 0.26, bags: 0.2,
    brow: [[10.5, 14.2], [29, 16], [54.5, 4.5]], browSize: 10.4, browTail: 0.8, browColor: '#251a17', browAlpha: 0.95,
    nose: [18, -37.5, 3], bulb: 2.2, mouth: [29, -54, 3, 7.6, 2.4], lips: '#cf8278', teeth: 5.8, folds: 0.26, beard: 0.1, beardColor: '#4d4a50',
    color: '#1b1513', light: '#4a3b35', dark: '#0c0807',
    hair: [[104, 10], [102, 24], [97.5, 37], [90, 49], [80, 59], [67, 67], [50, 71.5], [30, 72.5], [8, 69], [-14, 58], [-42, 43]],
    line: [[-60, -16], [-59, 4], [-56, 20], [-53.5, 38], [-51, 51], [-47.5, 60.5], [-40, 65.5], [-28, 68], [-14, 69.5], [-4, 68], [8, 70], [20, 69], [32, 67], [42, 63.5], [48.5, 57], [52, 46], [54.5, 34], [57, 18], [59, 4], [60, -16]],
    nape: -44, spike: 2.5, tufts: 260, quiff: 6, sweep: 14, cropped: true, occiput: 1.38,
  },
  // cabelo cheio repartido ao meio, cortina até a sobrancelha, rosto comprido e lábios cheios
  wang: {
    moles: [[13, -83]],
    chin: 106, length: 0.121, width: [58, 61, 61, 60, 58, 52, 39], ear: 1.1,
    eyes: { x: 28, w: 14, open: 4.2, low: 3.4, tilt: 1, fold: 2.6, iris: '#4b2f22' },
    brow: [[12, 16.3], [32, 17], [44.5, 14.5]], browSize: 4.4, browColor: '#6d5a52', browAlpha: 0.75,
    nose: [15.5, -39], mouth: [20, -63, 6.4, 7.6, -2], lips: '#d49a8c',
    color: '#1c1817', light: '#3f3734', dark: '#0b0909',
    hair: [[98, 24], [90, 52], [78, 67], [60, 77], [40, 81], [20, 81], [0, 74], [-15, 66], [-60, 50], [-84, 34]],
    lobes: [[-31, 62, -10, 47], [30, 58, -10, 46]],
    line: [[-65, -24], [-62, 2], [-58, 9], [-54, 5], [-50, 15], [-45, 11], [-42, 24], [-40, 20], [-36, 40], [-28, 55], [-15, 66], [0, 71], [9, 63], [18, 51], [26, 38], [32, 22], [36, 28], [41, 13], [46, 18], [51, 6], [56, 9], [61, -2], [65, -24]], jagged: true,
    nape: -82, spike: 0, quiff: 6, sweep: 0, part: 0,
  },
  // loiro escuro, topete jogado para trás e para o lado, sobrancelha escura angulosa e sorriso de canto
  truls: {
    chin: 91, length: 0.121, width: [52, 54, 54, 54, 51, 46, 35], ear: 1,
    eyes: { x: 23, w: 13, open: 4.9, low: 3.4, tilt: 1.4, fold: 4.4, iris: '#7f7d50' },
    brow: [[9, 14.8], [30, 17.8], [45, 11.5]], browSize: 5.4, browColor: '#55422f', browAlpha: 0.95,
    nose: [13.5, -28], mouth: [25, -48, 4.6, 5.8, 4], lips: '#d27f78', lines: 0.24, blush: 0.07, beard: 0.1, beardColor: '#8a6238',
    color: '#a98650', light: '#dcc089', dark: '#6f5430',
    hair: [[101, 21], [95, 42], [84, 53], [68, 62], [50, 67], [30, 66], [2, 57], [-16, 48], [-45, 42]],
    line: [[-54, -12], [-55, 6], [-55, 26], [-51, 42], [-42, 54], [-25, 61], [-4, 65], [16, 64], [32, 59], [43, 48], [50, 28], [54, 6], [54, -12]],
    nape: -44, spike: 10, quiff: 16, sweep: 48, fade: 0.1,
  },
  // cabelo castanho-avermelhado raspado baixo, rosto largo e óculos quadrados azul-escuros
  alexis: {
    chin: 91, length: 0.12, width: [57, 60, 61, 60, 57, 51, 38], ear: 1.15,
    eyes: { x: 27, w: 13, open: 4.1, low: 3.3, tilt: 0.4, fold: 3.4, iris: '#5b4030' },
    brow: [[10, 15.3], [33, 16], [46.5, 13.5]], browSize: 4.9, browColor: '#7a4c34', browAlpha: 0.9,
    nose: [13, -30], mouth: [22, -51, 4.4, 5.4, -1], lips: '#cf8a7c', smirk: -2.2, beard: 0.17, beardColor: '#8a5236', blush: 0.04,
    color: '#87563a', light: '#ab7a55', dark: '#643b26',
    hair: [[93, 16], [87, 40], [76, 54], [60, 64], [42, 68], [20, 68], [2, 64], [-16, 55], [-45, 46]],
    line: [[-60, -10], [-62, 8], [-58, 26], [-53, 42], [-42, 50], [-22, 55], [0, 57], [22, 55], [42, 50], [53, 42], [58, 26], [62, 8], [60, -10]],
    nape: -42, spike: 0, quiff: 2, sweep: 30, fade: 0.16,
    glasses: { color: '#18222f', inner: 5, outer: 54, top: 12.5, bottom: -21, taper: 0.1, rim: 3 },
  },
  // loiro-arruivado curtinho, pele rosada, óculos pretos largos e sorriso aberto
  felix: {
    chin: 101, length: 0.119, width: [57, 60, 60, 58, 56, 50, 38], ear: 1.3,
    eyes: { x: 29, w: 13, open: 4, low: 3.3, tilt: 0.4, fold: 3, iris: '#6c86a6' },
    brow: [[12, 16.3], [35, 16.5], [49.5, 14.5]], browSize: 4, browColor: '#c08a4e', browAlpha: 0.8,
    nose: [14.5, -32, 2], mouth: [23, -53, 4.4, 6, 2], lips: '#de8679', teeth: 4.2, lines: 0.18, blush: 0.08,
    color: '#d39c5f', light: '#efc793', dark: '#ad743d',
    hair: [[90, 16], [84, 42], [72, 57], [58, 65], [40, 70], [20, 70], [2, 63], [-16, 54], [-50, 46]],
    line: [[-60, -10], [-62, 8], [-59, 24], [-53, 38], [-40, 46], [-20, 50], [0, 50], [20, 49], [40, 45], [53, 37], [59, 24], [62, 8], [60, -10]],
    nape: -46, spike: 0, quiff: 3, sweep: -26, fade: 0.12,
    glasses: { color: '#121217', inner: 5, outer: 55, top: 11.5, bottom: -20, taper: 0.16, rim: 2, clear: true },
  },
  // rosto largo e cheio, sobrancelha clara, nariz largo, topo espetado e lados raspados
  fan: {
    moles: [[30, -50], [-25, -23]],
    chin: 97, length: 0.118, width: [58, 62, 64, 64, 63, 57, 44], ear: 1.05,
    eyes: { x: 27, w: 14.5, open: 4.7, low: 3.5, tilt: 1.2, fold: 3.4, iris: '#33221c' },
    brow: [[10, 16.3], [33, 20.5], [47.5, 15.5]], browSize: 6.5, browColor: '#75655f', browAlpha: 0.72,
    nose: [16.5, -36], mouth: [21, -57, 5, 6.4, -1.6], lips: '#cf9186',
    color: '#14110f', light: '#37312e', dark: '#050404',
    hair: [[96, 19], [89, 44], [78, 57], [62, 67], [42, 71], [20, 70], [2, 67], [-16, 58], [-48, 50]],
    line: [[-64, -16], [-66, 6], [-61, 30], [-55, 48], [-51, 54], [-47, 34], [-42, 50], [-37, 31], [-32, 49], [-26, 37], [-21, 53], [-14, 46], [-6, 58], [14, 61], [30, 57], [44, 49], [54, 36], [62, 10], [64, -16]], jagged: true,
    nape: -46, spike: 13, quiff: 8, sweep: -34, fade: 0.2,
  },
  // maçãs altas, queixo fino, sobrancelha clara arqueada, cabelo baixo com pontas na testa
  malong: {
    chin: 101, length: 0.121, width: [55, 58, 59, 58, 54, 47, 35], ear: 1.05,
    eyes: { x: 26, w: 14.5, open: 4.9, low: 3.6, tilt: 1.6, fold: 4, iris: '#35231d' },
    brow: [[10, 15.5], [31, 18.8], [47, 14]], browSize: 5.4, browColor: '#7c675d', browAlpha: 0.72,
    nose: [14.5, -36, 2], mouth: [23, -56, 5.4, 8, 0.6], lips: '#c98078', teeth: 3, lines: 0.1, beard: 0.06, beardColor: '#4a4040',
    color: '#171312', light: '#3a3230', dark: '#070505',
    hair: [[97, 16], [90, 40], [79, 53], [62, 64], [42, 69], [20, 67], [2, 62], [-16, 53], [-48, 45]],
    line: [[-58, -18], [-60, 6], [-57, 26], [-51, 40], [-44, 45], [-38, 43], [-33, 51], [-27, 45], [-21, 53], [-13, 49], [-5, 54], [4, 46], [10, 52], [17, 44], [23, 50], [30, 42], [36, 47], [46, 42], [53, 28], [60, 6], [58, -18]], jagged: true,
    nape: -48, spike: 0, quiff: 7, sweep: 20, fade: 0.15,
  },
  // cabelo redondo e cheio, franja em arco sobre a testa, olhos juntos e boca pequena
  harimoto: {
    chin: 96, length: 0.117, width: [57, 59, 59, 58, 55, 48, 37], ear: 1.05,
    eyes: { x: 24.5, w: 14, open: 4.1, low: 3.4, tilt: 1.8, fold: 2.4, iris: '#2c1d1a' },
    brow: [[9, 15.3], [30, 16.5], [43.5, 14.5]], browSize: 4.4, browColor: '#4d3d39', browAlpha: 0.85,
    nose: [13.5, -37], mouth: [19, -55, 4.8, 5.4, -1.4], lips: '#d4857d', blush: 0.1,
    color: '#1a1616', light: '#433b3b', dark: '#090707',
    hair: [[98, 24], [91, 48], [78, 62], [60, 72], [40, 75], [22, 73], [2, 62], [-16, 53], [-48, 48]],
    lobes: [[-12, 42, -14, 62], [28, 44, -12, 50]],
    line: [[-61, -16], [-61, 2], [-57, 18], [-52, 8], [-48, 25], [-43, 15], [-38, 28], [-33, 22], [-27, 35], [-21, 30], [-14, 40], [-6, 36], [2, 42], [10, 37], [17, 41], [24, 33], [30, 36], [36, 26], [41, 30], [46, 17], [51, 22], [56, 4], [61, 4], [61, -16]], jagged: true,
    nape: -50, spike: 0, quiff: 8, sweep: 0, part: 15,
  },
  // topo volumoso e desfiado, franja picotada, sobrancelha marcada e lábios cheios
  lin: {
    moles: [[17, -82]],
    chin: 92, length: 0.118, width: [55, 57, 57, 57, 54, 47, 35], ear: 1.1,
    eyes: { x: 25, w: 13.5, open: 4.2, low: 3.2, tilt: 1.8, fold: 2.8, iris: '#3a261d' },
    brow: [[9, 12.3], [32, 16.5], [45.5, 11.5]], browSize: 5.8, browColor: '#33251e', browAlpha: 0.9,
    nose: [14.5, -35], mouth: [18.5, -54, 6.4, 10, 0], lips: '#d98d7a', teeth: 2.2,
    color: '#211815', light: '#4d3b33', dark: '#0d0807',
    hair: [[107, 21], [101, 46], [90, 60], [74, 71], [54, 77], [36, 76], [18, 70], [2, 60], [-16, 51], [-46, 45]],
    line: [[-57, -12], [-58, 6], [-55, 22], [-49, 22], [-44, 34], [-39, 27], [-33, 39], [-28, 31], [-21, 42], [-15, 34], [-9, 38], [-4, 25], [1, 37], [6, 27], [12, 39], [19, 32], [26, 39], [33, 29], [38, 35], [44, 22], [49, 27], [55, 8], [58, 4], [57, -12]], jagged: true,
    nape: -46, spike: 0, quiff: 10, sweep: -14,
  },
  // rosto comprido, olhos fundos sob sobrancelha baixa, barba cerrada e boca fina
  ovtcharov: {
    chin: 85, length: 0.125, width: [49, 51, 51, 51, 50, 44, 33], ear: 0.75,
    eyes: { x: 22.5, w: 11.8, open: 4.3, low: 3.4, tilt: 0.4, fold: 2, iris: '#5a4032' },
    brow: [[7.5, 9.3], [28, 11], [40.5, 7.5]], browSize: 5.5, browColor: '#3b271d', browAlpha: 0.95,
    nose: [12, -29, 3], mouth: [18.5, -50, 2.8, 4.4, -0.8], lips: '#b8655f', lines: 0.12, beard: 0.46, beardColor: '#3f2c22',
    color: '#241a16', light: '#4a3931', dark: '#0f0a08',
    hair: [[88, 16], [83, 36], [72, 48], [58, 56], [40, 60], [20, 59], [2, 54], [-16, 45], [-42, 40]],
    line: [[-51, -16], [-52, 4], [-50, 20], [-46, 34], [-37, 43], [-20, 47], [0, 49], [20, 48], [37, 43], [46, 34], [50, 20], [52, 4], [51, -16]],
    nape: -42, spike: 0, quiff: 6, sweep: 36,
  },
} satisfies Record<string, Head>;
