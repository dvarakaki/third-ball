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

/** Conta de zero até o valor. O texto final já está na tela para quem não vê a contagem. */
export function count(el: Element, to: number, text: (v: number) => string, delay = 0, ms = 650): void {
  if (still() || !to) return;
  const node = [...el.childNodes].find((n) => n.nodeType === Node.TEXT_NODE)!, t0 = performance.now() + delay;
  node.nodeValue = text(0);
  const step = (now: number) => {
    const x = Math.min(1, Math.max(0, (now - t0) / ms));
    node.nodeValue = text(x === 1 ? to : to * (1 - (1 - x) ** 3));
    if (x < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
