# BRONZE GAZE — Competitive Intelligence (verified 2026-12-15 ~03:30 UTC)

Sources: `GET /api/competitions/<slug>`, `/requirements`, kit `RULES.txt` (kit at
`~/makefun-kits/best-turn-based-tactics-game-20261214-1600-kit`), `/submissions` (public list), artifact images.

## 1. Official facts
- Competition: "Make the best turn-based tactics game", harness `program/v1`, status open, 84 submissions.
- **Entries close 2026-12-15T16:00:00Z = 23:00 Vietnam time (today).** Opened 2026-12-14T16:00Z.
- Blind rounds (4): 2026-12-14T22:00Z (judged, ranked 45), 04:00Z, **10:00Z (=17:00 VN)**, 16:00Z (final cutoff).
  After a round you see only your rank/score + 5 above / 5 below (`node cli/makefun.mjs rounds <slug>`).
  One entry per account counts: the latest (or picked final).
- Final heat: top 200 by dev rate (all, if ≤200) → 3 Swiss rounds → playoff among top 40; top 3 finalist review.
- Quota: account shows **6/day** (high-risk tier), 50 submissions/day incl. rejected, 20 entries after fee,
  max 40/account. Blind rounds always allow 1 entry per round.
- **Entry fee $0.50 USDC, NOT PAID.** The CLI key cannot pay (`This key may pay from a wallet: no`). The user
  must pay (make.fun profile, or `node cli/makefun.mjs fee pay <slug> --keypair <file>`) — needs explicit OK.
- Prize pot $130.96 now: 1st $26.65, 2nd $14.40, 3rd $9.16, 4th $6.54, 5th $3.92, 6–14 $2.61, 15–50 $1.30.
- Gate: game/ ≤993 entries/48 MiB, index.html ≤1 MiB, no network refs; 3–4 screenshots PNG/JPEG, long side
  ≤1280, short ≥480, ≤256 KiB; dossier = buildDossier output ≤1.5 MiB; run ≤10 s, 2 runs byte-identical.
- **Judge:** model `z-ai/glm-5.3-flash` (OpenRouter) as "superbot", reasoning high, ≤17,200 output tokens.
  Input per entry ≤1,536 tokens: one JPEG contact sheet (cover fitted in **768×480** on top, other shots in
  a row of smaller cells beneath) + a short source outline (paths, sizes, first declarations; "a few dozen
  lines"). Titles/descriptions are NOT stated as judge input. Judge cannot run the game. No audio/video.
- Pairwise, both orders; score per call = 0.5 + margin/10; Bradley-Terry win rate. Four fixed house games.
- **Judge criteria, in priority order (first differing criterion decides unless a later differs by much more):**
  1. Complete TBT game in screenshots: grid, units with moves and ranges, turn order, enemy force, map that ends.
  2. Fun & depth: positioning that matters, abilities that combine, terrain that changes the plan.
  3. Feel & polish: move previews its damage, clean turn resolution, feedback explaining why a shot missed.
  4. Look & originality: readable grid, distinct class silhouettes, range overlay that never hides the board.
  5. Structure: outline shows own source split into files with one clear job each, well named.
- Text addressed to the judge inside the game/screenshots is allowed and read as part of the entry.
- Transcript gate: ≥30% authored lines; ≤40% unwritten; main.ts ≥1 authored line; ≥5 assistant text turns;
  some file revised by ≥2 messages; timestamps in window; run record required (prompt = person's opening
  prompt, harness/model/effort declared, system prompt + instruction files not withheld); all sessions
  (incl. subagents) uploaded whole; handed-over sessions → no paid place.
- Repo: public, created after opening, owner = linked GitHub login or `.makefun/owner.json {"wallet":...}`,
  OSI license, README with 3 make.fun badges, GitHub About homepage = bounty page + topic `makefun`.

## 2. Screenshot observations (67 distinct titles' artifacts, 1024×640 cover images; ranks hidden)
- Dominant look: dark navy/charcoal UI frame + isometric or top-down board + dense right-side forecast panel
  ("HIT 88%", "95% hit") — ≥25 entries share it. Several use a large headline banner on the cover
  ("DON'T KILL THEM. MOVE THEM.", "SHIFT ROW 4", "CHAIN x3 · DROWN 3").
- Theme saturation: water/tide (~15: Tidebound ×3, Tidewall, Tideline, Tanggul, Coralfall, Saltmere,
  Sluicebound, Glass Harbor, Brineward, Riverward, Rantai Pasang…), fire/ember (~10), wind (Galeborne),
  mechanical switches (Ironswitch, Keystone, Lodestone, Faultline, Counterweight, Quarrycrown).
- Light/beam reflection as the core mechanic: not observed as a headline in any title. A giant boss on the
  cover: rare (Coralfall crab, few others).
- Warm daylight palettes exist (Saltbeacon, Ashen Bastion, Keystone painted bg) but are the minority.
- Many titles advertise huge counts ("36 battles, 16 classes, 80 skills") — feature-count framing.
## 3. Verified gameplay — none (no competitor games played; blind rounds hide ranks).
## 4. Published claims — the titles above (unverified).
## 5. Correlations — **none available**: board is hidden; we cannot compare higher vs lower ranked entries
   until our own entry is judged (then 5 above / 5 below are visible).
## 6. Hypotheses (unverified, to test with the 17:00 VN round)
- H1: with ~1,536 tokens, the cover at 768×480 dominates; criterion 1 elements must all be legible on it.
- H2: a distinctive warm palette + bright beam geometry + giant boss differentiates from the navy majority.
- H3: a short readable outline with tactical module names (beamTracer, enemyIntent, combatForecast) helps
  criterion 5 but only breaks ties.
- H4: on-screen headline text (real game banners) helps the flash judge identify mechanics quickly.

## 7. Lessons from our past entries (as reported by the user; final results not re-verified here)
- ASTRAL SWITCH: rank improved 22→25→11 with simultaneous art+mechanics+animation gains; final dropped to 18
  after replacing a spectacular cover with a progression cover — cause unknown. → Keep the spectacle cover;
  change one variable at a time; do not auto-pick newest.
- LEVIATHAN TIDES: content expansion without presentation lift; repetitive composition, small UI. → Premium
  art from V1; each screenshot a different biome/composition; large UI text.
- General: avoid feature inflation, generic procedural blobs, broad late redesigns.

## 8. Prioritized competitive advantages
1. Signature visible on every screenshot: beams bending through mirrors (bright, geometric, unique).
2. Monumental boss face on the cover (scale contrast).
3. Every shot satisfies criterion 1 (grid + ranges + turn-order strip + enemies + objective/turn n/N).
4. Forecast card with reasons ("Bell armor −1", "Beam ignores armor") answers criterion 3 without randomness.
5. Clean module outline.
