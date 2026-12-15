# BRONZE GAZE — Implementation Plan

**Hard deadline: 2026-12-15 16:00 UTC = 23:00 Vietnam (VN).** Planning finished ~10:20 VN; ~12.5 h remain.
Times below are VN. Mandatory = P0. If behind schedule, apply the "scope cut" lines, never skip M8–M10.

| M | Milestone | Target done | Pri | Depends |
|---|---|---|---|---|
| M0 | Setup: repo, kit, fee approval, provenance dry-run | 10:20 ✅ (fee pending user) | P0 | – |
| M1 | Rules core: battlefield, pathfinding, roster, abilities, displacement, beamTracer, battleState, forecast + tests | 12:45 | P0 | M0 |
| M2 | Enemy intents + AI + turn order + objectives (M1 mission playable headless) + tests | 13:45 | P0 | M1 |
| M3 | Vertical slice render: iso board, procedural units, overlays, HUD, forecast panel, animator, M1 map in browser | 15:15 | P0 | M1–M2 |
| M4 | Gate A review + first screenshots + **first submission before 16:45** (round cutoff 17:00 VN) | 16:45 | P0 | M3, fee paid |
| M5 | Missions 2–4, campaign screen, upgrades, save/load | 18:45 | P0 | M3 |
| M6 | Boss Aurex mission 5 + colossus art + phase events | 20:15 | P0 | M5 |
| M7 | Polish: VFX, banners, audio, fast mode, help overlay, balance policies | 21:15 | P1 | M6 |
| M8 | Screenshot hero-frame search + packages A/B/C + contact-sheet compare | 21:45 | P0 | M6 |
| M9 | Final validation (main.ts ×2, check, bundle, README/About) + submit final | 22:30 | P0 | M8 |
| M10 | Read back status, buffer for one fix-resubmit, final selection | 22:55 | P0 | M9 |

## M1 Rules core
- Files: `game/src/rules/{battlefield,pathfinding,unitRoster,unitAbilities,displacement,beamTracer,battleState,combatForecast}.js`.
- Implement exactly GAME_DESIGN §2–§6, data contracts in ARCHITECTURE.md. Pure ESM, no DOM.
- Edge cases: beam loops (mirror box), prism into prism, coil chains of 3+, bridge collapse under the shooter,
  push into chasm/edge/unit/mirror, hook with blocker at range 1, Bulwark reflection back to source, unit dying
  mid-beam, Set Glass charges 0, undo after act (refused).
- Tests: TEST_PLAN T1–T4. Scope cut: drop prism (keep mirrors, coils, bridges).

## M2 Intents / AI / turn order / objectives
- Files: `enemyIntent.js, enemyAI.js, turnOrder.js, missionObjectives.js`, `campaign/missionMaps.js` (M1 map).
- Resolve → spawn → plan order; re-aim; deterministic AI scoring (GAME_DESIGN §7).
- Tests: T5–T7 incl. AI legality fuzz (all enemies' moves ∈ reachableTiles), determinism (same trace → same
  state hash twice). Scope cut: Moth uses rusher logic.

## M3 Vertical slice (Gate A)
- Files: `render/*`, `ui/battleHud.js, ui/forecastPanel.js`, `input.js`, `main.js`, `index.html`, `style.css`.
- Iso renderer with heights, props, contact shadows; procedural squad + 3 Choir kinds pre-rendered; move range,
  path, attack range, intent overlays (numbered), turn-order strip, unit card, forecast card, banners;
  animator consuming events (move, hit, push, beam, reflect, coil, collapse, fall, death).
- Must look premium in this milestone (ART_DIRECTION pillars). Scope cut: 1 idle frame, no facing variants.
- Gate A = ACCEPTANCE A1–A10. If weak, fix art/readability before M5.

## M4 Early baseline submission (needs user to have paid fee)
- Real `?shot=` scenes on M1 (cover: Sentinel beam reflected through 2 Choir; 2: Hook forecast; 3: coil/bridge
  test scene if available else another angle/state — must differ). README template, About, owner proof.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` twice → identical; bundle → check → submit (HANDOFF commands).
- Skip if fee not paid; keep building.

## M5 Campaign content
- M2 Hanging Bridges (relays, Moths, bridges), M3 Coil Gallery (pylons, coils), M4 Broken Causeway (Captain,
  timer, spawns). `ui/screens.js` campaign map, upgrade choice, victory/defeat/retry; `campaignProgression.js`.
- Each mission must be won by ≥2 policies (TEST_PLAN T9). Scope cut: drop M4, campaign = 4 missions.

## M6 Boss
- `bossAurex.js`, `render/colossusArt.js`, M5 map. Phases, gaze charge, slams, shutter break, spawns, defeat
  sequence. Tests T8. Scope cut: drop phase 3 (two-column gaze).

## M7 Polish (P1)
- Particles pool, shake, banners, WebAudio SFX (beam hum, glass ping, bronze clang, bridge crack), fast mode,
  help overlay (H), title screen. Balance via policies; tune HP/damage only.

## M8 Screenshots
- Search frames (ART_DIRECTION table): sample each candidate event at anticipation / impact / peak / aftermath.
- Build 3 packages from the same commit: A spectacle, B clarity, C integrated. Render each as the judge's
  contact sheet (cover 768×480 + row) and compare at that size; pick with written reasons in HANDOFF.

## M9–M10 Validate & submit
- ACCEPTANCE D1–D12. Submit; poll status until passed; select final; read back final ID.

## Scope-reduction order (if late)
1. Drop audio, 2. drop mission 4, 3. drop boss phase 3, 4. drop prism, 5. drop upgrades UI (keep save of
unlocked missions). Never drop: boss, forecast, intents, turn strip, screenshots quality, validation.
