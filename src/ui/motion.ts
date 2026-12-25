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

/** Papel picado chapado, uma única vez. */
export function confetti(host: HTMLElement, colors: string[]): void {
  host.querySelector('.confetti')?.remove();
  if (still()) return;
  const cv = document.createElement('canvas'), c = cv.getContext('2d')!, w = innerWidth, h = innerHeight, k = Math.min(2, devicePixelRatio);
  cv.className = 'confetti';
  cv.width = w * k; cv.height = h * k;
  c.scale(k, k);
  host.prepend(cv);
  const R = Math.random, bits = Array.from({ length: Math.min(150, 50 + w / 12) }, (_, i) => {
    const side = i % 2 ? 1 : -1; // dois jatos, um de cada lado
    return { x: w / 2 + side * w * 0.52, y: h * (0.75 + R() * 0.2), vx: -side * w * (0.15 + R() * 0.6), vy: -h * (0.9 + R() * 0.8), a: R() * 6, va: (R() - 0.5) * 14, s: 6 + R() * 7, f: 3 + R() * 6, col: colors[i % colors.length] };
  });
  let last = performance.now(), age = 0;
  const step = (now: number) => {
    const dt = Math.min(0.04, Math.max(0, (now - last) / 1000));
    last = now; age += dt;
    c.clearRect(0, 0, w, h);
    c.globalAlpha = Math.min(1, Math.max(0, (3.4 - age) * 2));
    for (const b of bits) {
      b.vx *= 1 - 1.6 * dt; b.vy += (h * 1.5 - b.vy * 1.5) * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
      c.save();
      c.translate(b.x, b.y); c.rotate(b.a); c.scale(1, Math.cos(age * b.f));
      c.fillStyle = b.col;
      c.fillRect(-b.s / 2, -b.s / 3, b.s, b.s / 1.5);
      c.restore();
    }
    if (age < 3.4 && cv.isConnected) requestAnimationFrame(step); else cv.remove();
  };
  requestAnimationFrame(step);
}
