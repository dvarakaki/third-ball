# Contributing

Thanks for your interest in Third Ball.

## Setup

```bash
npm install
npm run dev
```

## Before opening a pull request

1. Create a branch from `main`.
2. Keep each commit to one logical change.
3. Run `npm run build` and `npm test`.
4. Add or update tests when you change the simulation.
5. Include a screenshot or a short recording for visual changes.

## Commit messages

This project follows [Conventional Commits](https://www.conventionalcommits.org): `type(scope): summary`, in English and in the imperative mood.

- **Types:** `feat`, `fix`, `perf`, `refactor`, `test`, `docs`, `build`, `ci`, `chore`
- **Scopes:** `sim`, `ai`, `render`, `athletes`, `input`, `audio`, `ui`, `dev`

```
feat(ai): add a serve-and-attack pattern
fix(sim): count net cords on serve as lets
```

## Guidelines

- `src/sim` stays pure: no DOM, canvas, audio or `Math.random`. Use the seeded `Rng`.
- Rendering reads the simulation and never changes it.
- Code comments and interface text are in Brazilian Portuguese; commits and documentation are in English.

## Versioning

Releases follow [Semantic Versioning](https://semver.org) and are listed in the [changelog](CHANGELOG.md).
