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

## Playing styles

Each athlete in `src/athletes.ts` has an overall, five skill ratings and a set of preferences, with fields defined in `src/sim/style.ts`.

- **Overall** (0 to 99) is only shown on the menu. The simulation does not read it.
- **Skill ratings** (0 to 99) are forehand, backhand, spin, control and footwork. The menu bars show them, starting at 75, and they affect both the player and the AI. A rating of 90 is neutral and each point is worth 1%, so a 99 forehand swings 9% faster.
- **Preferences** set how the athlete plays. Curve and distance from the table affect both the player and the AI. Aggression, pivot, flick, touch, defence and serve only affect the AI.

`tests/skills.test.ts` checks that a higher overall comes with a higher average of the five ratings. With the current ratings, AI against AI on the third level, athletes win between 44% and 56% of the points against the rest of the roster.

Two reports write their results to a file and can be split into parts that run at the same time:

```bash
# every athlete against every other: level, points, part, parts, file
STYLES=2,24,0,1,all.json npx vitest run tests/styles.report.test.ts

# an imprecise human hand with and against each athlete: level, part, parts, file
SLOPPY=2,0,1,hand.txt npx vitest run tests/styles.report.test.ts
```
