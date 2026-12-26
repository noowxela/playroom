# Agent notes — playroom

Vite + React + React Three Fiber arcade. `npm run dev`, `npm test` (vitest), `npm run build` (`tsc --noEmit && vite build`). Pushes to `main` deploy to GitHub Pages through `.github/workflows/pages.yml`.

## Rules

| Rule | Enforced by |
| --- | --- |
| Pull requests pass the unit tests and the type-checked build. The Pages workflow only runs on pushes to `main`, so PRs were not checked before. | `.github/workflows/ci.yml` (`npm test`, `npm run build`) |
| The Pages build keeps `base: "/playroom/"`, otherwise assets 404 on GitHub Pages. | `.github/workflows/ci.yml` step `GitHub Pages build uses the /playroom/ base` |
| Desk, game and navigation changes are proven in a browser with evidence. | `.cursor/skills/verify-playroom/SKILL.md` |
