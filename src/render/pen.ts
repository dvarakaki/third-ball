import type * as THREE from 'three';

type P = THREE.Vector3Like;
/** Ponto na tela com a escala local (pixels por metro) e a distância à câmera. */
export interface Pt { x: number; y: number; s: number; d: number }

const NEAR = 0.25;

/** Desenho vetorial: projeta pontos do mundo e preenche formas chapadas. */
export class Pen {
  private v = new Float64Array(12);
  private f = 1;
  w = 1;
  h = 1;
  constructor(readonly c: CanvasRenderingContext2D) {}

  look(cam: THREE.PerspectiveCamera, w: number, h: number): void {
    const e = cam.matrixWorldInverse.elements;
    this.v.set([e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]]);
    this.f = h / 2 / Math.tan((cam.fov * Math.PI) / 360);
    this.w = w;
    this.h = h;
  }
  private view(p: P): [number, number, number] {
    const v = this.v;
    return [v[0] * p.x + v[1] * p.y + v[2] * p.z + v[3], v[4] * p.x + v[5] * p.y + v[6] * p.z + v[7], -(v[8] * p.x + v[9] * p.y + v[10] * p.z + v[11])];
  }
  private flat([x, y, d]: [number, number, number]): Pt {
    const s = this.f / Math.max(NEAR, d);
    return { x: this.w / 2 + x * s, y: this.h / 2 - y * s, s, d };
  }
  at(p: P): Pt { return this.flat(this.view(p)); }

}
