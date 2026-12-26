import * as THREE from 'three';
import { clamp } from '../sim/ball';
import { CHANGE_TIME } from '../sim/match';

type XZ = { x: number; z: number };
/** Tempo para pegar ritmo e para parar, e para virar o corpo na saída e na chegada (s). */
const RAMP = 0.7, PIVOT = 0.6;
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Caminhada em volta da mesa até a outra ponta. Tudo no referencial de quem anda: começa em +z olhando
 * para -z e termina em -z olhando para +z. `way` 1 passa pela direita, -1 pela esquerda.
 */
export class Walk {
  private curve: THREE.CatmullRomCurve3;
  private length: number;

  constructor(from: XZ, to: XZ, readonly way: 1 | -1) {
    const pts: [number, number][] = [[1.3, 2.05], [1.62, 1.1], [1.68, 0], [1.62, -1.1], [1.3, -2.05]];
    if (from.x * way > 0.8) pts.shift(); // já está na quina: segue em frente em vez de recuar
    this.curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(from.x, 0, from.z), ...pts.map(([x, z]) => new THREE.Vector3(x * way, 0, z)), new THREE.Vector3(-to.x, 0, -to.z),
    ], false, 'centripetal');
    this.length = this.curve.getLength();
  }

  /** Distância andada em `t`: acelera, segue constante e freia. */
  private gone(t: number): number {
    const T = CHANGE_TIME, v = this.length / (T - RAMP), q = clamp(t, 0, T);
    if (q < RAMP) return (v * q * q) / (2 * RAMP);
    if (q > T - RAMP) return this.length - (v * (T - q) ** 2) / (2 * RAMP);
    return v * (q - RAMP / 2);
  }
  private point(d: number): THREE.Vector3 { return this.curve.getPointAt(clamp(d / this.length, 0, 1)); }
  private course(d: number): number {
    const g = this.curve.getTangentAt(clamp(d / this.length, 0, 1));
    return Math.atan2(-g.x, -g.z);
  }

  /** Posição e para onde o corpo olha: 0 é a mesa na saída, ±π é a mesa na chegada. */
  at(t: number): XZ & { heading: number } {
    const d = this.gone(t), p = this.point(d), turn = this.way * Math.PI;
    const out = smooth(clamp(t / PIVOT, 0, 1)), end = smooth(clamp((t - CHANGE_TIME + PIVOT) / PIVOT, 0, 1));
    const h = this.course(d) * out;
    return { x: p.x, z: p.z, heading: h + (turn - h) * end };
  }
}
