# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Play online on GitHub Pages, updated after every change that passes CI
- Overall rating from 0 to 99 for each athlete on the selection screen, with new skill ratings based on their level in December 2026
- Choose the arena and the table: five new arenas modelled on WTT events, with an eight-sided court, LED panels, stage and city skyline, and four new tables. The menu takes the colours of your choice
- Players change ends after each game: they walk around the table and the camera goes with them

### Changed

- Players resemble their real counterparts: each one has his own face, hair, beard or glasses, measured from official portraits
- Hugo Calderano's face, hair and skin tone are redrawn from recent photos
- Kits, skin tones and builds are closer to the real ones, and the collar sits around the neck from any angle
- Players move in and out much more: they drop back when the ball goes up, step back to recover after each stroke and step into the next one
- New logo: the third round letter of the name is the ball, on the menu, the court barriers, the browser tab and the READMEs
- Rackets look like the real thing: straight-cut rubber, wooden shoulders, a flared handle and the index finger behind the blade
- The production build uses relative paths, so it can be served from any folder

### Fixed

- Fringes are no longer cut in a straight line when seen from the height of the hair

## [1.0.0] - 2026-12-25

First public release.

### Added

- Deterministic 240 Hz simulation with drag, Magnus effect, spin-aware bounces and racket impact
- ITTF scoring, lets and rally refereeing, in matches of best of 1, 3, 5 or 7 games
- Mouse gestures for timing, power, spin, curve and aim, with a pivot on button hold
- Ten shots chosen from the gesture and the incoming ball
- Ten athletes with their own look and playing style, including left-handed and penhold players
- AI opponent with four difficulty levels
- Procedural full-body animation for every stroke
- Flat 2D court, crowd, ball trails and timing ring
- Synthesised sound
- Animated athlete selection, scoreboard, pause and result screens
- Settings for the timing ring, interface animations and volume

[Unreleased]: https://github.com/dvarakaki/third-ball/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/dvarakaki/third-ball/releases/tag/v1.0.0
