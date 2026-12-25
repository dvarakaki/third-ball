import * as THREE from 'three';
import type { Look } from '../athletes';
import type { Pen } from './pen';
import type { Joints } from './rig';

type V = THREE.Vector3;
const mix = (a: V, b: V, t: number) => a.clone().lerp(b, t);
/** Tom de sombra chapado da mesma cor. */
const dark = (hex: string, k = 0.82) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).join(' ')})`;

/** Desenha um atleta a partir das articulações: peças ordenadas da mais distante à mais próxima. */
export function drawFigure(pen: Pen, j: Joints, look: Look, cam: V): void {
  const parts: { d: number; f: () => void }[] = [];
  const add = (p: V, f: () => void, bias = 0) => parts.push({ d: p.distanceTo(cam) + bias, f });
  const W = look.build ?? 1;

  for (const i of [0, 1] as const) {
    const leg = i ? look.skin : dark(look.skin, 0.9), pant = i ? look.shorts : dark(look.shorts, 0.8);
    add(mix(j.knee[i], j.ankle[i], 0.5), () => {
      pen.blob([[j.ankle[i].clone().setY(j.ankle[i].y - 0.032), 0.046], [j.toe[i], 0.038]], look.shoe);
      pen.blob([[j.knee[i], 0.054], [mix(j.knee[i], j.ankle[i], 0.35), 0.055], [j.ankle[i], 0.036]], leg);
      pen.blob([[mix(j.knee[i], j.ankle[i], 0.72), 0.043], [j.ankle[i], 0.04]], '#ffffff');
    });
    add(mix(j.hip[i], j.knee[i], 0.5), () => {
      pen.blob([[j.hip[i], 0.08], [j.knee[i], 0.056]], leg);
      pen.blob([[j.hip[i], 0.1], [mix(j.hip[i], j.knee[i], 0.52), 0.092]], pant);
    });
    const sleeve = i ? look.sleeve : dark(look.sleeve, 0.86), arm = i ? look.skin : dark(look.skin, 0.93);
    add(mix(j.elbow[i], j.hand[i], 0.4), () => {
      pen.blob([[j.shoulder[i], 0.048 * W], [j.elbow[i], 0.038 * W]], arm);
      pen.blob([[j.elbow[i], 0.038], [mix(j.elbow[i], j.hand[i], 0.3), 0.041], [j.hand[i], 0.027]], arm);
      if (!i) pen.dot(j.hand[i], 0.042, arm);
      pen.blob([[j.shoulder[i], 0.066 * W], [mix(j.shoulder[i], j.elbow[i], 0.56), 0.063 * W]], sleeve);
    });
  }

  parts.sort((a, b) => b.d - a.d);
  for (const p of parts) p.f();
}
