import * as THREE from 'three';
import { hull, type Pen } from './pen';
import type { Joints } from './rig';

type V = THREE.Vector3;
type Outline = [number, number][];
const RED = '#f0443a', BLACK = '#17151d', WOOD = '#e2b478', EDGE = '#b98a52', GRIP = '#a8683a', INLAY = '#f0d3a0';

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

/** Cabo: de onde sai da lâmina até a base, mais larga (distância do centro da lâmina e meia largura, em m). */
const NECK = [0.122, 0.0185], BUTT = [0.243, 0.0245], THICK = 0.011;

/** Raquete com a mão que a segura. */
export function drawRacket(pen: Pen, j: Joints, hex: boolean, skin: string, cam: V): void {
  const y = j.grip.clone().negate(), z = j.normal.clone().addScaledVector(y, -j.normal.dot(y)).normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  const sees = cam.clone().sub(j.blade).dot(z) > 0, e = sees ? 1 : -1;
  const at = (px: number, py: number, pz: number) => j.blade.clone().addScaledVector(x, px).addScaledVector(y, py).addScaledVector(z, pz * e);
  const px = pen.at(j.blade).s, c = pen.c;
  /** Camada chapada; o traço da mesma cor dá espessura quando a raquete está de perfil. */
  const layer = (half: Outline, k: number, dz: number, color: string) => {
    pen.path(mirror(half).map(([a, b]) => pen.at(at(a * R * k, b * R * k, dz))), color);
    c.strokeStyle = color;
    c.lineWidth = 0.006 * px;
    c.lineJoin = 'round';
    c.stroke();
  };
  const rubber = hex ? HEX : OVAL, blade = [...rubber, ...SHOULDER];

  /** O indicador se apoia no lado preto, ao longo da base da borracha: visto do lado vermelho, fica atrás da raquete. */
  const finger = () => pen.blob([[at(0.012, -0.128, -0.016 * e), 0.016], [at(0.052, -0.082, -0.014 * e), 0.0115]], skin);

  if (sees) finger();
  layer(rubber, 0.96, -0.009, sees ? BLACK : RED);
  layer(blade, 0.98, -0.003, EDGE);
  layer(blade, 0.98, 0.002, WOOD);
  layer(rubber, 0.92, 0.008, sees ? RED : BLACK);

  const box = [NECK, BUTT].flatMap(([d, w]) => [-1, 1].flatMap((s) => [-1, 1].map((t) => pen.at(at(s * w, -d, t * THICK)))));
  pen.path(hull(box), GRIP);
  pen.path([[-0.006, NECK[0]], [0.006, NECK[0]], [0.008, BUTT[0]], [-0.008, BUTT[0]]].map(([a, d]) => pen.at(at(a, -d, THICK))), INLAY);

  if (!sees) finger();
  pen.dot(j.hand[1], 0.043, skin);
}
