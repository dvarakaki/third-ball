/** Unidades SI. Eixos: x = largura, y = altura, z = comprimento. Rede em z = 0. */
export const DT = 1 / 240;

export const TABLE = { halfL: 1.37, halfW: 0.7625, top: 0.76, thick: 0.03 } as const;
export const NET = { height: 0.1525, overhang: 0.1525, top: 0.76 + 0.1525, halfW: 0.7625 + 0.1525 } as const;
