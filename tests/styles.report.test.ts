import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { ATHLETES, type AthleteId } from '../src/athletes';
import { AiController, LEVELS } from '../src/sim/ai';
import { Match } from '../src/sim/match';
import { Rng } from '../src/sim/rng';
import { Hand, type Tally, duel } from './helpers';

// Todos contra todos, sob demanda: STYLES=nível,pontos,parte,partes,arquivo npx vitest run tests/styles.report.test.ts
const [level, points, part, parts, file] = (process.env.STYLES ?? '').split(',');
test.runIf(process.env.STYLES)('relatório de estilos', () => {
  const all = Object.values(ATHLETES), out: { a: string; b: string; t: [Tally, Tally] }[] = [];
  let n = 0;
  all.forEach((a, i) => all.forEach((b, j) => { if (i !== j && n++ % +parts === +part) out.push({ a: a.id, b: b.id, t: duel(a, b, +level, +points, 1000 + n) }); }));
  writeFileSync(file, JSON.stringify(out));
}, 300000);

// Mão imprecisa, como a de gente, com cada atleta e contra cada um: SLOPPY=nível,parte,partes,arquivo
const [lvl, sp, sps, sfile] = (process.env.SLOPPY ?? '').split(',');
test.runIf(process.env.SLOPPY)('relatório com mão imprecisa', () => {
  const ids = Object.keys(ATHLETES) as AthleteId[], l = LEVELS[+lvl], out: string[] = [];
  ids.forEach((id, n) => {
    if (n % +sps !== +sp) return;
    for (const role of ['com', 'contra']) {
      let won = 0, pts = 0;
      for (const o of ids.filter((q) => q !== id)) {
        const a = ATHLETES[role === 'com' ? id : o], b = ATHLETES[role === 'com' ? o : id], rng = new Rng(77 + n);
        let hand = new Hand({ vx: 0, vy: 3.5, lag: 0, off: 0 }), plan = -1;
        const me = { update: (m: Match) => {
          const p = m.players[0].plan?.id ?? -2;
          if (p !== plan) { plan = p; hand = new Hand({ vx: rng.gauss() * 1.6, vy: 3.8 + rng.gauss() * 0.8, lag: rng.gauss() * 0.05, off: rng.gauss() * 0.09 }); }
          return hand.update(m);
        } };
        const m = new Match([me, new AiController(l.ai)], [{ speed: 4.2, forgiveness: l.forgiveness, lefty: a.lefty, style: a.style }, { speed: l.speed, forgiveness: 1, lefty: b.lefty, style: b.style, pivot: l.ai.pivot }], { bestOf: 99, seed: 5 + n, firstServer: 0 });
        for (let i = 0; i < 240 * 400 && m.stats.points < 30; i++) {
          m.step();
          for (const e of m.events) if (e.type === 'point') { pts++; if (e.winner === 0) won++; }
          m.events.length = 0;
        }
      }
      out.push(`${role} ${id} ${((100 * won) / pts).toFixed(1)} ${pts}`);
    }
  });
  writeFileSync(sfile, `${out.join('\n')}\n`);
}, 300000);
