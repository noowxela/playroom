---
name: verify-playroom
description: Verify the playroom 3D arcade (Vite + React Three Fiber) in headless Chrome. Use after changing the desk, carts, power-on flow, or the Snake, Breakout and Blocks games.
---

# Verify playroom

playroom is a Vite + React + React Three Fiber arcade. The desk shows a TV and three carts (SNAKE, BREAKOUT, BLOCKS). Plug a cart, press POWER ON, and the game opens in an overlay with Score, Best, Pause and Restart. `← Desk` or Escape returns to the desk.

All commands run from the repo root. Helper: `node .cursor/skills/verify-playroom/scripts/verify.mjs <launch|doctor|drive <feature>|cleanup>`.

Needs: Node 24, `npm ci` once, Google Chrome, Playwright (`PLAYWRIGHT=/workspace/verify-tools/node_modules/playwright/index.mjs`).

## Launch

```bash
node .cursor/skills/verify-playroom/scripts/verify.mjs launch
```

Runs `npm run build` (`tsc --noEmit && vite build`), then `vite preview` on `127.0.0.1:4400` (override with `PORT`). Pid and logs are in `/tmp/verify-playroom-run/`.

## Doctor

```bash
node .cursor/skills/verify-playroom/scripts/verify.mjs doctor
```

Checks `GET /` is 200, the three cart buttons and the 3D canvas render, and prints the slot callout, failed requests and console errors.

## Drive

```bash
node .cursor/skills/verify-playroom/scripts/verify.mjs drive desk
node .cursor/skills/verify-playroom/scripts/verify.mjs drive snake
node .cursor/skills/verify-playroom/scripts/verify.mjs drive pause-restart
node .cursor/skills/verify-playroom/scripts/verify.mjs drive back
node .cursor/skills/verify-playroom/scripts/verify.mjs drive checks
```

`checks` runs `npm test` and `npm run build`. See `features/README.md`.

## Evidence

`/tmp/verify-playroom-evidence/`: screenshots (`desk-*.png`, `snake-*.png`, `blocks-paused.png`, `back-desk.png`, `doctor-desk.png`) and `<feature>.json` with the observed UI text.

## Cleanup

```bash
node .cursor/skills/verify-playroom/scripts/verify.mjs cleanup
```

Stops the preview server, deletes `/tmp/verify-playroom-run`, and reports whether port 4400 is free and which evidence files remain.

## Helpers

- `scripts/verify.mjs`: the commands above.

## Notes

- Headless Chrome renders WebGL through SwiftShader (`--use-angle=swiftshader`).
- Button labels are uppercased by CSS, so compare text case-insensitively.
- Game titles in `aria-label` are uppercase (`SNAKE game`).
