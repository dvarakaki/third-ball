/** Unidades SI. Eixos: x = largura, y = altura, z = comprimento. Rede em z = 0. */
export const DT = 1 / 240;

export const TABLE = { halfL: 1.37, halfW: 0.7625, top: 0.76, thick: 0.03 } as const;
export const NET = { height: 0.1525, overhang: 0.1525, top: 0.76 + 0.1525, halfW: 0.7625 + 0.1525 } as const;

export const BALL = {
  r: 0.02,
  m: 0.0027,
  cd: 0.42,
  /** Coeficiente de restituição: ITTF exige 24-26 cm de quique para queda de 30 cm. */
  eTable: 0.915,
  muTable: 0.25,
  eFloor: 0.78,
  muFloor: 0.4,
  /** Decaimento do spin no ar (1/s). */
  spinDecay: 0.12,
} as const;

export const G = 9.81;
export const AIR = 1.2;
/** Altura do centro da bola quando toca a mesa. */
export const CONTACT_Y = TABLE.top + BALL.r;

/** Limites da área de jogo (barreiras). */
export const COURT = { halfW: 3.5, halfL: 6.5, barrierH: 0.75 } as const;
