# BRONZE GAZE — Game Design (authoritative rules)

Working title: **BRONZE GAZE — bend the Colossus's beam back into its eye.**
Genre: deterministic, telegraphed, grid turn-based tactics (no hit dice). Everything the player sees in a
forecast is computed by the same rule code that resolves the action.

## 1. Fantasy
A dead bronze god, **AUREX the Sleeping Colossus**, lies half-buried across a desert of sandstone terraces.
Its single eye still wakes and sweeps the land with a killing beam. Its servants, the **Brasswork Choir**
(clockwork automata), guard the ruins. A squad of four **Glasswrights' Guild** fighters carries bronze
mirrors: they win not by out-damaging automata but by **bending light** — reflecting enemy beams through
enemy formations, chaining copper coils, collapsing bridges under foes, and finally reflecting the
Colossus's own Gaze into its eye.

## 2. Signature mechanic: LIGHT BENDING (beam chain resolution)
Every beam in the game (enemy Lens Sentinels, Choir Pylons, the Colossus Gaze, the player's Sunshot) is traced
by ONE function, `traceBeam(state, origin, dir, damage, sourceId)` in `rules/beamTracer.js`.

Coordinates: x grows East (right), y grows South (down). Directions N(0,-1) E(1,0) S(0,1) W(-1,0).

Beam steps tile by tile from the tile after `origin`:
| Tile content | Effect |
|---|---|
| off-board | stop |
| pillar / colossus body | stop |
| mirror `/` | turn: E→N, N→E, W→S, S→W; continue |
| mirror `\` | turn: E→S, S→E, W→N, N→W; continue |
| prism | split: moving E/W → two beams N and S; moving N/S → two beams E and W; original ends |
| coil | coil **discharges** (see below); beam stops |
| bridge | bridge marked to collapse at end of this resolution; continue |
| any unit (ally or enemy) | unit takes `damage` (beam damage ignores armor); continue (beams pierce) |
| Shieldwright with Bulwark up | takes 0; beam reverses direction; continue |
| Colossus Eye tile | Eye takes `damage`; stop |
| structure (relay, pylon) | takes `damage`; stop |

- Loop guard: a set of `(x,y,dir)` visited per resolution; revisiting stops that branch. Hard cap 80 steps total.
- **Coil discharge:** deals 2 damage to every unit/structure on the 4 orthogonal neighbours; any orthogonally
  adjacent coil also discharges (chain), each coil at most once per resolution. This is the "chain reaction".
- **Bridge collapse:** after the whole resolution (all branches, all coils) finishes, each marked bridge
  becomes chasm; any non-flying unit standing on it falls (defeated). Bosses/structures never fall.
- Order of damage events = trace order (breadth-first by branch creation). Deaths apply after the whole
  trace (a unit killed mid-beam does not block the beam — beams pierce anyway).
- The trace returns a list of events: `beamSegment`, `reflect`, `split`, `hit`, `coilDischarge`,
  `bridgeCollapse`, `fall`, `death`, `eyeHit`. Rendering animates exactly these.

Why it is the core: positioning matters (stand outside telegraphed lines, or push enemies into them), terrain
changes plans (mirrors/prisms/coils/bridges/chasm), abilities combine (Hook an enemy into a Sentinel line;
Glasswright rotates a mirror so a Pylon beam crosses an enemy column; Sunseer fires into a coil chain;
Shieldwright's Bulwark reflects the Gaze back into the Eye).

## 3. Turn structure (Into-the-Breach style telegraphs)
Round loop, numbered `turn` 1..N:
1. **Player phase.** Every living squad unit may **Move** once and then **Act** once (acting ends that unit's
   turn; acting without moving is allowed). `Z` undoes the last move of a unit that has not acted.
   Player ends the phase with End Turn (Space/Enter or button).
2. **Enemy phase**, strictly in this order (shown in the TURN ORDER strip):
   a. **Resolve queued intents** in intent order 1..n (each enemy/pylon/boss part's intent queued last phase).
      An intent whose owner is dead is cancelled. Melee intents hit the tile relative to the owner's
      *current* position (if you pushed the owner, the attack moves with it). Beam intents fire from the
      owner's current tile in the queued direction.
   b. **Reinforcements** appear on telegraphed spawn tiles (shown one phase ahead). If a unit stands on a
      spawn tile, the spawn is cancelled and that unit takes 1 damage.
   c. **Plan:** each enemy, in roster order, moves (Dijkstra-legal path) and queues a new intent; then
      pylons and boss parts queue theirs. Next phase's spawn tiles are marked.
3. Check objectives (also checked after every player action and every enemy event).

At mission start, step 2c runs once before player turn 1, so turn 1 already shows intents.
Turn order strip (top bar, always visible): `[Ysolde][Tamsin][Oduya][Pell]  ▸  ①Hound ②Sentinel ③Golem … ▸ AUREX`.

## 4. Displacement
- **Push 1 (dir):** destination off-board, pillar, mirror, prism, coil, structure or unit → no move; pushed
  unit takes 1 collision damage, and if blocked by a unit, that unit also takes 1. Destination chasm → the
  unit falls (non-flying, non-boss): defeated instantly ("FELL"). Destination bridge/floor/rubble → moves.
- **Pull** = push toward the puller, one tile at a time, stopping at first blocker (collision 1 if blocked).
- Displacement never triggers attacks immediately; it changes where queued intents will land.

## 5. Terrain
| Tile | Move cost | Blocks move | Blocks beam | Notes |
|---|---|---|---|---|
| floor | 1 | no | no | |
| rubble | 2 | no | no | |
| terrace (height 1) | 2 to climb, 1 on level | no | no | melee/charge from height 1 onto height 0: +1 damage ("High ground +1") |
| pillar | – | yes | stop | |
| chasm | – | yes (fliers ignore) | no | pushed in = fall |
| bridge | 1 | no | no | beam collapses it → chasm |
| mirror `/` `\` | – | yes | reflect | Glasswright rotates/places |
| prism | – | yes | split | rotatable has no effect (symmetric) — not rotatable |
| coil | – | yes | discharge | chain to adjacent coils |
| spawn marker | 1 | no | no | telegraph only |
| relay (structure, ally) | – | yes | stop, takes dmg | HP 3, defend objective |
| pylon (structure, enemy) | – | yes | stop, takes dmg | HP 3, immune to non-beam/non-coil damage; fires fixed beam each enemy phase |

## 6. The squad (4 classes; data in `rules/unitRoster.js`)
| Unit | Name | HP | MOV | Ability 1 | Ability 2 | Weakness |
|---|---|---|---|---|---|---|
| Shieldwright (guardian) | Ysolde | 7 | 3 | **Bash** adj: 2 dmg, push 1 away | **Bulwark** self: until her next turn, beams that reach her reverse; she takes 0 from beams | slow, no range |
| Glasswright (engineer) | Tamsin | 5 | 3 | **Turn Glass** range ≤3 (no LOS): flip a mirror `/`↔`\` | **Set Glass** range ≤2 empty floor: place a mirror (R toggles orientation in preview); 2 charges / mission | no damage at all |
| Hooklancer (vanguard) | Oduya | 6 | 4 | **Charge** straight line up to 4, stops before first blocker; if that blocker is a unit: 2 dmg + push 1 along charge dir (high ground +1) | **Hook** straight line range 2–4, first unit hit: 1 dmg, pulled to the tile adjacent to Oduya | fragile vs Golem armor |
| Sunseer (arcanist) | Pell | 5 | 3 | **Sunshot** cardinal beam from own tile, 2 dmg per unit (allies too — forecast warns) | **Swap** ally within 3: exchange positions (rescue from telegraphs) | low HP, friendly fire |

Each ability has: id, name, hotkey (1/2), targeting function, preview function (= dry-run), description string.

## 7. The Brasswork Choir (enemies)
| Enemy | HP | MOV | Armor | Intent | AI archetype |
|---|---|---|---|---|---|
| Cog Hound | 3 | 4 | 0 | Bite adjacent tile: 2 | rusher: maximize damage, prefers kills and low-HP targets |
| Lens Sentinel | 3 | 2 | 0 | Beam (cardinal, pierces, reflects): 2 | ranged: pick tile+dir whose traced beam hits most squad/relays, minus allies hit; avoid ending adjacent to squad |
| Bell Golem | 5 | 2 | 1 (vs Bash/Charge/Hook/Bite) | Toll adjacent tile: 3 + push 1 | bodyguard: like rusher, +3 for ending adjacent to a Sentinel |
| Spark Moth | 2 | 3 | 0, flying | Spark adjacent tile: 2 | objective hunter: relays first, then lowest-HP unit; flies over chasm |
| Bell Captain (M4 target) | 8 | 2 | 1 | Toll: 3 + push 1 | as Golem, never adjacent to chasm if avoidable |
| Choir Pylon (structure) | 3 | 0 | beam-only | fixed beam dir each phase: 3 | static |

AI is a deterministic one-ply scorer (`rules/enemyAI.js`): for each reachable destination (incl. staying)
and each legal intent from there, score with the archetype weights below; best score wins; ties → lower y,
then lower x, then direction order N,E,S,W.
- Common penalties: −5 ending inside any currently queued beam line (boss/pylon/sentinel beams already
  queued earlier in the order), −2 ending orthogonally adjacent to chasm while a squad pusher (Ysolde/Oduya)
  is within 5 tiles, −0.1 per tile moved.
- Rusher: +10 per damage-able target in intent, +8 if it would kill, +2 if target is Pell/Tamsin.
- Ranged: Σ over traced beam hits: +6 squad unit, +7 relay, −4 Choir unit; −3 if ends adjacent to squad.
- Bodyguard: rusher score +3 if adjacent to a Sentinel.
- Objective hunter: +12 relay in reach, else rusher.
- No target reachable: move to minimize Dijkstra distance to the nearest squad unit (Moth: nearest relay).
All moves come from `reachableTiles()`; AI can never make an illegal move/attack (asserted in tests).

## 8. Boss: AUREX, the Sleeping Colossus (mission 5)
Board 10×9. Row 0 is the Colossus: columns 0–2 and 7–9 = colossus body (impassable, blocks beams);
columns 3–6 = **the Eye** (one part, HP 12). Hands are parts standing on the board: **Left Hand** (1,1) and
**Right Hand** (8,1), HP 5 each, immobile, take any damage, do not fall.
- **Hand intent – Slam:** a telegraphed 2×2 area (rows 2–8) chosen to cover the most squad units; 3 damage
  to each unit inside; a destroyed hand stops slamming.
- **Eye intent – Gaze:** telegraphs a column x∈[3..6]; fires a beam from (x,0) going South, 4 damage, with
  all beam rules (mirrors, prisms, Bulwark, bridges). A Gaze that is reflected back North into row 0 at
  x∈[3..6] hits the Eye for 4 ("REFLECTED GAZE").
- **Phase 1 – Shuttered (Eye 12→7):** Eye takes only beam/coil damage. Gaze fires every 2nd enemy phase
  (charge meter shown: "GAZE 1/2"). Both hands slam each phase. Map has 4 fixed mirrors + 1 prism.
- **Phase 2 – Cracked (Eye ≤6):** shutter-break event (big animation, screen shake); Eye now takes any
  damage; Gaze fires every phase; one Cog Hound spawns per phase on a telegraphed edge tile.
- **Phase 3 – Awakened (Eye ≤3):** Gaze fires **two** columns per phase (two telegraphs).
- **Defeat:** Eye 0 → collapse sequence (eye fractures, light bursts along every mirror, hands crumble),
  victory screen. Counterplay: Bulwark in the gaze column, mirror chains, Swap out of slam zones, kill hands
  to stop slams, use the Gaze itself to sweep spawned Hounds.

## 9. Missions (campaign of 5; 6th optional)
Maps are ASCII in `campaign/missionMaps.js` (legend in ARCHITECTURE.md). Each has a distinct palette.
| # | Name | Size | Objective | Lose | Teaches / decision | Biome |
|---|---|---|---|---|---|---|
| 1 | The Lens Yard | 8×8 | Destroy all 5 Choir (2 Hound, 2 Sentinel, 1 Golem) | squad wiped | beams, mirrors, pushing into enemy beams | noon sandstone yard |
| 2 | Hanging Bridges | 9×8 | Defend both relays to end of turn 5 (lose if both destroyed) | relays or squad | bridges collapse under any beam: drop foes vs keep your route | cool morning cliff, chasm mist |
| 3 | Coil Gallery | 9×9 | Destroy both Choir Pylons (beam/coil only) | squad wiped | redirect pylon beams, coil chains | verdigris indoor hall, lamps |
| 4 | Broken Causeway | 9×9 | Defeat the Bell Captain by end of turn 6; reinforcements every phase | timer/squad | chase vs. defend, chasm edges | sunset ash-bronze plates |
| 5 | The Gaze of Aurex | 10×9 | Destroy the Eye | squad wiped | boss phases above | golden dusk, colossus face |
| 6 (P2) | Mirror Maze challenge | 9×9 | seeded daily layout | | replay | night |

Missions must offer ≥2 valid solutions; the forecast must never lie.

## 10. Progression (between missions; `campaign/campaignProgression.js`)
After each victory choose ONE of two upgrades (a real trade-off). Saved to `localStorage` key
`bronzegaze.save.v1` = `{unlocked: n, upgrades: [ids], seenIntro: bool}`.
| After | Option A | Option B |
|---|---|---|
| M1 | Ysolde **Heavy Bash**: Bash 3 dmg | Ysolde **Long Bash**: push 2 tiles (stops at blocker; collision as normal) |
| M2 | Tamsin **Third Pane**: Set Glass 3 charges | Tamsin **Far Hand**: Turn Glass range 5 |
| M3 | Oduya **Long Hook**: Hook range 2–6 | Oduya **Trample**: Charge pushes 2 |
| M4 | Pell **Focused Lens**: Sunshot 3 dmg | Pell **Kindred Light**: Sunshot passes allies harmlessly |
Campaign screen: 5 nodes on a parchment map, completed/locked state, upgrade badges per unit. Replay any
unlocked mission. "New campaign" resets save. Defeat → Retry mission / Campaign.

## 11. Forecast & feedback (criterion 3)
Hovering a target with an ability selected shows, **from `forecast(state, action)` = applyAction on a clone**:
- per affected unit: `name HP a→b` (red if lethal: "DESTROYED"/"FALLS"), armor reduction lines with reasons
  ("Bell armor −1", "High ground +1", "Beam ignores armor"), collision lines, "pushed → tile", friendly-fire
  warning in red, coil chain count, bridge collapse.
- **Intent impact preview:** after the action, which queued enemy intents now hit whom (e.g. "Sentinel ② beam
  now hits Cog Hound ① for 2 next phase"). Computed by `previewIntents(stateAfter)`.
- Invalid targets show the reason ("No line of travel", "Out of range 5/4", "Tile occupied").
- Every enemy intent is drawn on the board (beam lines, slam areas, bite arrows) with its order number and
  damage; hovering an enemy shows its intent card.
No randomness anywhere, so no "miss" — the UI explains every damage modifier instead.

## 12. Controls
Mouse: click unit to select; hover tile → path preview (cost shown); click → move; 1/2 or click ability
button; click target. Right click / Esc cancel. Keyboard: Tab next unit, 1/2 abilities, R rotate Set Glass
orientation, Z undo move, Space/Enter end turn (confirm if units still have actions), F fast animations,
H help overlay, M mute.
