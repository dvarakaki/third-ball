import * as THREE from 'three';
import { Pen } from './pen';
import { drawArena, drawNet, drawTable, drawTableShadow } from './scene';
import type { Arena, TableLook } from './venues';

/** De onde se vê: a arena inteira, com o palco, ou só a mesa. */
const VIEW = {
  arena: { at: [0, 4.7, 7.9], to: [0, 0.75, -1.8], fov: 44 },
  table: { at: [2.5, 2.05, 3.1], to: [0, 0.42, 0], fov: 31 },
} as const;

/** Pinta a arena com a mesa num canvas do menu, com o mesmo desenho do jogo. */
export function paintVenue(cv: HTMLCanvasElement, view: keyof typeof VIEW, a: Arena, look: TableLook, t = 0): void {
  const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(2, devicePixelRatio);
  if (!w || !h) return;
  if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); }
  const c = cv.getContext('2d')!, pen = new Pen(c), v = VIEW[view];
  const cam = new THREE.PerspectiveCamera(v.fov, w / h, 0.1, 60);
  cam.position.fromArray(v.at);
  cam.lookAt(new THREE.Vector3().fromArray(v.to));
  cam.updateMatrixWorld();
  c.setTransform(k, 0, 0, k, 0, 0);
  c.lineCap = c.lineJoin = 'round';
  pen.look(cam, w, h);
  drawArena(pen, a, t, view === 'arena' ? 0.12 : 0);
  drawTableShadow(pen, a, look);
  drawTable(pen, a, look);
  drawNet(pen, a, look);
}
