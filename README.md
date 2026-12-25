<div align="center">

<h1><img src="docs/images/logo.svg" alt="Third Ball" width="420"></h1>

**A flat-style 2D table tennis game played entirely with the mouse, built on a real physics simulation.**

[![CI](https://github.com/dvarakaki/third-ball/actions/workflows/ci.yml/badge.svg)](https://github.com/dvarakaki/third-ball/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/dvarakaki/third-ball?color=ff6b4a)](https://github.com/dvarakaki/third-ball/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-0e574f)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-7-213873)

### [Play now](https://dvarakaki.github.io/third-ball/)

English | [Português](README.pt-BR.md)

<img src="docs/images/rally.gif" alt="A 21-shot rally between two athletes" width="720">

</div>

## Features

- **Mouse only.** The athlete runs to the ball; you choose the timing, power, spin and direction with one gesture.
- **Real ball physics.** Gravity, drag, Magnus effect, spin-aware bounces and racket impact, simulated at 240 Hz.
- **Ten shots.** Drive, loop, smash, flick, chiquita, lob, push, chop, drop shot and block, picked from your gesture and the incoming ball.
- **Forehand, backhand and pivot.** The timing ring tells you which side is coming.
- **Ten athletes.** Each has their own look and playing style, right- or left-handed, shakehand or penhold.
- **Four difficulty levels.** The AI plays under the same rules and physics as you do.
- **No asset files.** Every drawing is vector code and every sound is synthesised.

The interface is in Brazilian Portuguese.

| Athlete selection | Match result |
| --- | --- |
| ![Athlete selection screen](docs/images/menu.png) | ![Match result screen](docs/images/result.png) |

## Getting started

Play in the browser at [dvarakaki.github.io/third-ball](https://dvarakaki.github.io/third-ball/), or run it locally.

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/dvarakaki/third-ball.git
cd third-ball
npm install
npm run dev
```

Then open the address Vite prints in the terminal.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm test` | Runs the physics, rules, animation and AI match tests |
| `npm run typecheck` | Checks types without emitting files |
| `npm run build` | Type-checks and builds to `dist/` |
| `npm run preview` | Serves the production build locally |

## How to play

Click to toss the ball on your serve. In a rally, wait for the ring to close and make a gesture:

| Gesture | Result |
| --- | --- |
| Quick stroke up | Topspin |
| Stroke down | Backspin |
| Pull down, then up | Loads the shot for more power |
| Curved stroke | Bends the ball sideways |
| Move onto the ring and stop | Block |
| Tilt the stroke | Aims left or right |
| Hold the button | Pivot: forehand from the backhand side |

Faster gestures hit harder. <kbd>Esc</kbd> pauses.

The incoming ball decides the final shot:

| Incoming ball | Stroke up | Stroke down |
| --- | --- | --- |
| Normal | Drive, or loop against backspin | Push |
| High | Smash | Smash, or drop shot if gentle |
| Short | Flick (forehand) or chiquita (backhand) | Push, or drop shot if gentle |
| Deep or very fast | Drive or loop, or lob if gentle | Chop |

## Project structure

```
src/
  sim/       pure, deterministic simulation: ball, rules, shots, match and AI
  render/    procedural skeleton, athletes, court and camera
  input/     pointer gestures turned into player intent
  audio/     synthesised sound
  ui/        menus, scoreboard and result screen
  dev/       stroke viewer used while animating
  athletes.ts
  main.ts    game loop
tests/       unit tests and simulated matches
```

Read more in [Architecture](docs/architecture.md) and [Tuning and balancing](docs/balancing.md).

## Roadmap

- [ ] Point replay
- [ ] Training mode
- [ ] Tournaments and progression
- [ ] Online play
- [ ] Desktop build

## Contributing

Bug reports and pull requests are welcome. Start with the [contributing guide](CONTRIBUTING.md).

## Disclaimer

Third Ball is an unofficial fan project. It is not affiliated with, sponsored by or endorsed by any athlete, federation or event. Athlete names appear only to identify the stylised characters, and all uniforms are invented.

## License

The code is available under the [MIT License](LICENSE). The license does not cover the names or likenesses of real people: get permission or rename the characters in `src/athletes.ts` before any commercial use.
