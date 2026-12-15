# BRONZE GAZE — Art Direction

## Pillars
1. **Daylight bronze diorama.** Warm sandstone + oxidised bronze + white-gold light. The field is dominated by
   dark-navy UIs with blue isometric boards (see COMPETITIVE.md) — we stand out with warm, sunlit plates and
   a single cool accent (verdigris/teal) — never a dark navy screen.
2. **Light is the hero.** Every beam is the brightest thing on screen: white core, gold halo, additive glow,
   tapered ends, spark fans at each reflection. A cover frame must show a beam bending ≥2 times.
3. **Scale.** The Colossus face fills the top third of the boss map; hands rest on the board. Units are small
   heroic miniatures against monumental ruins.
4. **Read at 768×480.** Silhouettes, telegraphs and the turn-order strip must read on the shrunk cover.

## Palette (config.js)
| Role | Hex |
|---|---|
| Sandstone light / mid / shadow | #F0DDB4 / #D9B77E / #9C7448 |
| Terracotta trim | #C46A3F |
| Bronze / bronze dark / verdigris | #C08A3E / #6E4520 / #4FA39A |
| Beam core / halo | #FFFFFF / #FFC94D (outer glow #FF9F2E at 25%) |
| Squad accent (cloth) | lapis #2F6FD6, saffron #F2B233, white linen #F4EFE6 |
| Enemy telegraph | #FF4B2E lines, 22% fill; numbers in white on #B3261E chip |
| Move range | outline #63E0F0 2px, fill 12%; path dots #FFFFFF |
| Attack range | outline #FFB547 2px dashed |
| UI panel | #2B1D14 at 92%, 1px #C9A25A border, text #F7ECD6, muted #CDB892 |
Biome tints: M1 noon (neutral), M2 morning (desaturated, blue mist in chasm #9FC4D8), M3 indoor verdigris
(teal ambient #2F5C57, lamp pools), M4 sunset (orange #F08A4B → violet #5B3E7A sky), M5 golden dusk (rim light
on the Colossus, long shadows).

## Battlefield composition
- Isometric diamonds 72×36; terraces extrude 18 px with lit top, mid-tone left face, shadow right face.
- Background: sky gradient + far dunes + one silhouetted landmark per biome (broken colossus arm M1, rope
  bridges & cliffs M2, arched gallery windows M3, toppled bronze plates M4, the face itself M5).
- Props on tiles: pillars as fluted broken columns with bronze bands; mirrors as bronze-framed glass panes on
  a pivot base, the pane angled visibly to show `/` vs `\` (light sheen streak); prisms as faceted crystals on a
  pedestal; coils as copper spirals with idle electric flicker; bridges as plank + rope; chasm = gradient void
  with drifting mist; relays as lantern obelisks; pylons as Choir tuning-forks.
- Contact shadows (ellipse, 30% black) under every unit and prop; light from upper-left, consistent.
- Grid lines: thin 1px darker seams on tile edges at 35% — readable but not a spreadsheet.

## Characters (procedural vector art, characterArt.js)
Draw with Path2D at 2× then pre-render. Each 40–56 px tall on board, with 2-frame idle bob and facing.
| Unit | Silhouette key | Colors |
|---|---|---|
| Ysolde – Shieldwright | broad, tall rectangular tower shield with sun emblem, plumed helm | lapis cloak, bronze shield |
| Tamsin – Glasswright | slim, backpack frame holding 3 glass panes (glint), goggles | saffron coat, teal panes |
| Oduya – Hooklancer | long diagonal hook-spear longer than body, lean forward stance, scarf trailing | white linen, red scarf |
| Pell – Sunseer | round sun-disc halo on staff, robe flaring at hem | white/gold robe, glowing disc |
| Cog Hound | low quadruped, gear-tooth spine, single red eye | dark bronze |
| Lens Sentinel | tripod legs + big round lens head (glows red when charging) | verdigris + brass |
| Bell Golem | wide bell body, short arms, hammer clapper | aged bronze, rust |
| Spark Moth | winged, hovering with shadow offset, crackle | copper wings, cyan sparks |
| Bell Captain | bigger golem with crown-like bell rim, banner | gilded |
Squad gets a soft blue base ring; Choir a red base ring; selected unit a pulsing gold ring + name tag.
Portraits (HUD) = cropped larger render of the same drawing (64×64) in a bronze frame.

## The Colossus (colossusArt.js)
Huge bronze face across the top of the M5 board: brow ridge, cracked cheek plates, verdigris streaks, the Eye a
horizontal band (4 tiles) with a segmented shutter. States: shuttered (dark seams leaking gold), charging (iris
glow pulsing, light rays), cracked (shutter shards missing, molten light), dying (fractures spread, light
bursts). Hands: giant bronze fingers resting on tiles (1,1) and (8,1), lifting during Slam anticipation.

## Animation (combatAnimator.js) — anticipation → action → impact → reaction → recovery
| Event | Timing (normal) | Treatment |
|---|---|---|
| move | 90 ms / tile | hop arc 6px, dust puff on land, facing turns first |
| Bash | 120 wind-up, 60 strike, 180 recoil | shield thrust, bronze sparks tapered, target slides with squash |
| Charge | 80 crouch, 50/tile dash, impact | motion smear trail, ground scrape dust line |
| Hook | chain line extends 150, yank 200 | chain catenary, target dragged with dust |
| Sunshot / beams | 200 charge, 60/segment travel, 300 linger | white core + gold glow, tapered head, sparks fan at reflect, prism flash |
| coil chain | 90 ms per coil | forked lightning arcs between coils, blue-white |
| bridge collapse | 400 | planks splinter, fall with rotation, mist puff, units drop and fade |
| fall | 350 | unit shrinks + darkens into chasm |
| hit | 120 flash white, number pops (big, outlined), HP bar ticks down |
| death | 300 | automata: gears + bolts burst, lens shatters; squad: kneel + fade |
| Gaze | 600 charge (rays converge on eye), beam, screen shake 6px | widest beam, scorched tile marks |
| Shutter break | 900 | shards fly, flash, camera punch-in, "THE EYE CRACKS" banner |
| boss defeat | 2000 | fractures, light bursts along every mirror on the board, hands crumble |
Damage numbers: 28 px bold, white with dark outline, rise 20 px. Fast mode (F) scales all ×0.35.
Avoid radial generic bursts and thick white lines (previous weakness): use tapered, directional, material-
specific effects.

## UI layout at 1280×800 (battleHud.js / style.css)
- **Top bar (56 px):** left: mission name (serif small caps 22 px) + objective with progress ("Relays 2/2 ·
  hold to turn 5"). Centre: **TURN ORDER strip** — 4 squad portraits (dim when acted) ▸ numbered enemy intent
  chips ▸ AUREX chip; label "TURN 3 / 6 · YOUR MOVE". Right: End Turn button (gold).
- **Board:** left ~66%, centered, nothing covers it except overlays.
- **Right panel (360 px):** unit card (portrait, name, class, HP pips large, MOV), 2 ability buttons with
  hotkey + short description; beneath, **FORECAST card** (title "FORECAST", per-target lines, reasons, intent
  impacts, friendly-fire warning). Collapses when nothing selected to an objective/intent list.
- **Bottom hint line (24 px):** context keys.
- **Event banner:** centered over board, 34 px serif caps, 1.2 s ("REFLECTED GAZE −4", "CHAIN ×3", "BRIDGE
  FALLS — 2 FELL"). This doubles as screenshot headline (real game text, not compositing).
Typography: titles `Georgia, 'Times New Roman', serif` bold small-caps; numbers/body `system-ui, -apple-system,
Segoe UI, sans-serif`. Minimum 15 px body, 20 px for HP/damage at 1280 width.

## Screenshot strategy (all real `?shot=` renders, 1280×800 JPEG ≤256 KiB)
Cover is shown at 768×480 (1280×800 fits exactly); others small in a row. Each image must show grid, units,
turn order strip, enemies, and at least one range/intent overlay (criterion 1 every time).
| Slot | Scene | Must show |
|---|---|---|
| 1 cover | M5 boss: Gaze reflected by 2 mirrors (or Bulwark) into the Eye at impact frame | Colossus face, beam bending, squad, hand slam telegraph, banner "REFLECTED GAZE −4", turn strip |
| 2 | M1/M3 planning: Oduya Hook selected on a Sentinel, move range + forecast card listing "pulled into Sentinel ② beam: Hound takes 2" | intents numbered, forecast numbers, range overlay |
| 3 | M2 bridge collapse or M3 coil chain ×3 mid-animation | a different biome palette, chain consequence, enemies falling |
| 4 | Campaign map + upgrade choice (A vs B), or M4 sunset battle | progression / map variety |
Do not use a title screen or a victory card as a slot. Compare packages A/B/C (PLAN M9) at exact contact-sheet
size before choosing.
