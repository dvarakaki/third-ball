/**
 * Movimento da interface: curvas e tempos de um lugar só. Quem desliga "Animações" nos Ajustes recebe tudo
 * parado. A preferência do sistema não decide sozinha: muita máquina com Windows vem com os efeitos desligados.
 */
export const OUT = 'cubic-bezier(.2,.8,.2,1)', SPRING = 'cubic-bezier(.3,1.6,.5,1)';
export const still = () => document.documentElement.classList.contains('still');
export const setMotion = (on: boolean) => { document.documentElement.classList.toggle('still', !on); };

/** Anima a partir de `from` até o estado natural. Usa `translate`/`scale`/`opacity`, que não mexem no layout. */
export function enter(el: Element, from: Keyframe, ms = 260, delay = 0, easing = OUT): void {
  if (!still()) el.animate([from, {}], { duration: ms, delay, easing, fill: 'backwards' });
}
