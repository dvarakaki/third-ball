import { test } from 'vitest';
import { playMatch } from './helpers';

// Relatório de balanceamento, sob demanda: BALANCE=2x1 npx vitest run tests/balance.test.ts
const pairs = (process.env.BALANCE ?? '').split(',').map((p) => p.split('x').map(Number));
test.runIf(process.env.BALANCE)('relatório de balanceamento', () => {
  for (const [a, b] of pairs) {
    const t0 = performance.now();
    const N = 5;
    let w = 0, ra = 0, sp = 0, lets = 0, pts = 0;
    const rs: Record<string, number> = {};
    for (let s = 0; s < N; s++) {
      const r = playMatch(a, b, 50 + s, 400);
      w += r.m.score.winner === 0 ? 1 : 0;
      ra += r.avgRally / N; sp += (r.avgSpeed * 3.6) / N; lets += r.lets; pts += r.m.stats.points;
      for (const k in r.reasons) rs[k] = (rs[k] ?? 0) + r.reasons[k];
    }
    console.log(`${a}x${b} A ${w}/${N} rali ${ra.toFixed(1)} ${sp.toFixed(0)}km/h lets ${lets}/${pts} ${JSON.stringify(rs)} [${(performance.now() - t0).toFixed(0)}ms]`);
  }
}, 120000);
