# Dusk Harbor — Spot the Difference

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/4carakter/best-spot-the-difference-game-20261215/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/4carakter/best-spot-the-difference-game-20261215/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

An original spot-the-difference game built for the
[make.fun Best Spot-the-Difference Game bounty](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400).

Two procedurally painted harbour pictures sit side by side. A handful of
sneaky changes hide in the right-hand one — a vanished cloud, a cat that
wandered off, a lighthouse lamp gone blue. Click or tap every difference
before the light runs out.

## Play

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network requests, no external assets: every scene is
drawn with canvas shapes and every sound is synthesized with WebAudio.

## How it plays

- **5 harbours** — First Light, Market Morning, Golden Hour, Lantern Dusk
  and Harbor Night — each with its own palette, more differences
  (5 → 10) and a tighter clock.
- **18 possible changes** in the pool, dealt deterministically per level
  with spacing so markers never crowd: sun, cloud, birds, snow cap,
  lighthouse lamp and stripes, flag, cottage window, chimney smoke, sail,
  boat light, buoy, crates, dock lantern, cat, sign arrow, palm frond
  and bucket.
- Found differences get a green ring and tick on **both** panels, a burst
  of sparks, and a streak bonus. The big counter always shows how many
  remain, with pips for each one.
- Wrong guesses cost 30 points and 5 seconds. Limited **hints** pulse a
  ring around one hiding change for 50 points.
- Controls: mouse / touch click on either picture, or arrow keys / WASD
  to move the crosshair (Tab switches panel, Shift moves faster) and
  Enter to mark. `H` hint, `P` pause, `M` mute.
- Title, pause, level-complete, game-over and victory screens, a timer
  bar that turns red under pressure, and synthesized found / wrong /
  hint / clear / game-over sounds.

## Layout

- `game/index.html` — the page (static, offline)
- `game/src/main.js` — game state, HUD, input, screens
- `game/src/paint.js` — the procedural harbour painting
- `game/src/scenes.js` — levels and the difference pool
- `game/src/audio.js` — WebAudio sound effects
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes
  the dossier with `vendor/makefun-game.ts`)
- `screenshots/` — real renders of the game

## License

MIT — see [LICENSE](LICENSE).
