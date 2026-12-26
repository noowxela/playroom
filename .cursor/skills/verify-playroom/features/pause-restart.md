# Pause and Restart

Each game overlay has Pause/Resume and Restart buttons. P or Space toggles pause. Restart resets the score to 0.

## Sub-features

- Pause button label switches between Pause and Resume.
- "Paused" is drawn on the playfield.
- Restart sets Score 0 and unpauses.

## How to get to it (user POV)

Start any game, then use the buttons at the top right, or press P.

## Driving it with Playwright

`drive pause-restart` starts BLOCKS, clicks Pause, clicks an empty corner and presses P, drops a piece with ArrowDown, then clicks Restart. Pass: Pause → Resume → Pause, and Score 0 after Restart.

## Gotchas

- The P / Space shortcut is ignored while a button has focus (`e.target.closest("button")`). After clicking Pause, click somewhere else before pressing P.
