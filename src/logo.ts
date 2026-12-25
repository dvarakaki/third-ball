/** Logo desenhada em traços, sem depender de fonte: `d`, `b` e `a` são as três letras redondas, e a terceira é a bola. */
export const LOGO_W = 630, LOGO_H = 124, LOGO_STROKE = 21, LOGO_BALL = { x: 501, y: 84, r: 40 };

/** Letras em ordem: centro em x e traçado. O `a` é só a haste; a barriga é a bola. */
export const LETTERS: [number, string][] = [
  [25, 'M20.5 16V91a22.5 22.5 0 0 0 22.5 22.5H50M0 54.5H50'],
  [99, 'M73.5 0V124M73.5 80a25.5 25.5 0 0 1 51 0V124'],
  [158.5, 'M158.5 44V124M158.5 8V29'],
  [205, 'M192.5 44V124M192.5 87.5a33 33 0 0 1 33-33H228'],
  [282, 'M312.5 0V124M310.5 84a29.5 29.5 0 1 1-59 0a29.5 29.5 0 1 1 59 0Z'],
  [407, 'M376.5 0V124M437.5 84a29.5 29.5 0 1 1-59 0a29.5 29.5 0 1 1 59 0Z'],
  [549.5, 'M549.5 44V124'],
  [585.5, 'M585.5 0V124'],
  [619.5, 'M619.5 0V124'],
];

export const LOGO = `<svg class="logo" viewBox="0 0 ${LOGO_W} ${LOGO_H}" aria-hidden="true"><path d="${LETTERS.map((l) => l[1]).join('')}"/><circle cx="${LOGO_BALL.x}" cy="${LOGO_BALL.y}" r="${LOGO_BALL.r}"/></svg>`;
