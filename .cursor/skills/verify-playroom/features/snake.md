# Play SNAKE

With SNAKE seated, POWER ON plays a boot animation and opens the SNAKE overlay. Arrow keys or WASD steer the snake.

## Sub-features

- Overlay `section[aria-label="SNAKE game"]` with title `SNAKE / 贪吃蛇`.
- Score and Best chips.

## How to get to it (user POV)

On the desk, leave SNAKE plugged in (default) and press POWER ON. Wait for the boot animation.

## Driving it with Playwright

`drive snake` starts SNAKE, reads the title, how-to text and score, presses ArrowUp and ArrowRight, waits, and reads the score again. Screenshots `snake-start.png` and `snake-after-moves.png`.

## Gotchas

- The boot animation takes a few seconds before the overlay appears.
- The score may stay 0 if the snake does not reach food in the wait.
