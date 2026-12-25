<div align="center">

# Third Ball

**A flat-style 2D table tennis game played entirely with the mouse, built on a real physics simulation.**

[![License: MIT](https://img.shields.io/badge/license-MIT-0e574f)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-7-213873)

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
