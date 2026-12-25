/**
 * Ferramenta de desenvolvimento (fora do build): cada golpe em cinco momentos, de costas e de frente.
 * Abra /golpes.html; `?g=drive-fh,push-bh` filtra e `?lento=0.3` anima em câmera lenta.
 */
import * as THREE from 'three';
import { ATHLETES, type AthleteId } from '../athletes';
import { drawFigure } from '../render/figure';
import { Pen } from '../render/pen';
import { Rig } from '../render/rig';
import { sample } from './sample';

const q = new URLSearchParams(location.search);
const ALL = ['drive-fh', 'drive-bh', 'push-fh', 'push-bh', 'loop-fh', 'loop-bh', 'smash-fh', 'smash-bh', 'flick-fh', 'chiquita-bh', 'chop-fh', 'chop-bh', 'lob-fh', 'lob-bh', 'drop-fh', 'drop-bh', 'block-fh', 'block-bh', 'saque-fh'];
const MOMENTS: [string, number][] = [['armação', -0.15], ['desce', -0.05], ['contato', 0], ['sobe', 0.08], ['final', 0.27]];
const list = (q.get('g') ?? ALL.join(',')).split(','), slow = Number(q.get('lento') ?? 0);
const cols = Number(q.get('col') ?? 1), W = innerWidth / cols, cw = W / (slow ? 2 : 10), H = Number(q.get('h') ?? 190);
document.body.style.cssText = `display:grid;grid-template-columns:repeat(${cols},1fr)`;

// ?quem=felix escolhe o atleta; ?elenco mostra todos na mesma pose
const who = (id: string | null) => ATHLETES[(id && id in ATHLETES ? id : 'hugo') as AthleteId];
const cast = q.has('elenco') ? Object.values(ATHLETES) : [who(q.get('quem'))];
const cam = (x: number, y: number, z: number) => {
  const c = new THREE.PerspectiveCamera(slow ? 24 : 30, cw / H, 0.1, 50);
  c.position.set(x, y, z);
  c.lookAt(0, 0.82, 1.75);
  c.updateMatrixWorld();
  return c;
};
const BACK = cam(0, 3.0, 7.2), FRONT = cam(-2.9, 1.7, -2.4);

for (const id of list) for (const { look, lefty, penhold, name } of cast) {
  const [shot, hand] = id.split('-') as [string, 'fh' | 'bh'];
  const row = document.body.appendChild(document.createElement('div'));
  row.className = 'row';
  const cv = row.appendChild(document.createElement('canvas'));
  cv.width = W * 2; cv.height = H * 2; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  row.insertAdjacentHTML('beforeend', `<b>${q.has('elenco') ? name : `${shot} ${hand}`}</b>`);
  const c = cv.getContext('2d')!, pen = new Pen(c);
  const paint = (rig: Rig, ball: THREE.Vector3Like, view: THREE.PerspectiveCamera, i: number) => {
    c.save();
    c.setTransform(2, 0, 0, 2, i * cw * 2, 0);
    c.beginPath(); c.rect(0, 0, cw, H); c.clip();
    c.fillStyle = i % 2 ? '#1c7f72' : '#1f8c7d'; c.fillRect(0, 0, cw, H);
    pen.look(view, cw, H);
    const j = rig.joints;
    pen.disc(j.hips.x, 0, (j.ankle[0].z + j.ankle[1].z) / 2, 0.5, 0.27, 'rgb(11 43 49 / .3)');
    if (view === FRONT) pen.dot(ball, 0.03, '#fff', 2);
    drawFigure(pen, j, look, view.position);
    if (view === BACK) pen.dot(ball, 0.03, '#fff', 2);
    c.restore();
  };
  if (slow) {
    let t = 9, s = sample(shot, hand, 0.8, lefty), rig = new Rig(0, lefty, penhold), last = performance.now();
    const loop = (now: number) => {
      const dt = (Math.min(50, now - last) / 1000) * slow;
      last = now;
      if ((t += dt) > 0.75) { t = -0.8; rig = new Rig(0, lefty, penhold); s = sample(shot, hand, 0.8, lefty); }
      s.at(t);
      rig.update(s.match, dt);
      paint(rig, s.match.ball.p, BACK, 0); paint(rig, s.match.ball.p, FRONT, 1);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  } else {
    const rig = new Rig(0, lefty, penhold), s = sample(shot, hand, 0.8, lefty);
    let next = 0;
    for (let i = -0.9 * 240; next < MOMENTS.length; i++) {
      s.at(i / 240);
      rig.update(s.match, 1 / 240);
      if (i / 240 >= MOMENTS[next][1] - 1e-6) { paint(rig, s.match.ball.p, BACK, next); paint(rig, s.match.ball.p, FRONT, next + 5); next++; }
    }
  }
}
