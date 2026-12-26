# Desk: plug and unplug carts

The desk has one button per cart. Clicking a cart plugs it in; clicking the seated cart unplugs it. POWER ON is disabled while no cart is seated. SNAKE is seated by default.

## Sub-features

- Cart label shows `Plug in` or `Unplug`.
- Slot callout shows `Slot · <game> seated` or `Slot · empty`.
- POWER ON disabled when the slot is empty.

## How to get to it (user POV)

Open the site. The desk is the first screen. Use the cart buttons along the bottom.

## Driving it with Playwright

`drive desk` reads the cart labels, slot callout and POWER ON state; clicks SNAKE (unplug); reads again; clicks BREAKOUT; reads again. Pass: POWER ON disabled after unplugging, slot shows BREAKOUT after plugging it.

## Gotchas

- Hardware models load first; wait for POWER ON to appear.
- Labels are uppercased by CSS.
