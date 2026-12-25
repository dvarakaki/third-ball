# Tuning and balancing

## Stroke viewer

With the development server running, open `/golpes.html` to see each stroke in five moments, from behind and from the front. The page reloads when you edit `src/render/poses.ts`.

| Query | Effect |
| --- | --- |
| `?g=drive-fh,push-bh` | Shows only these strokes |
| `?g=drive-fh&lento=0.3&h=500` | Plays in slow motion |
| `&quem=felix` | Changes the athlete |
| `?elenco&g=drive-fh` | Shows all ten athletes side by side |

## AI against AI

`tests/balance.test.ts` plays full matches between difficulty levels and reports win rate, rally length and how points end.

```bash
BALANCE=3x2,2x1 npx vitest run tests/balance.test.ts --silent=false --reporter=dot
```

In PowerShell, set the variable first: `$env:BALANCE='3x2,2x1'`.

Adjust strokes in `shots.ts` and `strokes.ts`, and AI profiles in `ai.ts`.
