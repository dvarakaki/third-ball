import * as THREE from 'three';
import type { Look } from '../athletes';
import type { Pen } from './pen';
import type { Joints } from './rig';

type V = THREE.Vector3;
const mix = (a: V, b: V, t: number) => a.clone().lerp(b, t);
const off = (o: V, [r, u, f]: readonly V[], x: number, y: number, z: number) => o.clone().addScaledVector(r, x).addScaledVector(u, y).addScaledVector(f, z);
/** Tom de sombra chapado da mesma cor. */
const dark = (hex: string, k = 0.82) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).join(' ')})`;

/** Desenha um atleta a partir das articulações: peças ordenadas da mais distante à mais próxima. */
export function drawFigure(pen: Pen, j: Joints, look: Look, cam: V): void {
  const parts: { d: number; f: () => void }[] = [];
  const add = (p: V, f: () => void, bias = 0) => parts.push({ d: p.distanceTo(cam) + bias, f });
  const T = j.torso, H0 = j.pelvis, W = look.build ?? 1;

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

  // tronco
  const chest = mix(j.hips, j.neck, 0.55);
  add(chest, () => {
    pen.blob([[off(j.hips, H0, -0.075, -0.02, 0), 0.1], [off(j.hips, H0, 0.075, -0.02, 0), 0.1]], look.shorts);
    const waist = (x: number): [V, number] => [off(j.hips, H0, x * W, 0.04, 0), 0.07 * W];
    const rib = (x: number, z: number): [V, number] => [off(j.hips, T, x * W, 0.36, z), 0.066 * W];
    pen.blob([waist(-0.09), waist(0.09), rib(-0.12, 0.04), rib(0.12, 0.04), rib(-0.12, -0.035), rib(0.12, -0.035), [off(j.neck, T, -0.13, -0.075, 0), 0.06], [off(j.neck, T, 0.13, -0.075, 0), 0.06], [off(j.neck, T, 0, -0.03, 0), 0.055]], look.shirt);
    const facing = cam.clone().sub(chest).normalize().dot(T[2]);
    const m = Math.sign(T[0].x * T[2].z - T[0].z * T[2].x) || 1; // canhoto espelhado: mantém o texto legível
    if (facing < -0.25) {
      const o = off(j.hips, T, 0, 0.36, -0.11), r = T[0].clone().multiplyScalar(-m);
      pen.text(look.name, o, r, T[1], look.name.length > 9 ? 0.042 : 0.05, look.trim);
      pen.text(look.country, off(j.hips, T, 0, 0.21, -0.11), r, T[1], 0.15, look.trim);
    } else if (facing > 0.25) {
      pen.path([off(j.neck, T, -0.06, 0.005, 0.05), off(j.neck, T, 0.06, 0.005, 0.05), off(j.neck, T, 0, -0.085, 0.1)].map((p) => pen.at(p)), look.trim);
      pen.text(look.country, off(j.hips, T, 0, 0.3, 0.11), T[0].clone().multiplyScalar(m), T[1], 0.085, look.trim);
    }
  });

  parts.sort((a, b) => b.d - a.d);
  for (const p of parts) p.f();
}
