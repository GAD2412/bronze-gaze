# BRONZE GAZE — Test Plan

Runner: `node --test tests/` (Node 22, no deps). Tests import `../game/src/rules/*.js`. Fixtures are tiny ASCII
boards built with a helper `boardFrom(['..#', '/..'], units)` in `tests/fixtures.mjs`.

## Unit / rules
- T1 Pathfinding: reachable set on open board = diamond of radius MOV; rubble/terrace costs; cannot pass
  enemies; can pass allies, cannot end on them; fliers cross chasm; path cost matches; bridge removal updates
  reachability.
- T2 Displacement: push into floor/edge/pillar/unit/mirror/chasm/bridge; collision damage both sides; pull stops
  at blocker; Long Bash 2-tile push stops at first blocker; Golem armor does not reduce collision.
- T3 Beams: straight pierce; `/` and `\` all 4 incoming dirs; prism splits; loop box terminates (≤80 steps);
  coil chain of 3 discharges each once; bridge collapses after trace and drops unit (not flier/boss); Bulwark
  reverses and takes 0; eye hit only from row 1 going N in columns 3–6; friendly fire applies.
- T4 Forecast == resolution: 20+ scripted actions across all abilities; compare every unit HP/pos/alive and
  structure HP between `forecast()` and `applyAction()`. Also `previewIntents` vs actual `endTurn` resolution
  for 10 states (preview damage list equals resolved hit events for the resolve step).
- T5 Intents: re-aim after push (melee rel offset, beam origin moves); dead owner cancels; order respected;
  spawn blocked by unit → 1 dmg, no spawn.
- T6 AI legality: for 200 random-but-seeded (local PRNG in tests only) board states, every planned move ∈
  `reachableTiles`, every intent target legal, at most one move + one intent per enemy.
- T7 Determinism: replay a 30-action trace twice → identical JSON state hash; no `Math.random`/`Date` in
  `game/src/rules` (grep test).
- T8 Boss: phase thresholds (≤6, ≤3), gaze cadence (every 2nd phase in P1, every phase P2, two columns P3),
  hand death stops slam, reflected gaze damages Eye, Eye immune to non-beam in P1.
- T9 Balance policies (`tests/policies.mjs`, also runnable as a script that prints a table):
  `greedyDamage`, `protector` (minimise squad/relay damage from previewIntents), `lightBender` (prefers actions
  whose forecast includes reflect/coil/fall events), `passive` (end turn always). Each mission: run each policy;
  record win/loss, turns, squad damage taken, ability usage counts. Expect: ≥2 non-passive policies win each
  mission, passive loses; no ability unused across all runs; average mission length 4–9 turns.
- T10 Progression: each upgrade changes its rule; save/load round-trip; corrupted save → fresh save.

## Integration / browser (Playwright MCP or Claude Browser pane, real input)
- B1 Serve `node serve.ts`; open http://localhost:8080; console has 0 errors; network list only local files.
- B2 Full campaign run by real clicks/keys (no state injection): start campaign → M1 → … → boss victory.
  Record turn counts. If time forbids a full manual run, at minimum M1 and boss via UI + the rest via T9
  policies — report honestly which.
- B3 Defeat path: end turn repeatedly in M1 → defeat screen → Retry restores initial state.
- B4 Save/reload: refresh after a victory → unlocked state persists.
- B5 Resize window 1280×800 → 1920×1080 → 1024×640: board fits, HUD readable, picking accurate.
- B6 Performance: DevTools performance 10 s idle + one boss Gaze: frame time p95 < 20 ms on this Mac;
  AI planning per enemy phase < 50 ms (log `performance.now()` in dev).
- B7 Long session: play 3 missions in a row without reload, heap stable (no growth > 50 MB).

## Visual QA
- V1 Capture frame sequences around Bash, Charge, Hook, Sunshot, reflection, coil chain, bridge collapse, gaze,
  shutter break, boss death (5 frames each via `&t=`); view as a contact sheet; fix anything generic/unreadable.
- V2 Downscale each candidate screenshot to 768×480 and to the small-cell size; confirm A9/C1 legibility.
- V3 Build judge-equivalent contact sheets for packages A/B/C (script `tools/contact-sheet.mjs` or Python PIL
  in scratch): cover fitted into 768×480 on top, others in a row beneath; compare side by side with 3–4
  competitor artifact images (downloaded from public `/submissions` artifacts) at the same size.

## Packaging
- P1 main.ts twice → identical outputs (D3). P2 dossier size < 1.5 MiB. P3 kit `check` passes with bundle.
