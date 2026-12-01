# Sunpatch Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/bright-sparrow-21-7895/gardening-game-20261202/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/bright-sparrow-21-7895/gardening-game-20261202/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An original little gardening game for make.fun's **best gardening game**
bounty: sow seeds, keep the soil damp, and harvest at the right moment —
because a pumpkin picked in autumn pays better than one rushed in spring.

## How to play

Open `game/index.html` from any static server (or run `node serve.ts` and
visit http://localhost:8080). It plays in desktop Chrome with keyboard and
mouse, and it makes no network request at all.

- **Plant:** pick a seed on the shelf (keys `1`–`5`, or click a row), then
  click an empty bed. Each crop takes a different number of days.
- **Water:** take the can (`W`) and click a bed. Wet soil grows; dry soil
  barely creeps. Rain does the watering for you.
- **Harvest:** take the basket (`H`) and click a ripe crop — or just click
  any crop marked RIPE. It sells at once; a harvest in the crop's best
  season earns a bonus.
- **End the day:** press `N` (or the button). Crops grow overnight, the
  season turns every seven days, and the calendar at the top keeps track.
  A dry bed warns you in the morning report, so nothing withers silently.

Five crops, four seasons, three beds: radishes are quick, pumpkins are the
long game, and the choice between planting now and waiting for the right
season is the whole puzzle.

## Screenshots

Four staged scenes, all real renders of the game (`?shot=1..4`): spring
sowing, high summer, autumn pumpkins, and a full harvest basket. The cover
is `screenshots/1-spring.jpg`.

## Layout

- `game/` — the game itself: `index.html` plus the modules under `src/`
  (`config.js` tuning, `state.js` rules, `render.js` drawing, `input.js`
  controls, `shots.js` staged screenshot scenes, `main.js` boot).
- `screenshots/` — four real renders of the game, taken in headless Chrome
  with `node take-shots.mjs`.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun
  library (`vendor/makefun-game.ts`, unchanged from the kit).
- `serve.ts` — a tiny static server for local play and screenshots.

## Check it locally

```sh
node take-shots.mjs            # re-take the four screenshots
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

## License

MIT — see [LICENSE](LICENSE).
