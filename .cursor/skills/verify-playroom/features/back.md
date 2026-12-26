# Back to the desk

`← Desk` in the game overlay, or Escape, returns to the desk through an exit animation. A second Escape skips the animation.

## Sub-features

- `← Desk` button.
- Escape once: exit animation. Escape twice: skip.

## How to get to it (user POV)

While playing, click `← Desk` at the top left or press Escape.

## Driving it with Playwright

`drive back` starts BREAKOUT, clicks `← Desk`, waits for POWER ON; starts BREAKOUT again, presses Escape twice, waits for POWER ON. Pass: the desk bar is visible both times.

## Gotchas

- The exit animation delays the desk; wait for POWER ON rather than a fixed short delay.
