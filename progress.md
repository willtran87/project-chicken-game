Original prompt: can you use antigravity cli, neon 4, extra high effort and swarm to implement chicken tycoon league based on the game design document as a fully playable static github pages game with simulated multiplayer?

Building from CHICKEN_TYCOON_LEAGUE.md. Existing design files are retained. The playable site uses local assets and plain browser JavaScript.
## Implementation

- Used five Antigravity CLI workers on Gemini 4 Neon at extra-high effort for the bird genetics, market, rival planning, storage and SVG artwork modules. Integrated the modules with the shared rules, screens, match playback, controls and local assets.
- Implemented an eight-day career with 63 simulated opponents, four tiers, training, streaks, auctions, genetics, promotions, the Golden Egg, pinned replays, a local newspaper and three recoverable saves.
- The two landscape prompts are recorded in assets/artwork.md. The deployed bundle includes local fonts and icon licenses. No game action calls a hosted service.
- Added a GitHub Pages package at Chicken-Tycoon-League-Pages.zip. Extracted it and exercised the game from the local entry point. No repository changes were published.

## Verification

- Used the develop-web-game Playwright client, window.render_game_to_text and window.advanceTime. Inspected match and yard screenshots at high resolution, desktop and mobile. Checked geometry from 320 to 2560 px and ran the nested-path career tests on Chromium, Firefox and WebKit.
- A 20-season cross-engine replay comparison passed. Tested concurrency, recovery, blocked storage and offline match resolution. The full economy test covered 100 counties × 100 seasons with an owner listing clearance rate of 31.1% after adjusting simulated repeat listings.
- Reproduction instructions and results are in README.md and tests/RESULTS.md.

## Follow-up notes

- Run human playtests on specialist selection and the risk of carrying a streak. Keep an eye on prolonged loan dependence and whether new players can anticipate day-eight breeding costs.
- The career ships with a shared arena. Additional venues, Daily Cup, replay sharing and offline relaunch remain possible extensions.

## GDD audit and procedural isometric art

The second request asked for an audit using Antigravity CLI, Gemini 4 Neon, extra-high effort and a swarm. The follow-up requested high-resolution, procedurally generated isometric pixel art. Prior package preserved for migration testing. Six specialist sessions covered planners, birds and the market, storage, replay, the Daily Cup and terrain. Three sessions reached the CLI time limit. Terrain was already on disk, while I implemented the market and persistence corrections directly.

Added four-way chicken sprites and action sheets, procedural scenery, Daily Cup and code replay, archived stories, recognition and family details, market watchlist, better Pep and financial forecasts, safe import previews, secondary-tab locks, corruption recovery and real four-hour return summaries. Verified a 250-season run, a 100-county balance test, daily challenge isolation and backup restoration. See tests/RESULTS.md for the final checks.

## Final release verification

Reworked the wing strokes and tail counterbalance. Rebuilt the character pack with 240 unique frames. The validator returned no warnings or errors. The final versioned ZIP contains 28 files. The extracted site passed the Chromium 375-pixel career run. Firefox and WebKit passed the subpath tests. The final Playwright client ran through lineup and the yard and race captures were inspected. The current follow-up list is in AUDIT.md. Daily Cup and replay codes are implemented. Original landscape files remain for reference only.


## Character art feedback

Redrew the procedural birds at native 192 × 192 resolution with distinct tails, combs, wing markings, new poses and articulated pecking. Replaced portrait rays with five procedurally rendered meadow scenes, added idle stretches and blinks with a reduced-motion option, and adjusted the farm, track and stage artwork. The export regenerated 240 distinct frames. Validation passed without warnings. The new tests/art.cjs caught and verified the fix for rear peck clipping, checking 720 pose combinations and ten viewport widths. Updated design previews and rebuilt the Pages archive.


## Isometric yard

Replaced the hero banner and cards with a 2:1 farm drawn in a canvas, using the saved roster and purchased decorations. The birds walk, stop to peck, avoid one another and respond to scattered grain. Tapping a bird picks an entrant, tapping the selected bird inspects it, and the barn and windmill link to the Nest and Market. A stationary roster supports training, banking, keyboard controls and reduced motion. Fixed a bridge layering issue, shifted trees off the water and gave each bird an early first walk.

Verified tests/yard.cjs including motion, five residents, touch, navigation and unchanged career data. Ran the browser client, inspected the scene and responsive UI, and ran art, feature, persistence and season browser tests. Saved design/farm-walk.gif and design/yard-preview.png. Rebuilt and extracted the 31-file Pages ZIP and tested a full Chromium season from disk.

## Raymarched chickens

Replaced the flock drawings with jointed 3D SDF models and a JavaScript orthographic ray marcher. The pasture turns the birds through 48 headings with a stable foot pivot. Profiles support a full turn, tilt and reset by dragging, tapping the buttons or using the keyboard. Career and Daily Cup runners share a lower course camera. The farm and track backgrounds remain illustrated.

Checked direction boards, poses and live screenshots, fixed the scarf on the peck, adjusted comb framing and leg-band contrast, and differentiated the start of the peck from idle. The optional animation-draft pack passed validation with 240 distinct frames and no warnings. Updated the export scripts and previews, including design/chicken-turntable.gif.

Passed tests/volume.cjs (depth, 384 view and pose combinations, controls), art.cjs (720 poses), yard.cjs, features.cjs, persistence.cjs, the web-game client and season playthroughs in Chromium, Firefox and WebKit. Extracted and played the 33-file Pages ZIP in Chromium at 375 px. Physical phone performance remains unmeasured.


## Raymarched farm and racetrack

Extended game/sdf.js to support rectangular views, rounded boxes and tapered cylinders. Added world.js, models.js and obstacles.js. Replaced the original landscape and pasture painters, SVG obstacles and CSS finish line. The farm includes a moving 3D rotor, all three decorations and a cut riverbank. Career and Daily Cup use four venues, fair lighting and all 21 SDF props, including the reduced-motion results. Preserved the farm controls, fixed projections, save data and league rules.

Inspected the live farm, all venues, props, mobile Cup and reduced-motion views, and alternate camera angles. Updated design/yard-preview.png, flock-preview.png, race-preview.png and farm-walk.gif. Added the optional design/export-world.cjs and world-sweep.gif camera study.

Passed tests/scenery.cjs, yard.cjs, volume.cjs, art.cjs, features.cjs and persistence.cjs. Played browser seasons at 1366 and 390 in Chromium, 1280 in Firefox and 412 in WebKit. Verified the 36-file Pages archive and an extracted season at 375 in Chromium. The web-game client exercised grain and moving birds. Physical phone performance remains unmeasured.


## Consistent farm scale

Scaled every roaming bird to 0.36 world units per model unit, using the barn doors as a size reference. Farm birds now use the scenery's shader and cast directional shadows on a transparent ground plane. Each cached tile is drawn at one raster pixel per source pixel for both two- and five-bird flocks. Matched the stride, markers and labels to the new scale and kept a minimum tap area on phones. The profile and race cameras keep their close-ups.

Checked desktop and phone yard layouts, updated yard and camera sweep previews, and ran the web-game client. tests/volume.cjs checks all 48 directions for both birds using the real farm renderer. tests/yard.cjs verifies pixel alignment and no layer resampling during motion, grain, touch and five-bird tests. The extracted Pages ZIP passed a Chromium season at 375 px.


## Playfield layout

Reframed the live farm behind a wood and brass HUD. Added raymarched dock and yard icons, calendar and newspaper dialogs, a matchday ticket, and a horizontal flock strip that follows the entrant. On compact screens the ticket sits below the farm. Other tabs scroll inside framed boards with room for the dock. Preserved selection, training, bank, sound and save controls.

Updated the desktop and phone previews and the walking clip. The web-game client exercised grain and movement. The HUD regression passed at seven sizes. The yard, art, volume, scenery, features and persistence checks passed. Career runs passed in Chromium, Firefox and WebKit. The 38-file Pages archive passed a fresh season from disk in Chromium at 375 px.

## Isometric racetrack

The farm and track now share the 30° camera, 2:1 projection, world materials, 0.36 bird scale and two raster pixels per world unit. Replaced the side view with a two-lane circuit, marked timing gates, striped grandstands, trackside spectators and a Golden Egg infield. The three independently scored heats make a continuous lap. Career races and the Daily Cup use the same path and articulated 48-heading bird renderer. Reduced-motion scorecards show one cropped view per timing gate.

Verified the seven course paths and finish orders, paired camera scale, controls and runner clearance at eight sizes, desktop and mobile captures and the 168-frame race clip. Scenery, volume, features, yard and HUD tests passed. Career checks passed in Chromium, Firefox and WebKit, including a clean WebKit retry after a mid-write script reload. The 40-file static distribution passed a Chromium season from disk at 375 px.

## Matchday layout and interface art

Combined the ticket and roster in a responsive matchday board, with an actual venue preview, lineup action and earnings. The tactics board groups the heat comparison and whistle choices. The scorecard shows heat winners with lane colors. Added an auction calendar, nest and trophy models and a paddock for the interactive viewer.

Generated wood, brass, paper, coins and skill symbols in game/interface.js. The interface uses the original Coop display alphabet from design/coop-font.py. Utility SVGs, the startup mark, small text fonts and the prebuilt Coop font remain local assets. The farm and oval share scanline foot rings. No career or match roll changes.

Verified the nine-size HUD suite, movement, Daily Cup, poses, 3D viewer, track, scenery, storage and browser careers. WebKit exposed a ResizeObserver loop on adding a third chicken. Measurements now run after arrow layout, with resize writes in the next frame. A rerun passed. The web-game client scattered grain and reported the yard state. The extracted 43-file archive passed the Chromium season at 375 px. No remote deployment.

## Pixel text and controls

Added original regular and bold Coop Text faces, extended the display face and included accented Latin letters, replay punctuation and tabular text digits. Switched the HUD, forms, league, racing and Daily Cup to the new type. Replaced line art with original pixel icons and refreshed the dropdown, details, slider and crest controls. Moved the ranking reason below the farm on narrow screens so the score and award fit. Kept legacy font and license files together in the source tree and excluded them from the Pages build.

The HUD suite checked visible text, both font weights, filled icon runs, and table clearance at nine sizes. Inspected 320 and 390 px layouts, full rosters and settings. Chromium and Firefox passed the career test. Two WebKit runs exceeded 4.5 seconds on unrelated reloads with the Python server. The same test passed with a local Node HTTP server at the same timeout. Yard, volume, track, Daily Cup, persistence and the web-game client passed. The 38-file ZIP passed a Chromium career from disk at 375 px. Updated yard, tactics and race previews. No deployment.

## Interactive village

Added the Market, Nest and Clubhouse to the procedural 3D world with separate landscape and portrait layouts. Each has three keyboard and pointer destinations plus live birds from the career. The Nest switches to lantern light on fair night. Existing decisions open the relevant counter automatically. The worker and local file fallback share the same model builder. Added the gavel glyph, updated the guide and saved previews of each location, the auction counter and the mobile Nest.

Visual review caught a crop bed crossing the stream, a gap behind a narrow map and a layout change when opening counters at 1024 pixels. Adjusted scenery, camera coverage and the breakpoint. The web-game client reported the Market and its visitors. Checked complete views with separate browser captures. The HUD, yard, track, features, persistence, art, volume, scenery and location suites passed. Browser careers passed on Chromium, Firefox and WebKit. The location test also passed against the extracted Pages archive served at a project subpath, and the archive passed the Chromium career test directly from disk at 375 px. Verified build b8ab7a50627e with 42 files. No public deployment.

## League Square

Added four interactive landmarks to the League with the existing raymarched village pipeline and camera. The public record board uses a small pass for the season digits. It counts the seven regular fixtures. The six spectators are decorative. Two moving birds show career profiles and switch to the revealed lineup after lock. The standings, rankings, schedule, results, directory, newspaper and saved pages now open in the matching counters. Calendar and news shortcuts still work.

Adjusted the fence, plaza markings, compact division selector and short landscape layout after visual review. Saved desktop, standings and phone previews. The web-game client opened Standings and reported the scene and moving birds. The League suite passed at seven sizes on the project and the extracted archive served from a nested path. The other location, HUD, features and persistence tests passed. Browser careers passed on Chromium, Firefox and WebKit, and the extracted ZIP ran through a Chromium season at 375 pixels from disk. Verified build cbfbc4c85864 with 43 files. No public deployment.

## One continuous county

Replaced the location dock with a single pan and zoom camera and a clickable minimap. The six locations share one SDF depth pass, road network, shoreline and river. The camera works with mouse, touch, wheel, keys and the overview. A focused counter or match board stays connected to the current decision. The map does not issue game commands. The terrain exporter and versioned image keep the static build responsive. Birds, decorations, course props, mill and scoreboard remain dynamic.

Reviewed the full island and pasture at 2560 × 1600, the desktop counters, the narrow phone signs and short landscape controls. Corrected the western shoreline and moved orchard planting outside the crop beds. Replaced the separate village worker. The web-game client read the county state and captured the transparent moving layer. Full-page browser screenshots verified the composed map and controls. Passed county, HUD, yard, League, locations, track, art, volume, scenery, Daily Cup, persistence and cross-engine reproduction tests. Season checks passed in Chromium, Firefox and WebKit. The final 46-file build 7ab1ef274c4f passed the county checks on a project subpath and the Chromium career from disk. No public deployment.

## Gameplay pass — live calls and chicken goals

A playthrough exposed two gaps. The default first fixture could never be won, and the player had no decision once a race began. Fresh farms now get their own seed unless the owner supplies one. Added optional live holds with saved gates and the same three rolls, AI calls and Pep rules as a preplanned race. Added the whistle impact report, seasonal All-Rounder rosettes, effective skill previews and a suggested pick for tomorrow. The engine comparison test passed 216 live/quick outcomes. Verifying browser flows, presentation, season simulation and the packaged build.

Validated the live controls in Chromium at 320 and 1440, Firefox at 1280 and WebKit at 412. Willow-13 reproduced a tied final heat, a whistle that changed the result, an editable next starter and a day-three rosette after a trip through the Market. Adjusted the camera framing so it stays put between calls, condensed the phone result and added a prompt naming the last skill. Captured updated tactics, coaching, phone, scorecard and rosette previews in design. Checked 175 older saves and five seasons of outcomes against the prior runtime. The 250-season campaign covered 64,000 matches. The 500-farm opening simulation produced 197 decisive whistles and 840 losses with fresh skill marks. See tests/RESULTS.md for assumptions and counts.

The 48-file Pages ZIP, build 23b28b42346b, passed the county and live tests under a project path and a Chromium season from disk. No public deployment. Next human playtest should check whether players understand the save and Pep tradeoff at a gate, choose to use a whistle before the final heat, and decide on their next bird after a loss.

## Farm book and breeding progression

Added an editable per-chicken build, recent habits, traits, five special chicken types, directed eggs and a farm discovery book. Farm rivalry series persist beyond the replay window. A challenger can spend 1 Pep once a season for an exhibition on the last shared course. The three improvements are modeled in the county with the same 3D SDF pass as the pasture. Tested 250 seasons and 500 opening farms, plus the HUD, counters, gameplay skill client and the previous live coaching test. Verifying the full season with rematch, all improvements, directed Dragon hatch and a live race in season two. The reference board in design/chicken-types.png is rendered directly from the articulated game models.

The Firefly-12 journey now includes saving the early Dragon egg plan, reloading it, three permanent upgrades, switching a trained build, hatching Spud and taking Spud through a live gate. Verified the animated exhibition and instant rematch, the type board and 4,320 pose checks. The NPC validator still passes for the separate original reference package. The five new types use the articulated runtime model only. An older build comparison imported 175 saves and preserved all 50 held heats checked. The current 51-file Pages build 171ace3ad44a passed the WebKit Dragon and live suites on a project subpath and a Chromium career from the extracted ZIP. The runtime files match the package. No public deployment.

Next playtest should check whether players notice the training-to-egg connection, rotate to manage Pep before a rematch and pursue the two advanced breeds. Keep an eye on the strength of double Dash builds versus a Forager rotation. A new long-run market balance study would be useful before changing lot prices. Current career testing validates the simulation and save flows, not player engagement.

## Special flock silhouettes
Reworked the five special types on the existing articulated chicken rig. Their anatomy, palettes and motion now differ from head to tail. Faceted crystal and lightning solids go through the same signed-distance depth pass as the rest of the county. Kept the Classic model, shared scale, camera and simulation rules. Checked 1,152 views and fixed a tight Bloom peck and Phoenix celebration. Testing small shadows, all type and sex combinations in the rotating viewer, and recognition without color.

Finished the flock art pass. Dragon, Bloom, Frost, Storm and Phoenix have animated crest, wing and tail geometry in game/pixels.js. Thin features now cast continuous moving shadows, with no shadow from Storm’s tiny electric sparks. Adjusted the Dragon and Bloom celebration head joint after the stricter portrait test. The final tests passed 4,320 sprite poses, 2,304 camera and pose combinations, 120 pairwise silhouette comparisons at yard scale, seven courses and all 48 headings. The closest silhouette pair differs by 9.3% in occupied area. The six hatch and ability rules, the standard gameplay client and the Firefly-12 Dragon campaign passed. The skill capture is a transparent moving layer, so full-page Chromium captures were also inspected. Run node design/export-types.cjs for the board and six-second preview.

Rebuilt the 51-file Pages ZIP, build 1a4c96809e15. Compared its contents with the source after removing the build query parameter. WebKit at 412px passed the Dragon career and live checks on the extracted nested site. Chromium passed a 375px career from the extracted file. No public deployment. Suggested next playtest is recognizing a rival’s type at the default race zoom from the rear. No open test failures.

## Race effects and color sets
Centralized the breed ability check used by scoring and race playback. Added four nine-tone palettes per special chicken, including its original, and stored selected colors separately from breeding genetics. Race records preserve the pre-cost Pep and colors. Added the Farm book and profile preview, an equip command, and a deterministic two-layer race renderer for five signatures. Testing art direction, triggers, preview sizes, storage and replays.

Finished Flame Jet, Wildflower Trail, Ice Spires, Chain Lightning and Rebirth. The Farm book Types page previews every palette. Special birds in Flock and the profile can equip a free set in the yard. Race colors persist through reloads, while recorded heats use starting colors and energy. The scorecard and reduced-motion stills show bonuses. See design/race-effects.gif and design/feather-colors.png, generated with design/export-effects.cjs.

Passed the 270 rule combinations, all 20 previews, equip and replay in Chromium, WebKit and Firefox, a 40-season simulation, live coaching, transactions, traits, 4,320 portraits, seven tracks and the standard skill client. The 52-file Pages ZIP 5aecd0597017 matches the source. WebKit at 412px passed the abilities and Dragon career checks against the extracted project path. Chromium passed an offline season at 375px. No public deployment or unresolved test failures. For a future player test, check how easily people spot which ability triggered when the two lanes overlap at 2× speed.

## Race effect polish
Replaced the mouth jet with Afterburn. Two jets stream behind the wings with the lane curvature and the runner’s jump. Removed the foreground fire pass. The new half-unit raster matches the birds, grows flowers and ice on fixed positions, and projects the Phoenix wing fan from the shoulder frame. Refining previews and checking turns, reduced motion, speed and replays.

Completed the five effects on the native pixel grid and built the moving preview from a looping SDF section of the home straight. All four Dragon color sets stream from the wings. A final range check caught and fixed an out-of-palette value in the brightest flame cores. The actual Dash rule and race timing are unchanged.

Ran the art preview, standard web-game client and seven-course regression. Checked the controlled Dragon and Storm heat, 152 Afterburn views, all 20 color choices, five seamless preview loops, reduced motion, reload and frame equality at 1× and 2×. The ability suite ran in Chromium, Firefox and WebKit. The 52-file Pages build 1ef09369837c matched the source and passed the packaged WebKit ability suite on a project subpath and the Chromium offline career. Refreshed design/race-effects.gif and the in-game captures. No public deployment.

## Subtle farm effects
The five special chickens now leave short-lived color-matched marks on actual steps. Shared the race drawing helpers with a small 64px pasture tile. Only transient movement actors hold marks. Checked the 20 original race palettes for frame equality after extracting the shared renderer. Improved visibility from the front and tested the farm at normal and reduced zoom. Verified grain, hover expiry, idle, motion preferences and unmodified saves.

## Expanded special flock

Added Ghost, Clockwork, Tide, Crystal, Vampire, Mushroom, Celestial, Mimic, Celestial Dragon and Eclipse Phoenix on the articulated 3D rig. Each has four palettes, a distinct animated race signature, subtle footsteps and an egg recipe. The last two need advanced pairs for their first cross. The book offers a Farm walk preview alongside the race preview. Scoring, rival plans, rematches and replays use shared ability conditions. Saved activations keep the original streak, whistle and opponent-dependent results. Earlier type IDs and original matches still work.

Checked 11,520 poses, 6,144 camera combinations, 960 silhouette comparisons, all 16 hatch outcomes, 33,600 new trigger cases and all 60 color choices. Adjusted the large wings, Mimic’s mask and Celestial’s halo. Ran the full yard, track, signature, transaction, career and standard web-game client checks. The client captures a transparent layer, so inspected full browser frames as well. Watched both effects in a Clockwork versus Crystal heat. The 75-season run completed 19,200 matches. The 54-file ZIP 22d754ab67f3 matches the runtime and passed the WebKit project subpath and Chromium offline career checks. No deployment.

Use node design/export-types.cjs and node design/export-flock-effects.cjs to refresh the preview boards and animations. The second exporter serves the terrain and page from the same local origin inside Playwright for canvas export. Future player feedback could check whether the advanced crosses feel achievable over a multigeneration career.

## 2026-12-27 · Career balance and farm desk

Implemented the eight career changes. The shared home rules and the player interface live in game/homestead.js and game/homestead-ui.js. The league remains fully local. The yard opens the desk beside Farm book. The Harvest Cup and the independent Daily Cup use different UI commands. New construction uses the county’s existing 3D renderer. Farm work and contracts settle with the league fixture. The fair handles pasture aging, stamps and optional lab focus.

Rebuilt Chicken-Tycoon-League-Pages.zip with python design/build-pages.py. The archive verified 56 files, build af66c978bdd7. Tested the extracted ZIP in WebKit at 412 pixels from a project subpath and offline in Chromium at 375. The desk flow also passed at 1280 in Chromium and 320 in Firefox. A queued flock scroll after tab changes was fixed. Rechecked Daily Cup codes and isolation after correcting a command collision. The HUD, persistence, deterministic cross-browser results, live coaching, ability effects, traits, transactions, legacy imports, 75-season career and farm integration checks passed. The development client reached lineup from the game’s play button. Inspected captures of the new dialogs, construction, pasture, call odds and receipts.

Full methods, counts and remaining balance questions are in design/balance-after.md and tests/RESULTS.md. The final 100 × 100 league simulation measured 83.95% owner clearance, 0.60% prolonged loan use, 17.53% coasting among eligible AI starters and no mature-season relief. Also ran 1,680 mature auction windows, 38 opening policies across 420 shared seeds, the 500-farm opening test and four career policies over 64 seeds and 20 seasons. Three-shift contracts initially completed automatically on developed farms. Adding matching heat wins yielded 85–89% completion in mature seasons. Next playtests should examine late-game cash, budget auction bids and how players time Counter. No public deployment.

## 2026-12-27 · Season investments, Counter and compact controls

Starting in season three, Desk → Season offers the Relay Shield (55), one veterinary recovery (30) and a Heritage pairing at the breeding lab (70 extra only on hatch). The Shield uses real league results after entry. Win with three different chickens and cover all three heat skills. Heritage keeps eligible retirees in the Hall and records their one offspring. Saves, annual summaries, dashboards, fees and the procedural farm trophy reflect these decisions. Counter gives +6 against a simultaneous whistle and +2 otherwise. Both live odds are visible in More calls. Older replays retain the boost they recorded.

Reduced scrolling with a six-part desk, a 15-chicken type grid, project categories, collapsible help, sticky headings, paged lists, filtered auctions and more compact race screens. At 390 × 844 all 13 checked fresh-career dialogs fit. At 320 × 640 tested lineup details, Counter odds and reload, race actions and bidding. Expanded content and fuller profiles can still scroll.

See design/season-balance.md for methods, new results and limits. Ran 40 opening policies over 420 seeds, a 2,100-seed Counter comparison, 64 × 20 seasons for seven career policies and three separate purchases, 100 × 100 league control and 28 × 40 auction control. Repeating the seven-policy run gave the same output. Mature Forage and Gather eggs farms that used the options averaged 451 and 447 coins. Timing Counter delivered 124 extra wins in 16,800 races compared with timing Whistle. Heritage had the biggest impact on breeding. Watch how often players still shop for a partner once the lab is built.

Verified 37 previous-build save checkpoints and ran the direct rules tests, 500-opening loop, 75-season career, desk, HUD, locations, abilities and live-race checks. The web-game client reached lineup. Inspected phone and desktop browser captures. Built and verified Chicken-Tycoon-League-Pages.zip with 58 runtime files, build 84b0058c7c89. The extracted archive passed a WebKit 412-pixel subpath career test and offline Chromium 375-pixel check. No public deployment.

## 2026-12-27 · Heritage and the auction loop

Added two resting fairs after a Heritage hatch, an auction Pairs view with live compatible mates, and a one-use Market Star benefit when breeding an auction recruit after a league win. Added three partner-shopping policies to the simulation and started the paired reruns, alongside league and auction control runs. Checking the receipt, race and egg decisions on small screens and across reloads.
The final 25-strategy comparison covered 32,000 farm seasons. With the new wait, the three active jobs averaged 63.4% mature seasons with an egg when skipping auctions. Bidding for missing partners raised this to 80.4%, with an auction recruit as a parent in 45.1% of all measured seasons. The 2.56-million-fixture league test sold 83.86% of owner listings. The nine main auction strategies reproduced identical results on a second run. The remaining playtest question is access to specific rare partners on a Care budget. See design/auction-balance.md and tests/RESULTS.md.

The Pairs target selector, Market Star win and fair-night price were tested with a live browser career through multiple reloads and inspected at mobile sizes. Older Heritage plans and completed pairings imported and advanced. Confirmed the rules, transfer and save tests, 75-season campaign, desk, locations, compact controls and web-game client. Rebuilt and verified the 58-file Pages ZIP, build 9c6ea4f00083. The release passed the extracted WebKit 412 auction career at a project subpath and offline Chromium 375 smoke test. No public deployment.
## 2026-12-27 · Title screen and cold opening

Added a procedural daybreak, Golden Egg, start, sprint and photo finish. The film leads to a moving farm portrait and custom pixel lettering. The title can start or resume play, switch careers, import saves, replay the film and change settings. Returning from Settings stops the county and releases the active slot. Normal location links and refreshes still restore play directly. The opening uses a separate random stream and animation clock. Reduced motion goes to a still title. The web-game client captured the intro and reached the title. Checking the extracted build and the audio preview.

Validated intro, controls, layout, direct links and save continuity in Chromium, WebKit and Firefox. Imported a test career from the title, returned to the menu and used a second tab to lock the lineup. Continue in the first tab reopened that lineup. The release passed the opening test unpacked at a WebKit project subpath and from disk in Chromium, plus a full offline season. Build d386e785eb42 has 62 files. Exported design/title-screen.png and design/opening-preview.mp4 with 420 frames and the game sound effects. The MP4 is a preview only. No public deployment.

## 2026-12-27 · First Flight

Scored the 11.65-second cold opening. Sound generated the instrumental and field sounds. Recut the rooster, wings and crowd, layered the existing race effects, and exported the stereo WAV master, 276,261-byte runtime MP3 and 14-second preview. The original WAV pairs and continuation files are private and outside the site. The mix can be rebuilt with design/mix-opening.cjs and the two source WAVs. The video exporter uses the packaged MP3.

The player honors mute and the new opening volume. A browser blocking autoplay gets a Play with sound prompt. A local copy of the track handles static servers without byte ranges. The player uses the direct URL if needed. Checked pause, resume, mute, skip, volume, replay and end of film in Chromium, Firefox and WebKit. In a full Chromium playback, the audio clock was within 60 ms of the picture at each cut. The web-game client confirmed audio playback. Listened to the source recordings, mix and final preview. The Pages ZIP passed from disk in Chromium at 375 pixels and under a project path in WebKit at 412 pixels. Verified all opening files in the archive against source. No public deployment.

## 2026-12-27 · Storytelling, soundscape, onboarding, modes and offline PWA

Added four modular client enhancements without altering standard `C.create()` RNG draws or breaking legacy saves:
- **Storytelling** (`game/story.js`, `game/story.css`): 3-generation interactive pedigree tree, contextual pre-match marquee drama banners, illustrated Daily Cluck front page with Alumni Watch, Season Almanac awards, and 540×760 PNG Champion Trading Card export.
- **Audio & Juice** (`game/soundscape.js`, `game/juice.css`): procedural Web Audio ambience across 6 scenes (with `ambience` toggle and `document.hidden`/mute cleanup), 10 distinct stingers, non-blocking race clash banners, and cosmetic yard cheer button/emote (respecting `calm` / reduced motion).
- **Onboarding & Modes** (`game/guide.js`, `game/guide.css`, `game/modes.js`, `game/modes.css`): dismissible Season-1 Day 1–8 coach banner, Season-3 and advanced-breed milestones, pinned breed recipe tracker across Farm book/training/Market Pairs, 4 career starts (`standard`, `struggling`, `ironman`, `crown`), 8-color team scarf picker, `fastGfx` portrait resolution cap, Daily Cup theme headers, and a pinned Hall of Fame legend badge in the pasture.
- **Opening-screen polish**: `body.calm` sync in `opening.js`, `maximize` icon fix in `frontSettings()`, clean lock release and guarded `history.replaceState` in `toTitle()`, and updated help copy (`Phoenix or Eclipse Phoenix`, `Tide`).
- **Offline PWA, CI & Compaction**: updated `design/build-pages.py` to generate `manifest.webmanifest`, a versioned offline `sw.js` (`ctl-pages-<build>`), deterministic ZIP timestamps, and bundle `assets/first-flight.mp3`; added `.gitignore`, `.github/workflows/ci-pages.yml`, and `tests/compaction.cjs` (50 seasons).

Verified build `a2b2c946a752` (74 files, 5,821,677 bytes, 5,068,174 compressed, 73 SW precached entries, 74/74 HTTP 200 over an extracted static server). All 46 `game/*.js` files passed `node --check`, along with the full rule/feature suite (`story.cjs`, `juice.cjs`, `modes-guide.cjs`, `compaction.cjs`), `loop.cjs 200`, `season.cjs 40`, and `opening.cjs 100`. No remote push.
## 2026-12-27 · County music and chickens

Added eight original themes and eight field recordings from Sound. Tuned and checked the loops, exported the listening tour, wired in the mixer, camera transitions and race changes, and packaged the tracks for offline use. The soundtrack tests cover separate toggles, volume persistence, both cup and league play, live coaching, free pan, title playback, and silence under the cold opening.

Removed the brass leg ring from the shared raymarched model and regenerated the optional character pack, breed preview and opening movie. The numerical identity and five-win awards remain intact. The display now calls the award a gold medal. The regenerated character pack passed validation without warnings.

The final Pages archive is build `b2c33ef31ea0` with 91 files. Chromium passed offline after caching the 17 MP3s and reloading, as well as directly from disk. WebKit passed on a project subpath and Firefox passed the soundtrack suite. The art test passed all 11,520 poses, five meadows and ten viewport widths without changing the save. It waits for the county camera to reproject after a resize before measuring. The Season 1 coach is a tappable hint over the yard, keeping the birds and their controls aligned. The camera, mobile career, story, guide and soundscape checks all passed. The turntable now shows the revised legs.

## 2026-12-27 · Chicken League

Renamed the game and design documents, updated the pixel logo, share cards and install name, refreshed the title image and opening preview, and rebuilt Chicken-League-Pages.zip. Keep the original database, slot lock names and replay codes for compatibility.

Checked the desktop and phone menus and the yard in Chromium. The previous build's saved lineup resumed with identical data. The opening, Daily Cup, recovery and story tests passed.

## 2026-12-27 · Breed sound effects

All 15 powers use their own non-musical procedural sound. Race playback uses the same activation check and held/replay heat data as the visual cue. Walking versions play only when a real walker leaves a mark in view. They are shorter and quieter, with a shared 1.65 second gap and individual cooldowns. No gameplay randomness or save fields were added.

Farm book → Types has a speaker for the selected mode. Automatic steps use Chickens and Ambience. The manual previews and race cues use Chickens. The 30 media-only fallbacks total 184,806 bytes. Regenerate them with node design/export-signatures.cjs --audio after sound changes. The same script with a static server URL produced design/chicken-sounds.mp4. The browser audio checks passed in Chromium, Firefox and WebKit, including the packaged game from disk in Chromium and a project path in WebKit. The existing ability, yard, soundscape and soundtrack tests passed. The 37.5 second reel is outside the Pages archive.

## 2026-12-27 · Ceremonies, planner tools, social codes, weather, ducking and two-tier PWA

Added three modular client layers plus audio/seasonal polish and two-tier offline caching, without touching `storage.js` DB/LS/lock keys, standard `C.create()` RNG draws, or `CTL1` Daily Cup codes:
- **Ceremonies & rival identity** (`game/ceremony.js`, `game/ceremony.css`): skippable Egg-Hatch reveal, Crown/Golden Egg & promotion podium, Auction Hammer reveal, 6 pixel-art rival archetype badges with grounded banter quotes, and Daily Cluck dynasty headlines.
- **Strategic planning** (`game/planner-ui.js`, `game/planner-ui.css`): 3-day Week-Ahead lookahead strip in the yard, pure What-If Breeding Simulator (`0→1→2→0` drill cycle), Clubhouse Hall of Records, and quiet-on-S1D1 contextual attention pips.
- **Async social & hotkeys** (`game/social.js`, `game/social.css`, `game/hotkeys.js`): checksummed `CLB1` Champion Codes with deterministic zero-stakes Exhibition Spar, `CLR1` single-match replay codes, shareable `#/?seed=&mode=` challenge links, and desktop hotkeys (`1–5`, `b`, `d`, `?`, `h`, `w`, `c`) with a legend dialog.
- **Audio ducking & seasonal weather**: `score.js` adds `hasAmbience()` and smooth `duck()` (preserving steady-state `v.target`); `soundscape.js` skips duplicate procedural ambient beds while recorded MP3 ambience plays; `ambience.js` adds a purely cosmetic 4-season weather cycle (Spring blossoms, Summer fireflies, Autumn leaves, Winter snow, respecting `calm`).
- **Two-tier offline PWA & branding sweep**: `design/build-pages.py` splits `sw.js` into eager `CORE_ASSETS` (81 entries, zero MP3s) and on-demand `AUDIO_ASSETS` (47 MP3s) warmable via `CACHE_AUDIO` → `AUDIO_CACHED` (wired to Settings → Cache audio). Updated `.github/workflows/ci-pages.yml` and added `tests/pwa-offline.cjs`. Zero `"Chicken Tycoon League"` strings remain in `game/*.js`.

Verified build `f7f65357fb77` (129 files, 10,654,966 bytes, 9,728,437 compressed, deterministic ZIP SHA256 `D1FEB52BFF7F736C8DB1452419A14C395DD680E146F6BCC612CC17F9C671929D`, 129/129 HTTP 200 over an extracted static server). All 52 `game/*.js` files passed `node --check`, along with all pure Node suites (`ceremony.cjs`, `planner-ui.cjs`, `social-hotkeys.cjs`, `pwa-offline.cjs`, `compaction.cjs`), `loop.cjs 200`, `season.cjs 40`, and `opening.cjs 100`. No remote push.

## 2026-12-27 · Animated title screen

Separated the sun, three drifting cloud layers, distant flock, shafts of light, perch and four rows of meadow plants. The grass uses a cached sheet of curved blades. Wheat and flowers follow the same wind, and two butterflies return to the swaying flower heads. All layers use the opening clock and stay still in reduced motion.

Checked the three cloud wraps pixel by pixel and inspected phone, tablet, landscape and desktop layouts. The packaged Chromium front-door tests passed at 1366 and 390 pixels, including the new motion and stillness checks. The web game client reached the yard. Refreshed the opening preview and title image, and recorded a 12-second title preview.

## 2026-12-27 · County spectators

The old map baked small ball models into the grandstands and a single pose into the Rivals terrace. Both now use the flock's articulated rig and world scale. The 2560 × 1600 check exposed a tower through the rear seats and birds hidden by the near trees. Moved the tower behind the stands, raised the shade, and kept the trackside groups in open areas.

Added a 40-frame loop of glances, nods, calls and wing lifts to the map clock. The exporter renders the actual seats at full depth and stores only changes from the still map. Reduced motion uses the still map, and fair night applies the terrain tint. Raised the racetrack camera framing and shifted phone nameplates clear of Fixtures. Rebuild both PNGs together with `node design/export-county.cjs` after changing the poses or seating.

## Chicken Olympics · Worm Wars

Added a four-farm, six-call coaching event. The seasonal entry saves the starting field and each call, using the same career transaction and revision checks as the league. Early tests exercised a complete match, validated every save and passed the homestead suite. Building the garden, coaching view and practice mode next.

## 2026-12-27 · Fair Night hatches and racing footprints

The new game/hatch-art.js renders the SDF nest, egg and chick with 15 breed sequences and four palettes each. One timed clip per special hatch replaces the duplicate generic fanfare. Farm book → Types → Hatch previews any type. The Fair Night reveal allows skip and replay. Race footprints use progress along the oval, with a short contact sound in each lane after the obstacle. The ability masks remain unchanged. Collapsing Lookahead to a calendar alongside the coach restores access to the barn and Farm book on small screens.

The hatch suite passed from the archive in Chromium and WebKit and locally in Firefox. All 60 egg, chick and trail combinations passed. The Frost season test exercised a saved hatch, replay, skip, muted reduced motion and reload. Yard, ability, county, ceremony, planner, signature audio, season and offline checks passed. The CACHE_AUDIO check saved 62 tracks and effects. Preview files are design/hatching.mp4 and design/race-footprints.png.

## 2026-12-27 · Commentary, Dynasty Chronicle, oval replays, a11y, Crown AI and live browser polish

Added the final polish pass while preserving all external animated title, county spectator, Fair Night hatch, and Worm Wars updates intact:
- **Commentary, outbid banter & Dynasty Chronicle** (`game/commentary.js`, `game/chronicle.js`): deterministic trait-aware heat beat commentary (matching quirks, builds, moods, all 15 signatures + dual-sig collisions, Counter/rival signals), style-specific auction outbid banter, and self-contained print-friendly HTML keepsake export (`buildHtml` / `download`, aligned with `C.plannerUI.computeRecords`).
- **Oval playback & accessibility** (`game/social.js`, `game/social.css`, `game/arena.js`, `game/a11y.js`): live 3D isometric oval playback for `CLB1` Exhibition Spars (`lastSpar`) and `CLR1` imported replays (`lastReplay`) without mutating `U.s`; dialog focus trapping, opener restoration, and polite `aria-live` announcements via `CTL.a11y`; Farm Book → `Test in simulator` bridge (`simBreed` auto-scroll).
- **Tier-scaled County/Crown AI tactics** (`game/planner.js`, `game/engine.js`, `game/storage.js`): pure `C.aiSignal` recorded on human-vs-rival matches as optional `m.rivalSignal` (`0..5`, strictly `0` for Backyard/Market `div >= 4`).
- **Live browser verification & polish**: 8/8 checks passed at `1366×850` and `390×844` (0 console errors, 0/50 failed requests, 0 horizontal overflow), plus 3 UI fixes (`simBreed` `scrollIntoView` respecting `calm`, `.social-field select` and `.nestPlan .parentPick select` caret alignment, `#/match` card bottom padding).

Verified build `ee33c5d7c5f2` (153 files, 12,547,452 bytes, 11,462,135 compressed, deterministic ZIP SHA256 `CC5053BAF77A429D31BB7BC93F122890FC12D53285AD4CE046A677A767500D8C`, 153/153 HTTP 200). Passed `tests/pwa-offline.cjs` (90 core / 62 audio), `tests/balance-crown.cjs 20 20` (102,400 matches, `lowerTierSignals: 0`, `ownerClearancePct: 84.86%`, `prolongedAllLoanPct: 0.47%`, `matureRelief: 0`, 20/20 valid saves), `tests/loop.cjs 200`, and `tests/season.cjs 40`. No remote push.
