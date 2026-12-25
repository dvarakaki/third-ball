# Architecture

Third Ball is split into a pure simulation and the layers that observe it. The simulation knows nothing about the DOM, the canvas or sound.

```
input ──Intent──▶ sim ──state, MatchEvent──▶ render, audio, ui
AI ─────Intent──▶
```

## Simulation (`src/sim`)

Runs at a fixed 240 Hz step.

| Module | Responsibility |
| --- | --- |
| `ball.ts` | Flight (gravity, drag, Magnus), bounce with friction and spin, net, floor |
| `solver.ts` | Finds the launch velocity that reaches a target under the real physics |
| `strokes.ts` | Stroke parameters and the effect of incoming spin |
| `shots.ts` | Shot repertoire: selection, racket motion and target |
| `impact.ts` | Ball and racket collision: outgoing velocity and spin |
| `rules.ts` | ITTF scoring and rally referee |
| `match.ts` | Match phases, movement, timing window and contact |
| `ai.ts` | AI controller and difficulty levels |
| `style.ts` | The numbers that define each athlete's playing style |
