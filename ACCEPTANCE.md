# BRONZE GAZE — Acceptance Criteria (objective, checkable)

## Gate A — vertical slice (M1–M3)
- A1 `node --test tests/` passes: all T1–T7 tests green.
- A2 Mission 1 opens in Chrome at http://localhost:8080 from `node serve.ts`, no console errors, no network
  requests other than localhost files (DevTools network list).
- A3 Clicking a squad unit shows move range overlay; hovering a reachable tile draws the path and its cost;
  clicking moves the unit along that path; unreachable tile click does nothing and shows reason in hint line.
- A4 Selecting each of the 8 abilities shows valid targets only; invalid hover shows reason text.
- A5 Forecast card values equal resolution: for 20 scripted actions in tests, `forecast(...).hpAfter` equals
  post-`applyAction` HP for every unit (T4). In the browser, one manual check per ability.
- A6 Enemy intents visible on board with order numbers and damage before player acts on turn 1; pushing an
  enemy visibly re-aims its intent immediately.
- A7 Turn-order strip shows 4 squad portraits (acted = dim), numbered enemy chips, and "TURN n/N".
- A8 A beam reflects ≥2 times and damages ≥2 units in a real play of M1; coil chain and bridge collapse
  exist in the rules tests.
- A9 Visual: at 768×480 downscale of a 1280×800 capture, a viewer can identify the 4 squad classes by
  silhouette, enemy vs ally, the grid, and the turn strip (check by viewing the downscaled image).
- A10 Victory and defeat screens reachable through play; Retry restarts with identical initial state.

## Gate B — complete campaign (M5–M6)
- B1 Five missions with the objective types: eliminate, defend relays, destroy pylons, timed captain kill, boss.
- B2 Each mission won by ≥2 distinct automated policies (T9) and lost by the "passive" policy.
- B3 Boss: 3 phases trigger at Eye HP 6 and 3 with distinct events; reflected Gaze damages Eye; killing a hand
  stops its slams; Eye 0 → victory sequence.
- B4 Upgrade choice after M1–M4 changes the stated rule (tests per upgrade).
- B5 Save/reload: refresh browser after M2 → campaign shows M3 unlocked and chosen upgrades.
- B6 No softlock: every mission ends (win or lose) within its turn cap or 30 turns under every policy.

## Gate C — presentation (M7–M8)
- C1 Every screenshot shows grid, ≥3 units, enemies, an overlay (range/intent), turn strip, objective text.
- C2 Each screenshot a different composition/biome or mode; no two of the same mission+camera.
- C3 Cover contains a bent beam (≥1 reflection) and the Colossus or a multi-unit chain.
- C4 Package A/B/C contact sheets rendered at judge geometry and compared; decision + reasons in HANDOFF.
- C5 Outline check: run main.ts, open `out/dossier.json`, verify `rules/` files appear early and names are
  descriptive; no single source file > 40 KB (keeps outline/text balanced).

## Gate D — eligibility (M9)
- D1 `vendor/makefun-game.ts` byte-identical to kit (`cmp`).
- D2 `main.ts` has ≥1 line edited by the agent (header comment) and still runs.
- D3 `rm -rf out && MAKEFUN_OUTPUT_DIR=out node main.ts` twice into two dirs → `diff -r` empty; exit 0.
- D4 Screenshots: 3–4 JPEG, 1280×800, each ≤ 262,144 bytes, names `1-…jpg` order = intended order.
- D5 `grep -rE "https?://|//cdn" game/` finds no loaded URL (comments/strings checked manually).
- D6 LICENSE MIT at root; README.md uses the official template with owner/repo filled; About set
  (`gh repo edit` line from requirements).
- D7 Repo public on GitHub under GAD2412, created today; owner proof via linked login or `.makefun/owner.json`
  with wallet `9opRAijyaD3QMEHTzYaivrcdVFw1PxpZsUTkduoMDjv2`.
- D8 `node cli/makefun.mjs bundle ...` includes ALL sessions (this planning session + implementation sessions)
  with no handed-over session; `node cli/makefun.mjs check --kit . --repo <repo> --transcripts <bundle>` exits 0.
- D9 Entry fee paid (by user) — `fee show` says paid.
- D10 Submit accepted; status shows checks passed (grading finished) — read with `status`.
- D11 Final selected = intended entry ID, read back.
- D12 No secrets/personal data in repo or bundle (bundle redaction + `--redact-file ~/makefun-redact.txt`).
