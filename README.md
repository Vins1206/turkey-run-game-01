# Gobble Getaway — A Turkey's Great Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![make.fun rank](https://make.fun/badge/turkey-run-game-01/Vins1206/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![make.fun reward](https://make.fun/badge/turkey-run-game-01/Vins1206/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming, and one turkey refuses to be dinner. **Gobble Getaway** is a complete, original, offline browser game for [make.fun's turkey-run-game-01 bounty](https://make.fun/bounty/turkey-run-game-01): outrun the farmer from the farmyard, through the barn, past the kitchen oven, and reach Freedom Woods.

## How to play

Serve `game/` with any static server, then open it in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no assets to download — every sprite is drawn on canvas and every sound is synthesized live with WebAudio.

| Control | What it does |
| --- | --- |
| `Space` / click | Jump |
| `Shift` / right-click | Dash (with a cooldown meter) |
| `Down` | Hide in a haystack — the farmer loses the trail |
| `Right` | Sprint, `Left` | Brake |
| `P` | Pause, `M` | Sound on/off |
| `Enter` | Start / run again |

## The escape

- **The farmer chases you.** He runs, shouts, and throws carving knives when he gets close. Trip on a fence and he gains on you; let him touch you and you lose a life.
- **Three stages, growing harder:** the open **Farmyard**, the cluttered **Barn**, then **The Kitchen**, where the oven's flame jets cycle on and off — jump the oven, never stand in the flame.
- **Dodge or hide:** jump fences, hay bales and rolling pumpkins, dash past danger, or duck into a haystack and let the farmer search the wrong place.
- **Score:** distance plus corn (+50) and golden feathers (+200, and your dash recharges). Three lives. Reach 900 m and you escape.
- **Screens:** title screen with the turkey and the farmer, a live HUD (score, distance, lives, zone, dash meter, farmer alarm), and caught / escaped end screens with a restart.

## Files

- `game/index.html` + `game/src/` — the game, split by job: `config.js` (tuning), `world.js` (simulation + farmer AI), `render.js` (all canvas art + HUD + screens), `input.js`, `audio.js` (synthesized sounds), `random.js`, `shots.js` (deterministic screenshot scenes), `main.js` (loop + screen flow).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with `vendor/makefun-game.ts`.
- `screenshots/` — real renders of the game's own code: title, farmyard chase, kitchen oven run, and the caught end screen.
- `shots.json` — the `?shot=` scenes behind the screenshots.

## License

MIT — see [LICENSE](LICENSE).
