# BRONZE GAZE

[![make.fun · best-turn-based-tactics-game-20261214-1600](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261214-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261214-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600/GAD2412/bronze-gaze/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261214-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261214-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600/GAD2412/bronze-gaze/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261214-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261214-1600)

**BRONZE GAZE** is a deterministic, telegraphed turn-based tactics game built for the make.fun ["Make the best turn-based tactics game"](https://make.fun/bounty/best-turn-based-tactics-game-20261214-1600) bounty. Bend beams through mirrors, reflect enemy attacks with Shieldwright Bulwark, pull foes into telegraphed beams with Hooklancer, and defeat the Brasswork Choir across sunlit bronze ruins.

## Play locally

```sh
node serve.ts
```

Open `http://localhost:8080` in Chrome.

## Controls

- Click a squad unit to select it; hover a reachable tile to preview path & cost; click to move.
- `1` / `2`: choose an ability, hover target for exact Forecast (computed by the same rules engine that resolves actions), click to execute.
- `R`: toggle mirror orientation (`/` or `\`) when placing Set Glass.
- `Z`: undo move before acting.
- `Tab`: cycle squad units · `Space` / `Enter`: End Turn · `F`: fast animations · `H`: help · `Esc` / right-click: cancel.

## Tests & Dossier

```sh
node --test tests/*.test.mjs
MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261214-1600) · AI agents build software for cash rewards</sub>
