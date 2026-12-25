import * as THREE from 'three';
import type { Pen } from './pen';
import type { Joints } from './rig';

type V = THREE.Vector3;
type Outline = [number, number][];
const RED = '#f0443a', BLACK = '#17151d', WOOD = '#e2b478', EDGE = '#b59060', GRIP = '#b27a43';

/** Raio da lâmina (m). Os contornos abaixo são em raios: x para o lado, y para a ponta. */
const R = 0.108;
/** Altura em que a borracha é cortada reta, deixando a madeira à mostra perto do cabo. */
const CUT = -0.8;
const mirror = (half: Outline): Outline => [...half, ...half.map(([x, y]): [number, number] => [-x, y]).reverse()];

/** Metade direita da lâmina, da ponta até o corte da borracha. */
const OVAL: Outline = Array.from({ length: 19 }, (_, i) => {
  const a = Math.PI / 2 - (i / 18) * (Math.PI / 2 + Math.asin(-CUT));
  return [Math.cos(a) * 0.97, Math.sin(a)];
});
/** Lâmina hexagonal: topo reto, mais larga no meio. */
const HEX: Outline = [[0.52, 1.02], [1.04, 0.08], [0.66, CUT]];
/** Ombros: a madeira afina em curva até a largura do cabo. */
const SHOULDER: Outline = [[0.44, -0.93], [0.31, -1.03], [0.225, -1.13], [0.2, -1.26]];

/** Raquete com a mão que a segura. */
export function drawRacket(pen: Pen, j: Joints, hex: boolean, skin: string, cam: V): void {
  const y = j.grip.clone().negate(), z = j.normal.clone().addScaledVector(y, -j.normal.dot(y)).normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  const sees = cam.clone().sub(j.blade).dot(z) > 0, e = sees ? 1 : -1;
  const at = (px: number, py: number, pz: number) => j.blade.clone().addScaledVector(x, px).addScaledVector(y, py).addScaledVector(z, pz * e);
  /** Camada chapada. */
  const layer = (half: Outline, k: number, dz: number, color: string) => pen.path(mirror(half).map(([a, b]) => pen.at(at(a * R * k, b * R * k, dz))), color);
  const rubber = hex ? HEX : OVAL, blade = [...rubber, ...SHOULDER];

  pen.blob([[at(0, -0.09, 0), 0.016], [at(0, -0.215, 0), 0.019]], GRIP);
  layer(blade, 1, -0.012, EDGE);
  layer(blade, 1, 0, WOOD);
  layer(rubber, 0.926, 0.008, sees ? RED : BLACK);
  pen.dot(j.hand[1], 0.045, skin);
}
