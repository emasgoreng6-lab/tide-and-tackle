# Tide & Tackle

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/emasgoreng6-lab/tide-and-tackle/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/emasgoreng6-lab/tide-and-tackle/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A one-day fishing cove in a single canvas. Ten casts from dawn to dusk, fourteen
fish to discover, and a reel fight you win with timing, not luck. Every pixel
and every sound is generated in code — no images, no audio files, no libraries,
no network requests.

## How to play

1. **Aim** with the mouse (or ← →). Farther water hides rarer fish.
2. **Cast** — hold mouse / Space to charge, release while the needle is in the
   green zone to land the bobber where you aimed.
3. **Hook** — watch the bobber nibble, then strike the moment the **!** appears.
   A fast strike earns a PERFECT hook and a head start in the fight.
4. **Reel** — hold to reel, release when the fish surges. Keep the tension
   needle in the green: too high snaps the line, too slack shakes the hook.
5. **Spend** your coins in the tackle shop (S) on rod, reel, bait and line
   upgrades, and fill the fish log. Each day ends with a grade from C to S.
6. **Chase the daily quest** — one quest per day (catch Rare+ fish, earn 300
   coins, or find a new species) pays a coin bonus the moment you finish it.
   Landing fish back-to-back builds a **streak**: +10% coins per fish in a
   row, up to +50%, until one gets away.

Keys: Space cast/hook/reel · S shop & log · H help · P pause · M mute ·
R next day on the results screen.

## What's inside

- A living cove that changes with the day: sun arc, drifting clouds, birds,
  layered pine hills, a lighthouse whose beam sweeps at dusk, a cabin with
  chimney smoke, fireflies, god rays, kelp, bubbles and ambient fish.
- 14 original species across Common → Legendary rarity, each drawn from its
  own shape, colours and pattern, with size/weight rolls, trophy catches,
  coin and XP payouts, and a collection log with best sizes.
- Full progression: coins, angler levels, four upgrade tracks, day grades,
  a deterministic daily quest with a coin bonus, and a catch-streak
  multiplier (+10% per consecutive fish, capped at +50%).
- Synthesised WebAudio sound: cast whoosh, splashes, nibble blips, bite ding,
  reel clicks, catch jingle. Screen-reader status line included.

## Run it

```sh
node serve.ts            # serves game/ at http://localhost:8080
node serve.ts --port 9000
```

Hand-in (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Deterministic screenshot states: `?shot=title|reel|catch|results&seed=1`
(see `shots.json`).

## Layout

- `game/index.html` + `game/src/` — the game (ES modules, no build step):
  `config.js` constants/palettes, `species.js` the fish, `world.js` the
  simulation, `render.js` the cove, `panels.js` HUD and panels,
  `audio.js` synth SFX, `shots.js` screenshot states, `main.js` bootstrap.
- `main.ts` — hand-in program; `vendor/makefun-game.ts` — kit library.
- `screenshots/` — 1280×720 captures of the game itself.

MIT licensed — see `LICENSE`.
