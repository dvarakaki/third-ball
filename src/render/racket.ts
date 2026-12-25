import * as THREE from 'three';
import type { Pen } from './pen';
import type { Joints } from './rig';

type V = THREE.Vector3;
const RED = '#f0443a', BLACK = '#17151d', WOOD = '#e2b478', EDGE = '#b59060', GRIP = '#b27a43';

/** Contorno da raquete hexagonal, topo reto (x, y para a ponta), em raios. */
const HEX = [[-0.52, 1.02], [0.52, 1.02], [1.04, 0.08], [0.6, -0.98], [-0.6, -0.98], [-1.04, 0.08]];

/** Raquete com a mão que a segura. */
export function drawRacket(pen: Pen, j: Joints, hex: boolean, skin: string, cam: V): void {
  const y = j.grip.clone().negate(), z = j.normal.clone().addScaledVector(y, -j.normal.dot(y)).normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  const sees = cam.clone().sub(j.blade).dot(z) > 0, e = sees ? 1 : -1;
  const at = (px: number, py: number, pz: number) => j.blade.clone().addScaledVector(x, px).addScaledVector(y, py).addScaledVector(z, pz * e);
  const rim = (r: number, dz: number) => {
    if (hex) return HEX.map(([hx, hy]) => pen.at(at(hx * r, hy * r, dz)));
    return Array.from({ length: 30 }, (_, i) => { const a = (i * Math.PI) / 15; return pen.at(at(Math.cos(a) * r * 0.95, Math.sin(a) * r, dz)); });
  };

  pen.blob([[at(0, -0.09, 0), 0.016], [at(0, -0.215, 0), 0.019]], GRIP);
  pen.path(rim(0.108, -0.012), EDGE);
  pen.path(rim(0.108, 0), WOOD);
  pen.path(rim(0.1, 0.008), sees ? RED : BLACK);
  pen.dot(j.hand[1], 0.045, skin);
}
