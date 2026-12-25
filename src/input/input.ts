import type { Controller, Intent, Ray } from '../sim/match';

/** Só mouse (ou dedo): o gesto é o golpe, clicar saca, segurar o botão pede o pivô. */
export class HumanController implements Controller {
  /** Ponteiro em NDC. */
  pointer = { x: 0.25, y: -0.35 };
  enabled = false;
  /** Raio do ponteiro no mundo, atualizado pela câmera a cada quadro. */
  target: Ray = { x: 0, y: 2, z: 5, ax: 0, ay: 0.3 };
  private ray: Ray | null = null;
  private press = false;
  private down = false;

  constructor(el: HTMLElement) {
    const track = (e: PointerEvent) => {
      this.pointer.x = (e.clientX / innerWidth) * 2 - 1;
      this.pointer.y = -(e.clientY / innerHeight) * 2 + 1;
    };
    addEventListener('pointermove', track);
    el.addEventListener('pointerdown', (e) => { track(e); if (this.enabled) this.press = this.down = true; });
    for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { this.down = false; });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  reset(): void { this.press = this.down = false; this.ray = null; }

  update(_m: unknown, _me: unknown, dt: number): Intent {
    // O ponteiro chega em degraus de um quadro; suaviza para a velocidade do gesto ser contínua.
    const t = this.target, f = 1 - Math.exp(-65 * dt);
    const r = (this.ray ??= { ...t });
    for (const k of ['x', 'y', 'z', 'ax', 'ay'] as const) r[k] += (t[k] - r[k]) * f;
    const toss = this.press;
    this.press = false;
    return { hold: null, aim: { x: 0, z: -1 }, sideSpin: 0, ray: r, toss, pivot: this.down };
  }
}
