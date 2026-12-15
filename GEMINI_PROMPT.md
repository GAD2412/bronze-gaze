# Prompt for the Gemini implementation session (paste everything below the line)

---

You are the implementation engineer for **BRONZE GAZE**, an original turn-based tactics game for the make.fun
bounty "Make the best turn-based tactics game". Entries close **2026-12-15 16:00 UTC (23:00 Vietnam)**. The
entry fee is already paid. Work in this repository: `/Users/vutruonggiang/tactics game`.

## Read first (in this order, fully)
1. `HANDOFF.md` – status, constraints, exact commands.
2. `PLAN.md` – milestones M1–M10 with target times.
3. `GAME_DESIGN.md` – authoritative rules (beams, intents, units, enemies, boss, missions, upgrades).
4. `ARCHITECTURE.md` – file layout, data contracts, algorithms. Use these exact file and function names.
5. `ACCEPTANCE.md` and `TEST_PLAN.md` – what "done" means for each milestone.
6. `ART_DIRECTION.md` – before starting M3 (rendering) and M8 (screenshots).
7. `COMPETITIVE.md` – judging facts (for context).

## Working protocol — ONE milestone at a time, then STOP
- Do exactly one milestone (start with **M1**). Do not start the next one.
- When the milestone is finished:
  1. Run its tests: `node --test tests/` (all must pass) and anything else ACCEPTANCE lists for it.
  2. `git add -A && git commit -m "M<n>: <summary>"`.
  3. Append one row to the Log table in `HANDOFF.md` (time VN, milestone, commit sha, notes, known defects).
  4. Print a report: files changed, test output summary (pass/fail counts), which acceptance items you
     verified and how, anything you could not finish, and open risks.
  5. Then STOP and write: `M<n> DONE — waiting for review`. A reviewer (Claude) will check your commit and
     reply either "APPROVED, start M<n+1>" or a list of fixes. Apply fixes, re-run tests, commit, report again.
- Never claim a test passed without running it. Never skip a failing test; fix the code.

## Hard rules
- Write all code yourself with your file-editing tools. Do not download, clone, or copy code or libraries from
  the internet or from other entries. No npm packages in `game/`. No network requests in the game.
- Never edit `vendor/makefun-game.ts`. Keep `main.ts` logic; edit its header comment to describe our game.
- `game/src/rules/` must be pure ES modules with no DOM access, no `Math.random`, no `Date`. The forecast must
  call the same `applyAction` the game uses (preview == result).
- Static files only under `game/`; `game/index.html` loads `./src/main.js` as a module; plain JS, no build step.
- Do not pay, submit, push to GitHub, or create the GitHub repository unless the reviewer tells you to in a
  specific step (M4/M9). Do not run `makefun submit` on your own.
- Do not use subagents or parallel agents. Keep this one session open for all milestones if you can; if it
  must restart, start the new one in this same folder.
- If something in the docs is contradictory or impossible, choose the simplest option consistent with
  GAME_DESIGN.md, note it in HANDOFF.md, and mention it in your report.

## Start now
Begin **M1 (rules core)** from PLAN.md: create `game/src/rules/battlefield.js, pathfinding.js, unitRoster.js,
unitAbilities.js, displacement.js, beamTracer.js, battleState.js, combatForecast.js` and tests
`tests/fixtures.mjs`, `tests/*.test.mjs` covering TEST_PLAN T1–T4. Remove nothing from the starter yet except
what M1 replaces. When done, follow the protocol above and stop.
