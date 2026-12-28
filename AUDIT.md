# Chicken League design audit

The [design document](./CHICKEN_LEAGUE.md) sets the rules for this audit. The later art request adds procedural isometric pixel art. The release runs locally with 63 simulated opponents. [Play instructions and test commands](./README.md) · [Results](./tests/RESULTS.md) · [Raw balance data](./tests/balance-results.json)

## Findings and changes

| Design sections | Player-facing change | How to check it |
|---|---|---|
| 01–03 · First session and season | The opening newspaper previews the actual draw. The yard shows the next fixture, feed and guaranteed wallet floor. A return after four hours recaps the saved position. Elapsed time never resolves a fixture. | Start a career. Compare the lead story with the schedule. Reload after changing the clock. |
| 04 · Match | The tactics screen shows the range of legal rival choices, risk to Pep, reserve activity and tomorrow's course. A replay retains names and team colors from the fixture. Reduced motion offers three illustrated results. | Compare Coast with a whistle, play, rename a bird and revisit the match. |
| 05–06 · Flock and breeding | Individual bands and inherited appearance persist through ownership changes. The Nest explains missing parents, funds, available perches and retirement. The Clubhouse keeps family and career details. | Inspect a chicken, preview a fair pairing and compare the chick with its parents. |
| 07–08 · Economy and market | The bid preview separates held and available money. Rivals account for an egg budget on day eight. The watchlist, market results and outbid stories help track individual birds across windows. | Compare a proposed bid with the clearing price and fee. Change a human maximum in a copied state and inspect the rivals' sealed choices. |
| 09 · Simulated owners | Revised planning uses risk, rival history, course fit and future rest. Stories link to recorded events. Starred stories, ribbons, best finishes and pinned fixtures preserve meaningful results. | Pin a rival or star a story. Reopen the record after saving. Check the cross-browser decision logs. |
| 10–11 · Interaction and art | Local pixel art replaces the original bird portraits and painted backdrops. Tier decorations, obstacles and lanterns distinguish race settings. The compact phone menu includes More. | Compare [the yard](./design/yard-preview.png) with [a race](./design/race-preview.png). Check playback with normal and reduced motion. |
| 12–13 · Saves and Pages | Added stricter import and backup checks, a slot preview, recovery for damaged data, and protection against a second tab overwriting a newer revision. The distribution contains only local runtime files and licenses. | Run the persistence and feature tests. Rebuild the archive and open its extracted index. |
| 14 · Later features | The Daily Cup offers three fixtures, a UTC seed, local bests and codes that replay decisions. It has no effect on career balances or standings. | Play the Cup, replay a code and compare the career before and after. |
| 15 · Evidence | The 250-season campaign, 20-season cross-browser comparison and 100-county economy study passed. Buyers took 229,483 of 273,710 owner lots (83.84%). | See the results for exact populations, other economic measures and browser coverage. |
| 16 · Mabel’s sale | Quick play opens the auction at two wins and an 18-coin streak. The buyer and day-five result follow the actual league rules. Flock alumni tracks former birds in a career. | Try a 65-coin reserve. Race Barnaby against Velvet Spur, then try a different whistle or keep Mabel. The emotional response still needs a human playtest. |

## Art review

| Procedural 3D farm yard | Procedural 3D oval racetrack |
| --- | --- |
| ![Desktop farm yard rendered locally with procedural 3D pixel art](./design/yard-preview.png) | ![Isometric oval race rendered locally with procedural 3D pixel art](./design/race-preview.png) |

The [character pack](./assets/npcs/league-chicken/) contains 240 distinct transparent 192 × 192 gameplay frames across four directions and seven actions, plus sheets, portraits, splash and metadata. The [turntable](./design/chicken-turntable.gif) shows the same jointed models that appear in the game. [The sculpt](./game/pixels.js) poses curved feather groups, the scarf, comb, beak and limbs in 3D. [The renderer](./game/sdf.js) marches rays through the signed distance fields and selects the nearest visible surface for each pixel. The [farm](./design/farm-walk.gif) uses a shared isometric pasture with separate movement and animation clocks from the league. Reduced motion keeps the scene still. The [direction board](./art_sources/league-chicken/source_sheets/league-chicken_direction-key-board-v1.png) shows the forms and palette. The game generates the art directly from the same functions used for export. The exported sheets stay out of the Pages download.

An initial export reused the idle stance at the start of each peck. Each bird now sights the grain before dipping its head, giving every frame a distinct pose. The final package passed the following check with zero warnings and zero errors.

```powershell
python "$HOME/.codex/skills/high-resolution-isometric-pixel-character/scripts/validate_character_package.py" assets/npcs/league-chicken --id league-chicken --type npc
```

The package status is **animation-draft**. The action sheets are generated references. The poses are expanded procedurally. A bespoke release would still need approved per-action sources, hand-painted in-betweens and a secondary motion review. The game uses the procedural version as requested.

## Decisions and limits

- The profile opens at an isometric camera angle and supports a full turn. The yard uses a 30° elevation to match its 2:1 ground projection. The farm, racetrack and course props use the same signed distance renderer as the birds. The [camera sweep](./design/world-sweep.gif) shows both scenes from multiple angles. The game caches static scenery at fixed camera angles and renders moving models separately. The [race](./design/race-lap.gif) uses the same 2:1 projection, articulated birds, lighting, pixel density and world scale as the yard. A lap contains three separately scored heats. The [desktop](./design/yard-preview.png) and [phone](./design/yard-mobile.png) layouts use an illustrated bottom dock, a match ticket and a scrollable flock strip. The management screens open on boards above the dock.
- The site uses browser JavaScript, HTML and CSS. Planners use a shared rules state. Tests verify that changing a sealed player choice leaves the corresponding rival commitments alone. The simulation has no remote authority.
- An open game keeps working offline. Reopening a hosted URL offline and alternate career starts remain optional future features. No public site was deployed.
- Browser checks used automated desktop engines and emulated phone widths. Human comprehension, physical phone frame rates, exhaustive zoom and accessibility checks, storage pressure on real devices and three independent strategy trials remain unverified. A useful next playtest is the first match against a rival who bought the player's former chicken.

## Audit method

Six Antigravity CLI sessions used Gemini 4 Neon with extra-high effort. The sessions covered the arena, rival planner, Daily Cup, terrain, market and saves. The CLI time limit interrupted three sessions. The terrain file was available for integration. Market and persistence corrections were completed directly, followed by shared regression and browser checks.
