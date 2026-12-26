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

## Rendering (`src/render`)

Only reads simulation state. Three.js is used for vector and camera math; everything is drawn on a 2D canvas.

| Module | Responsibility |
| --- | --- |
| `poses.ts` | Full-body technique: preparation, contact and follow-through of each stroke |
| `rig.ts` | Procedural skeleton: footwork, hips, torso, arm and inverse kinematics |
| `walk.ts` | Path and gait of the players when they change ends |
| `figure.ts`, `hair.ts` | Athletes drawn as flat shapes |
| `racket.ts` | Racket and the hand that holds it |
| `portrait.ts` | Menu portraits and the animated selection figures |
| `scene.ts` | Draws the court, stage, lights, crowd, table and net |
| `venues.ts` | The arenas and tables to choose from: colours, city skylines and menu theme |
| `preview.ts` | Menu previews of an arena and table, drawn with the game's own scene |
| `pen.ts` | Projection and vector primitives |
| `stage.ts` | Camera, ball, trails and guides |

## Design decisions

- **Humans and AI share one interface.** A `Controller` returns an `Intent` on every tick. The AI never alters the physics, and a replay or a remote player would be just another `Controller`.
- **The gesture does not move the racket.** It schedules a complete stroke at the ideal instant, so animations always play in full.
- **Shot = gesture + solver + error.** The gesture sets target, spin and power. The solver finds the trajectory. Poor timing, overstretching or misread spin push the ball off course.
- **The simulation is deterministic.** The same seed and intents produce the same match on the same platform.
- **Changing ends turns the court, not the game.** Player 0 always plays at +z in the simulation. The stage walks both players around the table while the camera follows, then draws the court half a turn around.
- **Events drive feedback.** The match emits `MatchEvent`s; sound, HUD and crowd react to them.
- **Arenas and tables are only paint.** Every choice shares the same court limits, bounce and camera, so they never change how the game plays.
- **Motion is a game setting.** Interface animations follow the in-game "Animações" switch, not `prefers-reduced-motion`.

## Known simplifications

- Players change ends between games, but not at five points in the deciding game.
- There are no volleys, obstruction calls, time-outs or expedite rule.
- The vertical angle of the return is assisted; speed and spin come from the impact.
