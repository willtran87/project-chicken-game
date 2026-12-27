# Release checks

## Commentary, Dynasty Chronicle, oval replays, a11y, Crown AI and live browser polish

Build `ee33c5d7c5f2` packages **153 files** (**12,547,452 bytes** uncompressed, **11,462,135 bytes** compressed; deterministic ZIP SHA256 `CC5053BAF77A429D31BB7BC93F122890FC12D53285AD4CE046A677A767500D8C`). Disk `index.html` stayed untouched (SHA256 `074EA515DF0C1BA334C0B660FC22C0F7150FF3891E530F841D24FE0F6D53C465`). Extracting the ZIP to a temporary directory and serving it locally returned **HTTP 200** with non-empty bodies on **153/153** checked routes (`/`, `/index.html`, `/manifest.webmanifest`, `/sw.js`, all **90** zero-MP3 `CORE_ASSETS`, and all **62** `AUDIO_ASSETS` MP3s).

Verified suites (all exit 0):
- [Offline PWA test](./pwa-offline.cjs): `ctl-pages-ee33c5d7c5f2`, 90 `CORE_ASSETS`, 62 `AUDIO_ASSETS`, 89/89 `index.html` refs matched verbatim, `manifest.webmanifest` `"Chicken League"`, `node --check` on `sw.js`, and VM sandbox `CACHE_AUDIO` → `AUDIO_CACHED` check.
- [Commentary & Chronicle tests](./commentary-chronicle.cjs): 6 quirks (+ suppression), 3 builds, 3 moods, 15 signatures, dual-sig collision, Counter +6, 6 outbid banter styles, XSS escaping, zero external URLs, 3-gen lineage + compacted ancestor, and `C.plannerUI.computeRecords` alignment.
- [Social oval replays & a11y tests](./social-replay-a11y.cjs): all 19 renderer fields on `lastSpar`/`lastReplay`, `Watch on the oval`, zero `U.s` mutation, `CTL.a11y` focus trap/opener restore/double-bind guard/disconnected opener/polite live announce.
- [Rival tactics test](./rival-tactics.cjs): `div >= 4` strictly `0`, County/Crown Tacticians/Chasers/Specials pick `1`/`3`/`4`/`5`, `C.canSignal` enforced, sealed against uncommitted human state.
- `node tests/balance-crown.cjs 20 20`: **102,400 matches**, `signalSource: "recorded"`, `lowerTierSignals: 0`, `countySignals: 4,678`, `crownSignals: 14,399` (`Sprint: 4,638`, `Pace: 0`, `Focus: 2,882`, `Counter: 1,734`, `Signature: 9,823`), `ownerLots: 9,815`, `ownerSold: 8,329` (**84.86%** clearance), `prolongedAllLoanPct: 0.47%`, `matureRelief: 0`, `validSaves: 20/20`.
- `node tests/loop.cjs 200`: 200 farms, 1,600 matches, 685 wins (84 opening), 1,057 live, 549 whistles (78 decisive), 915 losses (340 with new skill mark), 175 farms with rosette, 79 both starters, first award by day `[0, 0, 44, 36, 36, 23, 20, 16]`.
- `node tests/season.cjs 40`: 40 seasons in 5.155 s, 10,240 matches, 2,380 listed, 1,783 sold, 1,346 born, 4 loans, max JSON 1,003,226 bytes, slowest `compete` 10.27 ms.
- Live browser verification: 8/8 checks passed at `1366×850` and `390×844` (0 console errors, 0/50 failed requests, 0 horizontal overflow), followed by 3 UI polish fixes (`simBreed` `scrollIntoView` honoring `calm`, select caret alignment in `social.css`/`planner-ui.css`, `#/match` bottom padding in `arena.css`).

## Fair Night hatches and racing footprints

The [hatch tests](./hatch-effects.cjs) passed from the archive in Chromium and WebKit, and in Firefox on the local site. Checks cover all 60 color and breed combinations, separate activation and trail layers, a backwards seek, and a saved Frost hatch with skip, replay, muted reduced motion and reload. WebKit played all 15 fallback clips. The offline test cached all 62 MP3s before disconnecting.

## Ceremonies, planner UI, social codes, weather, ducking and two-tier PWA

Build `f7f65357fb77` packages **129 files** (**10,654,966 bytes** uncompressed, **9,728,437 bytes** compressed; deterministic ZIP SHA256 `D1FEB52BFF7F736C8DB1452419A14C395DD680E146F6BCC612CC17F9C671929D`). Disk `index.html` stayed untouched (SHA256 `9E41D5B3C2E4F9E0AFD489E9D31581F5E81B93269D17E6344503ACBCC2464CD3`). Extracting the ZIP to a temporary directory and serving it locally returned **HTTP 200** with non-empty bodies on **129/129** checked routes (`/`, `/index.html`, `/manifest.webmanifest`, `/sw.js`, all 81 `CORE_ASSETS` entries, and all 47 `AUDIO_ASSETS` MP3s).

All 52 `game/*.js` files passed `node --check`. Zero `"Chicken Tycoon League"` strings remain in `game/*.js`, and `game/storage.js` DB/LS/lock keys remain untouched. Added tests passed alongside the existing pure Node suite:
- [Ceremony tests](./ceremony.cjs): 3 seasons, 6 distinct rival SVG archetypes, XSS-escaped grounded banter, `hatch`/`podium`/`hammer` calm/instant/skip + duck/stinger hooks, and `dynastyHeadlines`.
- [Planner UI tests](./planner-ui.cjs): `weekAhead` (Days 1/7/8), pure `simulatePair`/`breedSim` (`0→1→2→0` drill cycle verified in `game/app.js`), `records`, and `pips` (quiet on Season 1 Day 1).
- [Social & hotkeys tests](./social-hotkeys.cjs): `CLB1` (<=256) & `CLR1` (<=512) round-trips with strict checksum/schema/oversize rejections, deterministic zero-stakes `spar`/`runSpar`, XSS-safe challenge URLs, and hotkey dispatch/focus/opening/popup/disabled guards.
- [Offline PWA test](./pwa-offline.cjs): `ctl-pages-f7f65357fb77`, **81** zero-MP3 `CORE_ASSETS`, **47** `AUDIO_ASSETS` MP3s, 81/81 `index.html` refs matched verbatim, `manifest.webmanifest` `"Chicken League"`, `node --check` on `sw.js`, and VM sandbox check of `install`, `activate`, and `CACHE_AUDIO` → `AUDIO_CACHED`.

Extended verification runs:
- `node tests/loop.cjs 200`: 200 farms, 1,600 matches, 685 wins (84 opening), 1,057 live, 549 whistles (78 decisive), 915 losses (340 with new skill mark), 175 farms with rosette, 79 both starters, first award by day `[0, 0, 44, 36, 36, 23, 20, 16]`.
- `node tests/season.cjs 40`: 40 seasons in 5.095 s, 10,240 matches, 2,299 listed, 1,733 sold, 1,307 born, 2 loans, max JSON 985,268 bytes, slowest `compete` 11.99 ms.
- `node tests/opening.cjs 100`: 100 shared seeds across all policies (`fit` 42.88% win / 20% promo, `training` 49.75% / 23%, `lateCounter` 50.88% / 31%, `lateWhistle` 49.50% / 24%, `recovery` 55.25% / 40%; timing `lateCounter` vs `lateWhistle`: +11 wins / +1.375 pts).

## Special chicken sounds

The [signature audio suite](./signature-audio.cjs) checked 30 distinct waveforms. Each farm sound was shorter and below 42% of its race counterpart's RMS level. Chromium and Firefox played the synthesized effects. The WebKit build without Web Audio used the generated MP3s. All 30 fallback files also passed a playback check in WebKit.

The checks covered the Farm book speaker, farm contact timing and spacing, both lanes activating together, a second heat with one activation, 2× replay, mute, hidden pages and unchanged career records. The existing yard, ability, music and soundscape checks passed. The [comparison video](../design/chicken-sounds.mp4) shows each pair over 37.5 seconds.

## County score and chicken models

Build `b2c33ef31ea0` contains 91 files. The 11,933,087-byte ZIP passed CRC and runtime file comparisons. The packaged game passed [soundtrack checks](./soundtrack.cjs) in Chromium directly from disk and in WebKit under a project subpath. A separate Chromium run installed the service worker, confirmed all 17 MP3s among the 90 cached requests, disconnected the browser and repeated the checks after an offline reload.

The checks cover eight distinct paired themes and ambience loops, switching tracks by panning, returning to a location, the opening film, mute, independent mix settings, hiding and restoring the page, Daily Cup races and held heats. The camera test passed, and the 390-pixel Chromium career reached season two.

The shared chicken model now has bare legs. The refreshed character pack passed validation. The [art regression](./art.cjs) passed 11,520 poses, five meadows and ten viewport widths with no save changes. The [turntable](../design/chicken-turntable.gif) shows both starters from all angles. At 320 pixels the coach hint opens and closes without moving the yard, and its dismiss button works.

## Polish pass — story, soundscape, guide, modes and offline PWA

Build `a2b2c946a752` packages **74 files** (**5,821,677 bytes** uncompressed, **5,068,174 bytes** compressed), including `story.js`/`story.css`, `soundscape.js`/`juice.css`, `guide.js`/`guide.css`, `modes.js`/`modes.css`, `assets/first-flight.mp3`, `manifest.webmanifest`, and versioned `sw.js` (`ctl-pages-a2b2c946a752`, **73 precached entries**). Disk `index.html` stayed untouched (SHA256 `78A2763D73959315B0FBD25001E83C3077E4A0C637F0A5A5B691613443C800EC`). Extracting the ZIP to a temporary directory and serving it locally returned **HTTP 200** with non-empty bodies on **74/74** checked routes (`/`, `/index.html`, `/manifest.webmanifest`, `/sw.js`, and every asset/font/audio/versioned URL).

All 46 `game/*.js` files passed `node --check`. Added tests passed alongside the existing suite:
- [Story tests](./story.cjs): pedigree (founders, 3-gen, compacted ancestors, cycles), marquee drama, Daily Cluck front page + Alumni Watch, Season Almanac (including stale `seasonReport` guard on Season 2 Day 8), and 540×760 `exportCard` smoke test (4 seasons, 512 matches, 50 sales, 293 birds).
- [Soundscape & juice tests](./juice.cjs): headless safety, all 10 stingers, 6 scenes, mute/ambience/volume/birds/`document.hidden` gating, fade-in anchor ordering, `stop()` cheer cleanup, calm and `prefers-reduced-motion` rules, and `juice.css` invariants.
- [Modes & guide tests](./modes-guide.cjs): `standard` byte-for-byte equality with `C.create('Honeycomb')`, all 4 starts (`standard`, `struggling`, `ironman`, `crown`) validated and simulated for 2 seasons each, Season-1 Days 1–8 banners and milestones, `neededSkills` for all 15 breeds, 8 scarf palettes matching `game/pixels.js`, and 7 deterministic `cupTheme` cases.
- [Compaction test](./compaction.cjs) (`Compaction50`, 50 seasons): 2,396 birds created, **1,536 retained**, **860 pruned**; final JSON **1,153,475 bytes** (**162,612 bytes gzip**); `C.storage.validate(s)` passed with zero loss of non-loan player lineage (1,095 ancestors), Hall of Fame retired birds (49), watchlist birds (4), Raised Here honors, or active rosters across all 64 owners.

Extended verification runs:
- `node tests/loop.cjs 200`: 200 farms, 1,600 matches, 685 wins (84 opening), 1,057 live, 549 whistles (78 decisive), 915 losses (340 with new skill mark), 175 farms with rosette, 79 both starters, first award by day `[0, 0, 44, 36, 36, 23, 20, 16]`.
- `node tests/season.cjs 40`: 40 seasons in 4.658 s, 10,240 matches, 2,299 listed, 1,733 sold, 1,307 born, 2 loans, max JSON 985,268 bytes, slowest `compete` 13.43 ms.
- `node tests/opening.cjs 100`: 100 shared seeds across all policies (`fit` 42.88% win / 20% promo, `training` 49.75% / 23%, `lateCounter` 50.88% / 31%, `lateWhistle` 49.50% / 24%, `recovery` 55.25% / 40%; timing `lateCounter` vs `lateWhistle`: +11 wins / +1.375 pts).

## Title and opening

[Opening checks](./front-door.cjs) passed in Chromium at 390 and 1366 pixels, WebKit at 390 and Firefox at 1280. They cover the five shots, pause, resume, skip, replay, keyboard entry, reduced motion, empty and saved slots, switching careers and a direct League link. Resizing through seven desktop and mobile viewports kept the controls visible. The first title had no new farm. Returning to a locked lineup preserved its serialized save.

Build `d386e785eb42` contains 62 files. The extracted archive passed the opening checks in WebKit at 412 pixels under a project subpath and in Chromium at 375 pixels from disk. The offline Chromium [career test](./browser.cjs) also reached season two. The other browser and art scripts use `#/play` for direct career entry. Concurrent tabs, offline storage, a live partner auction and its fair-night hatch passed in Chromium.

[Watch the 14-second preview](../design/opening-preview.mp4) with the original score and race effects. The [audio test](./opening-audio.cjs) passed on Chromium at 320 pixels, Firefox at 1366 and WebKit at 390. It verifies the sound prompt or autoplay, picture and audio sync, pause, mute, resume, skip, volume, replay, natural finish and entering the yard. The extracted Pages build also passed in WebKit on a project subpath at 412 pixels and Chromium from disk at 375 pixels. The stereo WAV and MP3 each decode to 11.65 seconds. The preview holds on the title for the remaining time.

## Heritage and auctions

The [new balance report](../design/auction-balance.md) compares 25 strategies across 32,000 farm seasons. The [rules test](./market-star.cjs) checks the wait, one-time lab pairing, losing and winning bids, related birds, forecast recipes, transfer records, limited funds and award expiry. Previously saved egg plans and completed Heritage hatches imported correctly.

The [browser test](./auction-pairs.cjs) chooses a Frost recipe, changes it to Mimic, wins Marigold, saves a pair with Jasper, reloads, runs six league fixtures, moves a reserve and confirms a 40-coin Mimic egg. It verifies one award after a second reload and season change. The test passed in Chromium at 320 and 390 pixels and from the extracted archive in WebKit at 412 pixels. The ZIP also passed the offline Chromium check at 375 pixels.

## Season investments, Counter and compact controls

The [balance report](../design/season-balance.md) covers 8,960 farm seasons, 3,840 additional seasons testing each purchase separately, the opening policies, the paired Counter test and both league simulations. The [three-season career check](./investments.cjs) exercises eligibility, duplicate purchases, feed reserves, one-time awards, parent records and saved fair plans. Its deterministic fixture gives the test farm an extra 800 coins for construction. All simulations use normal starting funds.

[Season desk](./season-desk.cjs) passed in Chromium at 390 pixels and WebKit at 1366. It checks all three purchases through reloads, a Heritage hatch, 15 type buttons, project groups and ledger search. The [short-screen check](./compact.cjs) passed in Chromium at 320 × 640 with the matchup toggle, both live Counter odds, saved result, full heat table and auction filter. The previous build supplied 37 career checkpoints, all of which passed import validation. The final checkpoint continued into another season.

## Previous farm desk and economy checks

The [balance report](../design/balance-after.md) compares the farm desk release with its predecessor and includes the methods, 38 opening strategies and four multi-season career policies. The [farm checks](./homestead.cjs) cover saved pasture membership, feed, co-op trades, fixed-price recruitment, shift payments, a full knockout bracket, contracts, stamp consumption, nine projects, retirement, actual inherited stats and six live calls in both lanes.

The [browser path](./farm-desk.cjs) signs a contract, recruits a Dragon, visits pasture, reloads, returns the recruit, races a Cup round and reloads at a live gate before using Signature. It checks the resulting odds and effects, one settlement and the imported save. It passed in Chromium at 1280 pixels, WebKit at 412 and Firefox at 320. Another check imported 36 checkpoints from the previous build and continued the career. A 75-season run completed 19,200 fixtures and 2,442 hatches.

## Race effects and colors

The [signature tests](./abilities.cjs) check 270 original combinations of type, Pep, skill and ground, plus 33,600 cases for the ten new types. The latter cover both whistle orders, every course, five Pep levels, two streak states and both lane perspectives. The tests also compare the four palettes for each type in isolated race and walking effects. All four color choices produced identical ratings, odds, rolls, winners and payouts in the controlled match. Invalid sets, Classic chickens, rivals and locked lineups were rejected. The rematch kept its original Pep. The Afterburn regression checks 152 side views across four color sets, both directions and the takeoff and landing of a jump. The first and last frames of all fifteen practice loops and fifteen walking previews match exactly. A 75-season simulation completed 19,200 fixtures and 2,442 hatches with save validation.

In Chromium at 1280 pixels, WebKit at 412 and Firefox at 320, all 60 color previews were selectable. Equipping a color survived a reload. A controlled [Dragon and Storm race](../design/race-powers.png) showed both bonuses in Dash and only Storm in Forage. After a color change, the 2× replay matched the 1× coached frame pixel for pixel at the same point in the heat. The reduced-motion scorecard showed three stills and four bonus notes. Opening previews and playing replays left the save unchanged.

## Farm book and chicken types

The [development rules](./traits.cjs) cover sixteen hatch outcomes, signature bonuses, recent habits, changing racing builds, training and recovery, project gates and prices, exhibition isolation, one-time rewards, old head-to-head history and invalid optional save data.

The [career playthrough](./dynasty.cjs) uses the seed `Firefly-12`. Barnaby learns Sprinter and wins a rematch, the farm builds three improvements, and Mabel develops Patient. The player remembers the breeding pair early, reloads the game, reaches the fair, pays 45 coins to hatch a Dragon, then selects that chicken and coaches a live race in season two. Checks ran in Chromium at 320 and 1440 pixels, Firefox at 1280 and WebKit at 412. A separate check watched an animated rematch on the oval, skipped to the result, returned to the yard and reloaded without a second award. The [reference board](../design/chicken-types.png) shows six model variations in four poses. The [moving lineup](../design/special-motion.gif) shows all fifteen special chickens from every side. The still and animated previews come from the same [exporter](../design/export-types.cjs).

## Live coaching and first-season goals

[Engine checks](./coaching.cjs) passed 216 live and preplanned comparisons across both lanes. Holds preserved the original rolls, hid future opponent orders and left the ledger untouched. Repeated or retrospective calls failed. The checks also cover mark credit in losses, repeated skills, transfers, season resets, malformed awards and save round trips.

[Browser checks](./live.cjs) used league seed `Willow-13`. Mabel lost heat one, won heat two and entered the third tied. Both chickens whistled. The roll of 40 beat a 40% threshold. With the same opposing whistle, coasting would have left a 25% chance. The tests cover skip, a saved gate, leaving for the farm, one payout, changing tomorrow’s suggested pick, reduced motion, the auction, a day-three rosette and the trophy cabinet. The live flow passed in Chromium at 320 and 1440 pixels, Firefox at 1280 and WebKit at 412.

[Opening-season simulation](./loop.cjs) used 500 different seeds. Each farm chose its most rested starter, breaking ties in favor of the first bird. The script skipped training and auctions, held twice when eligible and whistled only at 1–1. These counts describe this strategy. They cannot measure enjoyment or retention.

| Measure | Result |
|---|---:|
| Opening wins | 221 of 500 |
| Race wins | 1,752 of 4,000 |
| Starts eligible for coaching | 2,713 of 4,000 |
| Last-heat whistles that changed the winner | 201 of 1,363 |
| Lost races that earned a new skill mark | 836 of 2,248 |
| Farms earning at least one rosette | 441 of 500 |
| Farms earning both starter rosettes | 216 of 500 |

Of the 441 first rosettes, 107 arrived on day three and 95 on day four. The practical follow-up is to watch whether people sometimes spend Pep early to chase a mark or simply save every whistle for the last heat.

## Playability

The browser test starts a career, changes the farm name, drills a reserve, explores the standings and directory, pins a rival, resolves eight fixtures and three auctions, inspects a replay, and enters season two. It reloads each decision phase and uses export, import, a second slot and snapshot restoration.

- Chromium passed at 320, 390 and 1366 pixels wide, Firefox at 1280 and WebKit at 412. The browser engines ran on Windows with emulated viewports. Two WebKit runs on the Python preview server timed out on different page reloads. The same season script passed over a separate local Node HTTP server with its 4.5 second timeout unchanged.
- The yard was inspected at 2560 × 1600, ordinary desktop, tablet and phone widths. Width checks from 320 to 2560 found no document-level horizontal scroll. Very small phones need vertical scrolling.
- [County checks](./county.cjs) confirmed that all six locations share a single terrain canvas and appear on the map at 320 × 640, 844 × 390, 768 × 1024 and 2560 × 1600. A mouse drag starting on the barn left the door closed. Dragging from the pasture to the Market and clicking the supply stall opened the correct counter. Wheel zoom kept the cursor over the same ground point. Two emulated fingers doubled the camera scale while the browser scale stayed at one. The suite also checked keyboard navigation, reduced motion, selected entrant, tactic, unsubmitted bid and unchanged career data.
- [HUD checks](./hud.cjs) cover nine sizes from 320 × 640 to 2560 × 1600. The tests check the wallet and day readout, minimap clearance, both weights of the pixel text font, icon paths, a minimum 12 px size for visible text in the sampled screens, standings width, scrolling boards, race button placement on larger screens, selection of a fifth bird, roster arrows and the two-dimensional bounds of the walk area.
- [League Square checks](./league.cjs) open four landmarks and eight pages at seven sizes, including 320 × 640 and 680 × 350. They check access to the last rank, profile buttons, keyboard navigation, reduced motion, saved stories, rival pins, the calendar shortcut, revealed lineups, the scoreboard, results and replay navigation.
- [Location checks](./locations.cjs) use real button clicks at 1440, 1024, 768, 390 and 320 pixels wide. They visit nine destinations, open a bird profile, exercise keyboard entry and Escape, check nameplate positions, confirm reduced motion and compare the career before and after exploring. A live run buys a yard decoration, preserves a draft bid, hatches an egg, finds a pinned replay at the cinema and starts the next season.
- The nested-path test covered all six hash routes and browser history. Storage tests covered concurrent tabs, a 30-day clock jump, unavailable storage, invalid data, reduced motion and offline results. A separate test verified fixed rolls, sealed choices, second prices, transfers, fees, duplicate settlement rejection and ledger reconciliation.
- Twenty seasons of the same commands produced identical decisions, fixtures, public sales and final tables in Chromium, Firefox and WebKit. That comparison covered 240 records per engine, including 5,120 matches each.

- The Daily Cup ran independently of the career. Its code reproduced the played round sequence and an invalid code was rejected. Watchlists, starred news and recovery after a damaged current save passed in Chromium.
- 175 states from the previous live coaching build passed current import checks across yard, lineup, results, sell, bid, receipt, fair and recap. Fifty previously held heats matched after loading under the new rules. Future races can diverge as chickens develop. The 250-season campaign covered 64,000 fixtures. Its largest sampled season-start JSON measured 1,708,132 characters.
- The extracted 54-file build `22d754ab67f3` passed the ability and replay suite at 412 pixels in WebKit under a nested HTTP path. It passed a 375-pixel Chromium career from disk. The 5,248,009 bytes of runtime files compress to 4,693,684 bytes. All files matched the workspace after removing the cache version.
- The optional art pack passed structural validation. The exporter found 240 unique gameplay frames and the validator reported no warnings. See [art review](../AUDIT.md#art-review).

The [flock](../design/flock-preview.png) uses a 3D signed distance renderer with a 192 × 192 reference export. The art test exercises 11,520 pose combinations across sixteen types using the southeast and northwest views, validates five meadow backgrounds and checks the yard at ten viewport widths from 320 to 2560 pixels. The expanded crowns and tails passed all 11,520 checks after adjusting the peck and celebration poses. The shared field of view stayed fixed.

The [3D tests](./volume.cjs) place two differently colored spheres on the same sight line and reverse the camera to check depth. They also verify 48 distinct headings per bird and check 6,144 combinations across the yard, track and profile cameras for both sexes of all sixteen types. In 960 pairwise comparisons of yard silhouettes, ignoring color and translucent shadows, the smallest difference was 7.3% of the combined occupied pixels. The test compares all 120 pairs at four angles both idle and running, with a 6% minimum to catch regressions. Mouse drag, touch drag, buttons, keyboard rotation, tilt and reset passed with no changes to the career.

The [race checks](./track.cjs) cover seven courses, both winners and three margins per heat. They verify continuous lane geometry, all 48 headings, finish order, matching yard and track zoom at 1366 × 850, and the projected paths at eight viewport sizes. Career playback and the Daily Cup left the career state unchanged. The [recorded lap](../design/race-lap.gif) runs for 10.5 seconds.

The [scenery test](./scenery.cjs) checks depth ordering for overlapping boxes and cylinders, renders both worlds from different angles and confirms deterministic pixels and cache reuse. It verifies eight daylight and twilight venues across four divisions, mud, each farm decoration and 21 distinct course props. Career and Daily Cup reduced-motion views each showed the track and all three heat models at 390 px. No physical phone timing was measured.

The interactive yard test verifies that every canvas layer lands on whole pixels at its native resolution. It checks roaming and pecking, free grain, direct touch selection, a second tap for the profile, county zoom, building shortcuts, reduced motion and byte-for-byte career state equality. Three five-bird groups covered all fifteen special types. Each run sampled 150 positions per bird, scattered grain twice and checked trail expiry during inspection. The test detected no boundary or separation violations.

## Historical economy test

These figures predate the new career systems. See the [latest 100-county run](./balance-results.json) for current measurements.

Before the Farm book and type bonuses, the economy run used 100 independently seeded counties over 100 seasons each, totaling 2,560,000 matches. The human seat used the morning, whistle and fair planners, skipped listings and bid on the first affordable lot on day two. The other 63 seats followed their own styles. The last 50 seasons supplied the activity measures. These are simulations under one policy, not player research.

| Measure | Result |
|---|---:|
| Final wallet, median | 478 coins |
| Final wallet, 90th percentile | 1,014 coins |
| Net wallet change across 6,400 farms | +1,485,871 coins |
| Mature owner listings sold | 44,052 of 140,059 (31.45%) |
| Mature hatchery sales | 43,767 |
| Farms buying at least once per mature season | 25.45% |
| Mature farm-seasons needing feed relief | 0 of 320,000 |
| Mature farm-seasons with only loans for three or more years | 28.06% |
| Mean retirement age of permanent birds | 4.89 seasons |
| Mean share of titles held by the top farm in a county | 3.41% |
| Mean compressed final save, measured with gzip | 116,320 bytes |

The mean titles per simulated farm were 7.53 for breeders, 7.12 for streak chasers, 7.00 for collectors, 5.80 for tacticians, 5.58 for dealers and 4.21 for thrifty farms. The scripted human seat used a different market policy. These figures describe the tested populations and do not isolate the effect of a strategy.

The first version of the market sold 24.9% of owner listings. The revised policy asks 90% of value on a typical first listing. A cash-strapped simulated seller or one relisting the same unsold bird the next window asks 75%, matching the hatchery. Both use the normal reserve limits. The earlier market adjustment raised clearance to 31.1%. The latest run includes changes to rival tactics and budgeting. All three mature league measures passed the thresholds in the design document. The smallest margin was 1.45 percentage points above the minimum rate for sales by owners. Loan dependence still deserves observation in human playtests.

## Scope

The shipped career uses plain browser JavaScript with no build requirement. Matches share a procedural track with four tier treatments, fair lanterns and movement and commentary by heat type. The player can coach live, preplan, watch, skip or use a static scorecard. The first launch enters a named starter farm directly. Settings holds the other slots and import control. A rested entrant is preselected each morning and can be changed until lock.

The Daily Cup has local bests and replay codes. There are no cloud saves, live networking or guaranteed offline relaunch. The tests do not certify every real device, storage quota mode or long-term human strategy. No public site was deployed.
