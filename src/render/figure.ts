import * as THREE from 'three';
import type { Look, Pattern } from '../athletes';
import { lerp } from '../sim/ball';
import { HAIR, type Lock } from './hair';
import type { Pen } from './pen';
import type { Joints } from './rig';

type V = THREE.Vector3;
const mix = (a: V, b: V, t: number) => a.clone().lerp(b, t);
const off = (o: V, [r, u, f]: readonly V[], x: number, y: number, z: number) => o.clone().addScaledVector(r, x).addScaledVector(u, y).addScaledVector(f, z);
/** Tom de sombra chapado da mesma cor. */
const dark = (hex: string, k = 0.82) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).join(' ')})`;

const light = (hex: string, k = 0.11) => `rgb(${[1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16); return Math.round(v + (255 - v) * k); }).join(' ')})`;

const RUBBER = '#f0443a', BLACK = '#17151d', WOOD = '#e2b478';

/** Contorno da raquete hexagonal, topo reto (x, y para a ponta), em raios. */
const HEX = [[-0.52, 1.02], [0.52, 1.02], [1.04, 0.08], [0.6, -0.98], [-0.6, -0.98], [-1.04, 0.08]];

/** Estampa da camisa, recortada pela silhueta do tronco que acabou de ser pintada. */
function kit(pen: Pen, j: Joints, pattern: Pattern, colors: string[], z: number): void {
  const c = pen.c, at = (x: number, y: number) => pen.at(off(j.hips, j.torso, x, y, z));
  const quad = (pts: [number, number][], color: string) => pen.path(pts.map(([x, y]) => at(x, y)), color);
  c.save();
  c.clip();
  colors.forEach((color, i) => {
    if (pattern === 'yoke') quad([[-0.4, 0.42], [0, 0.4], [0.4, 0.42], [0.4, 0.8], [-0.4, 0.8]], color);
    else if (pattern === 'sash') quad([[-0.3, 0.5], [-0.16, 0.62], [0.32, 0.1], [0.2, -0.04]], color);
    else if (pattern === 'sides') for (const s of [-1, 1]) quad([[s * 0.135, -0.1], [s * 0.15, 0.4], [s * 0.4, 0.4], [s * 0.4, -0.1]], color);
    else if (pattern === 'hoops') quad([[-0.4, 0.105 - i * 0.034], [0.4, 0.105 - i * 0.034], [0.4, 0.071 - i * 0.034], [-0.4, 0.071 - i * 0.034]], color);
    else if (pattern === 'chevron') quad([[-0.4, 0.62], [0, 0.44], [0.4, 0.62], [0.4, 0.54], [0, 0.36 + 0.03], [-0.4, 0.54]], color);
  });
  c.restore();
}

/** Desenha um atleta a partir das articulações: peças ordenadas da mais distante à mais próxima. */
export function drawFigure(pen: Pen, j: Joints, look: Look, cam: V): void {
  const parts: { d: number; f: () => void }[] = [];
  const add = (p: V, f: () => void, bias = 0) => parts.push({ d: p.distanceTo(cam) + bias, f });
  const T = j.torso, F = j.face, H0 = j.pelvis, W = look.build ?? 1;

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
    if (look.pattern && look.accent) kit(pen, j, look.pattern, look.accent, facing > 0 ? 0.11 : -0.11);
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

  // cabeça
  add(j.head, () => {
    const H = (x: number, y: number, z: number) => off(j.head, F, x, y, z);
    const front = cam.clone().sub(j.head).normalize().dot(F[2]);
    const style = HAIR[look.hairStyle], shine = light(look.hair);
    const lock = ([x, y, z, r, tx, ty, tz]: Lock, color: string, k = 1) => pen.blob([[H(x, y, z), r * k], [H(lerp(x, tx, 0.72), lerp(y, ty, 0.72), lerp(z, tz, 0.72)), Math.min(0.013, r * k)]], color);
    pen.blob([[j.neck.clone().addScaledVector(T[1], -0.03), 0.05], [H(0, -0.05, -0.02), 0.046]], dark(look.skin, 0.86));
    const cap = () => { for (const [x, y, z, r] of style.cap) pen.dot(H(x, y, z), r, look.hair); };
    const face = () => {
      for (const s of [-1, 1]) pen.dot(H(s * 0.088, -0.012, -0.005), 0.021, dark(look.skin, 0.9));
      pen.blob([[H(0, 0.02, 0.005), 0.088], [H(0, -0.052, 0.025), 0.062]], look.skin);
    };
    if (front > 0) {
      for (const l of style.crown) lock(l, look.hair);
      cap();
      face();
      if (look.beard) {
        const c = pen.c;
        c.globalAlpha = 0.42;
        pen.blob([[H(-0.062, -0.026, 0.04), 0.01], [H(-0.036, -0.074, 0.045), 0.022], [H(0, -0.086, 0.045), 0.022], [H(0.036, -0.074, 0.045), 0.022], [H(0.062, -0.026, 0.04), 0.01]], look.hair);
        c.globalAlpha = 1;
        pen.blob([[H(-0.036, -0.006, 0.085), 0.03], [H(0.036, -0.006, 0.085), 0.03], [H(0, -0.022, 0.09), 0.022]], look.skin);
      }
      // costeletas fecham o rosto dos lados
      for (const s of [-1, 1]) pen.blob([[H(s * 0.074, 0.074, 0.026), 0.026], [H(s * 0.086, 0.014, 0.014), 0.009]], look.hair);
      if (look.band) pen.blob([[H(-0.08, 0.05, 0.03), 0.0095], [H(0, 0.052, 0.085), 0.0095], [H(0.08, 0.05, 0.03), 0.0095]], look.band);
      pen.blob(style.hairline.map(([x, y, z, r]) => [H(x, y, z), r]), look.hair);
      for (const l of style.fringe) lock(l, look.hair);
      for (const l of style.fringe.filter((_, n) => n % 2)) lock(l, shine, 0.32);
      for (const s of [-1, 1]) {
        if (j.lid) pen.blob([[H(s * 0.021, 0.001, 0.09), 0.0032], [H(s * 0.043, 0.001, 0.088), 0.0032]], '#1d1418');
        else pen.blob([[H(s * 0.032, 0.01, 0.09), 0.0085], [H(s * 0.032, 0, 0.09), 0.0085]], '#1d1418');
        pen.blob([[H(s * 0.02, 0.029, 0.09), 0.005], [H(s * 0.046, 0.031, 0.086), 0.005]], look.brow ?? look.hair);
      }
      if (look.glasses) {
        const c = pen.c, w = pen.at(j.head).s * 0.0065;
        c.strokeStyle = look.glasses; c.lineWidth = Math.max(1, w);
        for (const s of [-1, 1]) {
          const o = pen.at(H(s * 0.034, 0.003, 0.094)), e = pen.at(H(s * 0.06, 0.003, 0.088));
          c.beginPath(); c.ellipse(o.x, o.y, Math.max(1, Math.hypot(e.x - o.x, e.y - o.y)), o.s * 0.023, 0, 0, Math.PI * 2);
          c.fillStyle = 'rgb(255 255 255 / .22)'; c.fill(); c.stroke();
          pen.line(H(s * 0.06, 0.006, 0.088), H(s * 0.088, 0.008, 0.01), 0.0065, look.glasses);
        }
        pen.line(H(-0.01, 0.006, 0.1), H(0.01, 0.006, 0.1), 0.0065, look.glasses);
      }
      pen.blob([[H(-0.017, -0.05, 0.088), 0.0045], [H(0.017, -0.05, 0.088), 0.0045]], dark(look.skin, 0.6));
    } else {
      face();
      for (const l of style.fringe) lock(l, look.hair);
      cap();
      for (const l of style.crown) lock(l, look.hair);
      for (const l of style.nape) lock(l, look.hair);
      for (const l of style.shine) lock(l, shine);
      if (look.band) {
        const back = [-1, -0.75, -0.4, 0, 0.4, 0.75, 1].map((a) => H(Math.sin(a * 1.5) * 0.095, 0.022, -0.035 - Math.cos(a * 1.5) * 0.105));
        for (let n = 1; n < back.length; n++) pen.blob([[back[n - 1], 0.0095], [back[n], 0.0095]], look.band);
      }
    }
  }, -0.03);

  // raquete e mão que segura
  add(j.blade, () => {
    const y = j.grip.clone().negate(), z = j.normal.clone().addScaledVector(y, -j.normal.dot(y)).normalize();
    const x = new THREE.Vector3().crossVectors(y, z);
    const sees = cam.clone().sub(j.blade).dot(z) > 0;
    const rim = (r: number, dz: number) => {
      const pts = [];
      if (look.hex) return HEX.map(([hx, hy]) => pen.at(j.blade.clone().addScaledVector(x, hx * r).addScaledVector(y, hy * r).addScaledVector(z, dz)));
      for (let i = 0; i < 30; i++) { const a = (i * Math.PI) / 15; pts.push(pen.at(j.blade.clone().addScaledVector(x, Math.cos(a) * r * 0.95).addScaledVector(y, Math.sin(a) * r).addScaledVector(z, dz))); }
      return pts;
    };
    const e = sees ? 1 : -1;
    pen.blob([[j.blade.clone().addScaledVector(j.grip, 0.09), 0.016], [j.blade.clone().addScaledVector(j.grip, 0.215), 0.019]], '#b27a43');
    pen.path(rim(0.108, -0.012 * e), dark(WOOD, 0.8));
    pen.path(rim(0.108, 0), WOOD);
    pen.path(rim(0.1, 0.008 * e), sees ? RUBBER : BLACK);
    pen.dot(j.hand[1], 0.045, look.skin);
  }, -0.05);

  parts.sort((a, b) => b.d - a.d);
  for (const p of parts) p.f();
}
