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

Verified the day and fair-night views, inspected 2560 × 1600, 1440 × 900, 390 × 844 and 320 × 640, and checked all 40 frames for clipped motion. The county test now checks visible changes at Rivals and both grandstands and confirms stillness with reduced motion. It passed on the local site and from the extracted archive on disk. League, scenery, track and offline tests passed. Chromium also reloaded the packaged game offline and animated the cached spectators without changing the save.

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

Worm Wars now opens from the yard, Farm desk and Clubhouse. Added a garden using the county scenery and animated chicken rig, pre-call rival intentions, scoreboards, a call log, a medal podium and a free practice field. Reload after the first saved call resumed the match. The visual pass caught overlapping raiders and a covered bronze label. Spread their approaches, raised the podium and adjusted the short-screen layout. The workspace received a separate commit during development that also captured the first pass of this feature.

### Worm Wars verification

The release archive built with 153 files. All four event files matched the source. The extracted package passed full practice and medal events on Chromium from disk, WebKit with reduced motion and Firefox with instant results from a project subpath. Verified the yard control at 14 viewport sizes. The 150-field simulation and season rollover passed, including shared places, simultaneous thieves, malformed calls and a paused event across days. Existing farm desk, league, career and offline checks passed. The preview is design/worm-wars.png.

For future playtests, watch whether players notice an incoming raid in time to choose Bank and how often they prefer Dig over an unopposed Tug. These are balance questions for player feedback.

## 2026-12-27 · Animated hatch and hurdle revision

Replaced the shared thirteen-pose hatch with a 2.4 second reveal. All 15 types have opening hints, three shell knocks, a four-piece break at 800 ms, individual landing and beak timings, and separate foreground and background effects. The 3D chicken rig now accepts joint motion and a grazing backlight. The scene keeps only the active chick's poses. First checks exposed flat flames, pipe-shaped waves and flying shell pieces obscuring the effects. Changed the flame field, water crest and shell order.

The live course now selects each stride from the distance between footprint contacts, gathers the feet at jumps and times the peck and flair to the obstacle. The initial abilities run caught a seam where the Farm book practice strip had a fractional final stride. Its eight footfalls now match one strip exactly. The Chromium ability, hatch, ceremony and course checks passed after the fix.

## Chicken Olympics · Flight School

The second event has an independent entry, three attempts and a single sprint. A run-up and angle lock at the ramp before the coach gets the actual wind and chooses a wingbeat. The saved field and calls reproduce the trajectory and marked distance. A boundary sweep caught runaway lift at high Dash and Flair. Capped the gust above the treetops and retested the extremes.

The extended hatch tests passed on the extracted build in Chromium and on the local site in WebKit and Firefox. They now sample every breed's 3D joint motion, chirp, foot lift and resting pose, then reproduce the same frame after replay. The phone viewport displayed the complete Phoenix sequence. Inspected the hurdle and landing at nine points on the bend. Both design/hatch-comparison.mp4 (10.8 seconds) and design/hatching.mp4 (40.5 seconds) stay outside the Pages ZIP. Verified all six changed runtime scripts in that archive.

### Flight School coaching and replays

Added the event switcher, animated ramp and landing field, measured trajectory preview, wind check and three flap calls. The scorecard can replay any of the twelve flights. Practice uses a temporary field. The medal competition spends 1 Pep, saves both decisions on each jump and records the best mark and medal for the season. The Clubhouse counts both sports. Phone testing caught an inherited navigation style and movement of the field during playback. The event switcher now has its own layout and the field stays in place.

The new rules check covers 1,296 extreme trajectories, 160 practice meets, a simultaneous Worm Wars entry, lineup locks, import guards, reload at the ramp, season recap and rollover. The browser check passed on Chromium with animation, WebKit with reduced motion and Firefox with instant results. Rechecked Worm Wars, farm desk, transactions, homestead, 20 league seasons and 50 seasons of save compaction.

Checked the controls at 16 viewport sizes from 320 × 568 to 1920 × 1080, including landscape phones. Saved the coaching preview in design/flight-school.png. Rebuilt Chicken-League-Pages.zip and verified 157 files, offline cache coverage and the four Flight School sources against the working tree. Both events passed in the extracted build on Chromium. Flight School also passed there on WebKit and directly from index.html in Chromium.

## Chicken Olympics · Obstacle Course

The third event is a five-stage timed race for four farms. Added a checkpoint decision for each obstacle, skill-based route times, stamina recovery and a two-second stumble penalty. A first balance sweep compared 300 fields per starter. Choosing calls around the bird’s ratings won 64 and 65 golds respectively. The scorecard, field animation and season recap use the same saved calls. The player can pause at every checkpoint or watch a split again without another roll.

### Obstacle Course verification

Added scouting for later sections, an individual split and gap for each lane, a finish view for reduced motion and replays for all five sections. A first run exposed a filename collision with the league obstacle artwork. Restored game/obstacles.js from the verified earlier build, matched it against Git and named the event rules game/obstacle-course.js. Fixed hoop shading and depth order, aligned stepping stones with the jump arc and tested the coaching controls at 16 sizes from 320 × 568 to 1920 × 1080. Saved the coaching preview in design/obstacle-course.png.

All 216 legal five-stage plans passed the rules test along with entry costs, invalid saves, concurrent events, ties, rewards and rollover. The browser checks passed with animation in Chromium, reduced motion in WebKit, and instant results in Firefox. Rechecked all three events from the extracted 161-file Pages build, plus instant play directly from index.html. Offline asset coverage, farm desk, transactions and a 20-season campaign passed.

## 2026-12-27 · Special chicken race and pasture animation pass

The 15 signatures and 15 quieter steps now use animated paths, lit pixel details and new joint tracks for the articulated chickens. Race movement follows the activation window and the existing sound cues. The walk cadence still drives each contact. A shared projection handles both the real course and Farm book. The first bend comparison showed overlapping powers and a jump in footprint positions at activation. The final pass keeps contact positions fixed, softens the marks during a power, narrows two simultaneous wakes, and orders them by depth before drawing the runners.

The new motion checks hold the camera still and resample both effects after a backwards seek. The first harness pointed at the wrong part of the oval and was corrected using trackArt.position. Chromium passed on the extracted, locally served archive, including 60 looks, pose and motion checks, skip, replay and hatch regression. WebKit and Firefox passed the extended ability suite on the development site. Yard, track, audio and reduced motion checks also passed. Run canvas comparisons over HTTP because Chromium marks the terrain canvas as tainted over file URLs.

The complete 39-second preview is design/chicken-sounds.mp4. The 13-second comparison in design/stride-comparison.mp4 uses five birds and the earlier renderer. Both stay outside the Pages archive. Verified the seven updated runtime JS files against the archive. No gameplay or audio changes.

## Chicken Olympics · Relay Race

Two active runners alternate over four legs. Flair helps the lead on bends and Dash helps the anchor on straights. The opening pace affects the first exchange. A moving handoff can use one whistle per team. Saved pairs, skills and calls determine the splits, dropped batons and podium. The Olympic race uses its own board entry, independent of the league Relay Shield. A 400-field trial with both starter orders found a 1.7 second mean difference for the same strategy.

### Relay Race verification

The shared race clock carries gaps forward during playback. Runners meet inside the exchange zone and a dropped baton costs 1.8 seconds. Tightened the short phone layout to keep the costs and odds visible. Consolidated the four event tabs and checked for overflow at 17 viewport sizes. Saved the coaching preview in design/relay-race.png.

All 486 combinations of starter order, calls and whistle use passed, along with tests for ties, reserves, invalid saves, simultaneous entries, season records and the separate Relay Shield. Tested play and reload in Chromium, WebKit with reduced motion, Firefox with instant results and Chromium directly from index.html. All four sports passed in the extracted 165-file Pages build. Verified offline cache coverage, the four packaged relay files, transactions, save compaction and a 20-season campaign.

## Chicken Olympics · Tug of War

Added a four-farm bracket with a semifinal and a gold or bronze match for every pair. The lead uses Dash on a big heave, the anchor uses Forage to brace and the pair uses Flair on steady pulls. Saved calls replay against the same opponent forecasts. The relay and tug share roster snapshots and keep separate calls, scoring and records.

### Tug of War verification

The rope joins the projected beaks of the four posed chickens. The ribbon follows each saved mark and the finishing message reports the winning side even if the trailing team won the last pull. The results show both match margins. Saved the coaching preview in design/tug-of-war.png.

With the starter pair in 350 fields, choosing the highest chance each pull won 160 golds against 93 from heaving whenever possible. Rules checks passed 500 tournaments, all nine call combinations, grip limits, deciders, early wins, imported saves, all five entries and season rollover. The five event tabs fit at 17 viewport sizes. Browser checks passed in Chromium, WebKit with reduced motion and Firefox with instant results. All 24 CI game tests, isolated league checks, direct file play, the offline cache test and all five sports in the extracted 170-file Pages build passed.

## Chicken Olympics · Five-event refinement

Added a season board with five illustrated events, entry costs, medal totals and resumable checkpoints. A single unfinished event still opens directly. Several unfinished events offer a choice. Added Worm Wars round replays and a still view for reduced motion. Flight School now compares actual wind with the forecast and highlights the best jump. Obstacle scouting shows possible arrival stamina. Relay whistles preview the change in drop risk. Tug of War shows the next grip level and summarizes successful counters. No changes to rule rolls, awards or career data.

All five entry screens now preview Pep remaining per bird. Saved the season board preview in design/olympics.png and documented the new coaching controls in README.md.

The new tests/olympics.cjs playthrough covered free practice, five simultaneous entries, a reload at the Flight School ramp, completing all five, and checking awards after reopening results. It passed in Chromium, Firefox and WebKit from the extracted 172-file Pages build and in Chromium from index.html. All five event browser tests, all 24 CI game tests and the offline cache test passed. Checked the board and coaching screens at 1440×900, 390×844 and 320×568. The smallest viewport uses vertical scrolling for some coaching screens.

## 2026-12-27 · Cold opening recut

Restaged the opening as a 21.5-second film that runs from night to day. A silhouetted rooster crows up the sun, which cuts to the Golden Egg as three banks of floodlights reveal the stadium. Letterbox bars close to a slit for three eye close-ups. Red lamps count down behind the gate, the hero leaves last, one slow stride lands on the drum, and he passes both rivals into a slow-motion photo finish. The frame freezes, blooms white, and the title slams down on the final hit. A skip still cuts straight to the menu.

Close-ups use new optional renderer settings: `dim`, `keyline`, `window` and a directional `backlight` in game/sdf.js, plus an `asleep` expression in game/pixels.js. Everything else renders exactly as before. Poses are sculpted between frames and slower devices get coarser ones.

design/mix-opening.cjs now synthesizes the whole score, so the two private source WAVs are no longer needed. It runs at 120 bpm in D minor and resolves to the D major of the title theme. Measured -14.3 LUFS, 10.1 LU range and -1.3 dBFS peak. Not yet checked by ear. design/export-opening.cjs renders the 26-second preview in parallel.

tests/front-door.cjs and tests/opening-audio.cjs follow the new shots, reveal and ringing last chord. tests/art.cjs did not finish within 110 seconds here, with or without these changes. The same 4,320 poses passed when split across tabs. No public deployment.

## Chicken Olympics · Coaching animations

Added one playback clock for live calls and replays across all five events. Pause, half speed, skip and a keyboard-accessible timeline operate only on the settled turn. Reduced motion retains the still views. Added tests/olympic-playback.cjs for seeking backward and forward and checking the career state.

Worm Wars shows live load transfers and basket protection. Flight School times each pose to the simulated wingbeat, shows wind, and marks the landing penalty. Course and relay playback keep the four-lane overview and render a second view of lane 1 on the same canvas. Obstacle calls use different footwork, routes, jump arcs and wing positions. Relay calls use a planted or moving exchange, a whistle cue, and a baton that tracks the projected beaks.

Tug of War now shows the chosen calls above each side, the anchor planting, the lead heaving, both birds stepping together, changing grip and the distance gained on the rope. Captured design/olympics-in-motion.mp4 with design/export-olympics.cjs. The silent preview contains 733 frames at 30 fps from practice clips.

The five animated coaching suites passed in Chromium. All five reduced-motion suites passed in WebKit, and the instant Tug of War replay passed in Firefox. The new timeline checks passed in all three engines, including identical canvas pixels after seeking, leaving a paused medal event and restoring the saved call. The 24 CI game tests passed. The direct-file test caught a new county dependency missing from index.html. Loading seaside.js before county-model.js restored startup, and the complete 320×568 local playback check passed. Rebuilt the Pages archive with that script order and verified the offline cache.

## Chicken Olympics sound effects

Added an offline bank of 19 original Sound effects and a stereo mixer for all five events. The mixer uses the same animation timings for Flight School, the obstacle course and the relay. Each sound follows the saved decision and result. Seeking stays quiet, and resuming starts at the displayed frame. No changes to scores, saves, rewards or music. Listened through the newly scored five-event preview and verified Web Audio playback in Chromium and Firefox. Windows Playwright WebKit provides an audio element without a Web Audio context, so a media fallback needs checking.

The WebKit build rejected dynamically generated audio URLs. Added 30 short MP3 effects rendered from the same 19 samples and 11 synthesized accents via `node design/export-olympics.cjs --audio`. Media-only browsers now play these as the animation crosses each sound. Rebuilt the Pages archive with the Olympic sounds and the two county images needed by the current yard. The 24.43-second preview now includes the stereo mix from its actual practice clips.

All 25 CI game tests and the offline archive test passed. Verified the packaged sound in Chromium, Firefox and WebKit, the five animated coaching suites, the full season board, a 320-pixel timeline check, direct-file playback in Chromium and a practice turn after reloading offline. The new audio tests exercise the three independent volume controls, playback speeds, mute, scrubbing, replay, switching events, blocked theft and dropped batons.

## Matchday polish

Playtested the opening yard, Olympic board, Worm Wars, lineup and results at desktop and phone widths. At 320 × 568 the map covered the lock button and the race choices began below the visible area. Planned a responsive matchday pass with heat ratings before lock, clearer forecast and Pep trade-offs, plus progress reminders for unfinished Olympics. Keep the existing simulation and saves intact.

## 2026-12-27 · Cold opening redraw

Redrew all seven shots on one pixel grid, with the cuts, timing and score unchanged. New sets: layered dawn clouds and ridges, stands filled with real miniature chickens, a lathe-turned winged cup with moving reflections, a gate street in perspective and a full-frame sun at the finish. The rooster now throws his wings open to crow, sprints with a lean and a wing beat, and leaps for the tape with wings spread. The rising sun reflects in his eyes before the start.

game/opening-light.js is new and holds the film's lighting: dithered gradients, soft glows and rays, dust, the cup, and a grading pass that tints each finished sculpt and lights its outline. That pass replaced the `dim` and directional `backlight` settings from the recut, which are gone. game/pixels.js gained optional `gait`, `soar`, `wind` and `profile` settings, and game/sdf.js gained `bake`, which sculpts in short steps, and `fluff` and `dither` for close-ups. Nothing in the league uses them.

Each shot prepares its set and main poses before the shot ahead of it is polished. A device that sculpts slowly gets a coarser grid and smaller poses. Passed the front-door and opening-audio suites in Chromium at 390 and 1366, and six moments drew correctly in Firefox. Safari's engine is untested. Re-exported design/opening-preview.mp4. The Pages archive has not been rebuilt with these changes. No public deployment.

The yard now shows the starting skill on each heat, with a whistle readiness label and a more compact first-day coach hint. Selecting a heat previews the whistle against an unchanged Coast forecast, with ranges for possible rival choices and a projected Pep balance. The yard shows a count of medal entries that can be resumed. A final-day lock offers a return to each unfinished entry. The 320 × 640 compact test passed. The HUD test also identified undersized labels in the guide and Lookahead, now set to 12px.

## Living county map

Repainted the island coast with beaches, coves, a pier, a lighthouse, layered shallows and small islets, and varied the meadow greens. Added game/seaside.js for the sea and its models and game/county-life.js for everything that moves: neighbours, hay carts and hens with chicks on the roads, boats, whales, dolphins, balloons, clouds and surf, plus a lighthouse beam and fireworks on fair night. Positions depend only on the scene clock. No changes to scores, saves or rules. Reduced motion shows the still island.

design/export-county.cjs now also writes assets/isles.png and assets/cover.png. The cover masks come from the depth buffer, so travellers pass behind trees and bridge rails and waves stay off rocks and hulls. Sprites are modelled a few milliseconds at a time and warmed while the page is idle.

The county, yard, scenery, compact, hud, features, opening, front-door, soundtrack, browser, art and offline archive tests passed in Chromium. tests/locations.cjs now closes the hatch celebration before it opens the recap, and passes.

## Matchday verification

Added tests/matchday-polish.cjs, covering bird changes, heat selection and undo, the exact rival forecast, no career change during preview, actual versus projected Pep, and day-eight cancellation, resume and lock. It passed on the packaged game in Chromium and WebKit and on the local file in Firefox. Captured design/race-plan.png and design/olympic-deadline.png. The updated controls fit the first fixture at 320 × 568. The nine-size HUD test, yard and live coaching checks, compact browser flows, Olympics season board, all 25 CI game tests and the offline package test passed. Verified all 210 packaged files against the extracted build. For future layout changes, keep the longer heat names and five-bird tray in the phone test cases.

## Season podium after the hatch

A season that ends in promotion or the Golden Egg now opens its podium as soon as the hatch celebration closes. Before, a season with a hatch only offered it under View podium. The fanfare plays once, with the podium. tests/season-podium.cjs covers promotion, the Golden Egg, an ordinary season, no egg, Escape and reduced motion.

tests/auction-pairs.cjs, tests/dynasty.cjs and tests/season-desk.cjs now close the auction and hatch celebrations before carrying on, and pass. season-desk also looks inside an open dialog first, since the Season 3 banner has a button for the same action.

## League coaching in motion

League films now read the recorded calls for each lane, vary the birds’ joint motion, leave distinct trails and carry Sprint fatigue and Focus into the next heat. The track, score, camera, commentary and stereo effects use one clock. The odds and the finish verdict come from the original record. Holding the whistle exposes only the committed heat. Follow zooms in, ½× slows playback, and dragging the rail pauses silently. The full oval remains the default. The race rules and save format are unchanged.

The game and design/export-league.cjs share the Olympics sound bank and mixer. The two fixtures in design/league-in-motion.mp4 use Hazel-31 and Hazel-0. Run node tests/league-motion.cjs for motion and odds, or pass a local URL and browser name to exercise playback, sound cue positions and the live gate. Confirmed the season browser flow, signature playback, seven courses and eight viewport sizes, live coaching at 320px, reduced motion, the five Olympic audio timelines and the offline Pages archive.

## 2026-12-27 · Night race in the cold opening

Rebuilt the race from concept art. Gemini 4 Neon wrote a story and ten key frames through the Antigravity CLI, kept in design/opening-concepts. The race is now one night under the floodlights in six shots: the gate bursts open, dragon fire knocks the white rooster down on the bend, one claw comes down in the hush, the rooster charges through the flames between two shocked rivals, all three lunge for the tape in slow motion, and a side-on photo finish decides it. The gate and the close-ups before it moved to night to match, and the Golden Egg shows in the rooster's eyes. Two choices differ from the concepts: the dragon keeps its own small wings, and the rooster has no blue flame.

game/opening-lens.js is the camera. It works out where every pixel lands in a 3D stadium once, so each frame is a lookup, and it shades fire, smoke and dust as one body. game/opening-race.js stages the six shots. game/sdf.js gained `roll` and `hub`, and game/pixels.js gained `look`, `gape`, `awe`, `trail` and `step`, for the film only. All 4,320 game poses are unchanged. The cuts at 16.3 and 19.65 are new. The hits in the score did not move, and the fire and the fall gained their own sounds.

Lines, feathers and noise draw in fewer steps, and the slowest devices use a coarser grid. Passed front-door and opening-audio in Chromium at 390 and 1366, plus volume, soundtrack, hatch effects, story and juice. Six moments drew correctly in Firefox. Safari's engine is untested. Re-exported design/opening-preview.mp4 and design/title-screen.png. The Pages archive has not been rebuilt with these changes. No public deployment.

## Post-race coaching review

Each human league scorecard shows the actual heat odds beside coasting, the recorded roll, and when a call or its next-heat effect changed the winner. Compare calls holds the rival plan and the rolls fixed while showing score, win chance and Pep spent before Care. Plans are read-only and use the recorded ratings and personality. Records that cannot reproduce the original odds retain the old heat log. No rule or save format change.

The examples in design/league-scorecard.png and design/compare-calls.png use Hazel-34 (Focus carried the second heat) and Hazel-6 (Sprint fatigue cost the second heat). tests/scorecard.cjs checks 759 alternatives against the race rules. tests/scorecard-browser.cjs covers both desktop and phones, lane 2, reload, saved replays, reduced motion and unchanged career state. Chromium and WebKit passed. Built the Pages archive and checked its offline asset coverage. No public deployment.

## 2026-12-27 · A longer cold opening

The opening now runs 51.5 seconds in 23 shots, up from 21.5 seconds in 10. Thirteen scenes are new. A small farm chick in a teal scarf ties them together. The white rooster and the chick train in the rain, the hen hops fence posts at sunset, and the dragon sets fire to straw birds under the moon. The rooster and the chick then see the stadium for the first time. The three racers walk out through the tunnel. The race gains a shoulder-to-shoulder run, a water jump, the fall in silence, the chick's crow from the stands, a chase past the hen and a wall of fire. It ends at sunrise with the rooster and the chick crowing together.

game/opening-story.js is new and stages the added scenes. Neon wrote a second brief, kept in design/opening-concepts/story-2.md, but its image quota had run out, so these scenes were built without concept art. The chase and the wall of fire come before the burst through the flames, not after as Neon had them, because its order overtook the rivals twice.

design/mix-opening.cjs scores the whole film. Each section keeps the clock it was written to, and `shift` moves it to its place in the film. Finished preparation jobs now release their buffers, which cut the peak desktop heap from 482 MB to 102 MB. Preparation also backs off during busy shots. Tapping Play with sound restarts the film only in the first 12 seconds.

design/export-opening.cjs starts each worker at its own share of the film, so the longer preview exports in about 70 seconds. Passed front-door and opening-audio in Chromium at 390 and 1366, plus volume, soundtrack, hatch effects, story and juice. All 4,320 game poses are unchanged. Nine moments drew correctly in Firefox. Safari's engine is untested, and nobody has listened to the new score yet. Rebuilt the Pages archive as build `fb2e7f511795`, 218 files. The packaged game passed the offline, front-door and opening-audio tests. No public deployment.

## 2026-12-27 · Visual finish

game/finish.css is new and loads last. It gives every panel and dialog one look for tabs, notes, fields, switches, unavailable buttons and empty boards. Gold marks the open tab, and green is kept for commands. Settings uses switches and career cards, the ledger lists its figures in rows, and the Daily Cluck has a masthead and a framed picture of the bird in the lead story. The Daily Cup header, rival quotes and auction lots were reworked to match. The corners of the farm and town view are slightly darker, so labels and panels stand out.

Mud puddles gained a wet bank, darker water and reeds, and rain rings the standing water. The podium has a carpet and a ring. On tall screens the race sits in dark forest instead of open sea. Dialogs, town panels and messages arrive with a short movement, which Reduced motion and the system setting both turn off.

On landscape phones the Market, Nest and Clubhouse panels now stand beside their tabs, as League Square already did. Before, the auction and the breeding pair had a strip about 30 pixels high.

No rule, odds or save format change. Captured about 60 screens at 1440×900 and 390×844, and the main ones at 820×1180, 844×390, 667×375 and 568×320, with no page errors. The browser and rules suites passed in Chromium. The balance, loop and season simulations were not run. Rebuilt the Pages archive with the county water as build `cedac2758dc0`, 219 files, and it passed the offline test. No public deployment.

## County water

Used LeanEntropy/cozywater's shore guide as a design reference for the existing Canvas 2D renderer. No library or external assets added. The original second panel of assets/cover.png was completely opaque. The export now checks terrain depth at each raster sample's own centre, exposes low bare sand for the swash, and bakes a third panel with a reflected camera below the water. The first panel still occludes road traffic. Built the new cover from the county models and checked the three panels in Chromium.

The sea and creek now share a masked buffer with the reflections. Shallows use the county coast field to time the breaking crests, wash and retreat. Keep the cover and renderer together when packaging.

The pier posts and swimming ducks send out rings. Boat wakes follow the shipping lane around bends. The overview samples the coast every two map units and warms its tiles while the farm is open. The close-up uses one sample per unit. The 18-second silent preview is design/county-water.mp4.

Added checks in tests/county.cjs for uncovered pond, creek and sea, covered land and bridge, pier reflections and repeatable moving surf. County passed on HTTP and file URLs in Chromium, including reduced motion, as did yard and scenery on HTTP. Checked 2560×1600, 1440×900, 1152×648, 390×844 and 320×640, with additional close-ups in WebKit and Firefox. The separate scratch/water/pack build 1e5f9e156cd5 passed the offline archive test. The root Pages archive was left alone during parallel local changes. Nothing deployed.

## Olympic Grounds

Added the seventh county destination at #/grounds on the southeast headland. The medal icon and map pin open a plaza with the Digging Pits, Feather Heights, Training Grounds, Relay Stadium and Rope Arena. The central Olympic Pavilion opens the existing season board. Tap the individual signs or models to open the same coaches as the yard shortcut. There is no new save state, travel charge or practice cost.

The county renderer now includes the plaza, paths, podium and venues. Rebuild the terrain, masks and spectator sheet together with node design/export-county.cjs. Visible practice birds run on the village clock and stop during dialogs and reduced motion. Medal flags and the sign status come from the season board. The Grounds use Pennant Hall and the racetrack ambience. Added desktop, phone and season results previews in design and updated the county map images.

Verified tests/grounds.cjs and tests/olympics.cjs on Chromium and WebKit, plus county, locations, soundtrack, the web-game client and the 27 non-packaging workflow checks. Inspected the signs at 19 viewport sizes. Tested all five medal entries to completion in the packaged game, opened the Pavilion with the keyboard and returned to a locked lineup. Chicken-League-Pages.zip build 049594dc6f93 passed tests/pwa-offline.cjs. Nothing deployed.

## 2026-12-27 · First Light title

The title is now the inside of a barn at sunrise, with CHICKEN LEAGUE sawn through its doors. It replaces the painted barn, and follows the First Light preview approved the same day. The film is unchanged. Its last 0.68 seconds run on behind the doors, which shut at 51.75 on the last hit of the score. Start and Continue swing them open and the four birds run out. That adds about a second before the farm appears.

game/opening-title.js holds the scene and the sound of the doors. game/opening.js runs the film and the title on one clock and one pixel grid. The barn-side lettering, meadow and grass are gone from game/opening-art.js.

The shut barn is prepared first, then a half-size swing so that Start is never held up, then a full-size swing on quick devices. In Chromium here the barn was lit about 0.7 seconds after the menu appeared, and 1.6 seconds with the processor slowed five times. It is kept while a farm is open, so returning to the title is immediate.

Keep the sound loops in opening-title.js as plain functions. Inside a generator they crashed Playwright's WebKit.

A slow device draws larger pixels, which made Start wider than a phone. Menu type now stops at what fits the screen, and front-door checks the coarse pixel size as well.

Passed front-door in Chromium, Firefox and WebKit at 390 and 1366 and from a file URL in Chromium, and opening-audio in all three, plus soundtrack, volume and hatch effects. Looked at nine screen sizes from 320x568 to 2560x1080. Not tried on a real phone. The door sounds were measured, not listened to. node design/export-opening.cjs now writes the opening preview, the title preview and the title image.

Updated the four opening files in Chicken-League-Pages.zip (build 6d5fa9efde36) and passed front-door in Chromium and WebKit from the packaged copy. The Olympic Grounds sound was still being worked on, so the archive keeps the earlier version of those files. Rebuild it once that is finished. No public deployment.

## Olympic Grounds audio and county scale

The Grounds now have their own score, Parade by the Sea, and a separate loop of surf, flags and spectators. Each of the five venues has a distinct sound that follows its practice animation and plays more prominently when selected. Practice respects Ambience, Chickens and reduced motion. Selections follow Interface. The Grounds mix in design/export-soundtrack.py uses three original Sound recordings and the existing game effects. Listen to design/grounds-sound-tour.mp3 or .wav for all five.

Reframed the county, towns, League Square and Grounds. Signs now scale with the view, clear open panels and sit on posts around the phone map. Scaled down passing characters and carts with matching occlusion. The terrain art and saves are unchanged. Updated the map and Grounds previews.

Passed all 27 Node checks and the offline package test. Checked the map at 18 viewport sizes and reviewed screenshots including 320x568 and 390x844 touch layouts. Tested the Grounds sounds in Chromium and WebKit and from a local file in Chromium. Listened to the loop joins and venue tour. Mobile checks used browser emulation. The web game client reached Olympic Grounds, with the full scene visible in the separate page screenshots.

Rebuilt Chicken-League-Pages.zip with the opening changes and new Grounds assets, build 504e5ccc422c. Verified all 230 packaged files including 99 audio assets. The extracted copy passed grounds-sound in Chromium and grounds in WebKit. No public deployment.

## Larger landmarks on the county overview

The overview now renders larger versions of all seven main 3D models at their usual ground pivots. The six buildings are 1.5 to 1.8 times their original size and the smaller infield Golden Egg is 2.25 times its original size. Each tile in assets/landmarks.png stores the changed parts of one depth render, including the new shadow. Run node design/export-county.cjs --landmarks to regenerate this layer alone. For a change to the underlying terrain run the full exporter. Normal close-ups and the live races retain their original models.

Tap a building or its sign to travel. Adjusted the mobile signposts and used side labels on short maps to clear the taller models. Updated the county previews, README and tests/county.cjs. The web game client reached the overview. Reviewed full-page screenshots and verified all seven taps and unchanged saves in Chromium and WebKit from the extracted build. Checked 13 viewport sizes in each browser, including short landscape and portrait, and reviewed reduced motion and Fair night. These were emulated screens. County tests passed over HTTP and from a local file. Scenery, Grounds, all 27 Node checks and the offline package test passed.

Rebuilt Chicken-League-Pages.zip as 9a4c5e787510 with 231 files including the new versioned landmark layer. No deployment.

## Larger close-up landmarks

The live county now uses larger main models at all seven locations. The barn grew 28%, the Nest 46%, the Market 44%, the Clubhouse and League Square 34%, the Golden Egg 62% and the Olympic Pavilion 30%. The overview keeps its previous sizes. Rebuilt the full terrain, road cover and overview layer from the original 3D geometry. The new rise values in county-model.js describe the projected height from each model's feet for framing and selection. Kept active races on the existing racing layout.

Adjusted the building tap areas, lights, clock, flags, sparkles and the barn roof perches. The Racetrack trophy opens the board, and the county prop layer masks its silhouette so a puddle cannot appear on top of the egg. Made room for the tall Pavilion and medal poles and fixed the lower edge of a finished venue plaque opening a neighbouring pitch. The Market camera clears the gavel above its striped roof. The compact farm prioritizes room for the walking flock and team sheet. On the shortest phones some of the barn roof is behind the controls until the yard is expanded.

Reviewed live screenshots and refreshed the location previews plus design/landmark-closeups.png. The skill client reached the Nest, Grounds and Market. Browser tests passed for the farm, art, track, HUD, county, all nine village counters, League Square, all five Grounds events, medal totals and keyboard navigation. Checked layouts at 18 emulated sizes in Chromium and WebKit. One concurrent WebKit check lost its page and the standalone rerun passed. No physical phone check. Passed all 27 Node checks and offline validation. Rebuilt Chicken-League-Pages.zip (224ea35f715b, 231 files) and verified the final Market framing and location interactions from the extracted copy. No deployment.

## Farm controls on short phones

Moved Daily Cup and grain below the barn, grouped Help and Expand across from them, and set the coach and calendar to the right of the roof. Landscape phones with a side ticket use one column of shortcuts. Fixed the ticket covering Restore yard in landscape. The camera uses the header height and keeps the barn above the team sheet with the larger landmark intact. The shortest layouts fit the name beside the bird actions. On exceptionally short screens the rest of the ticket still scrolls. Updated the README and both phone previews.

Added barn clearance, control hit testing, landscape expand/restore and small roster layouts to the browser tests. Passed HUD, yard, county, 27 Node checks and offline validation. The game client opened the yard. Tested the extracted 231-file build 7beab7fcdf4c at 38 emulated sizes with two and five birds, using WebKit and Chromium including reduced motion. Both browsers passed taps on the coach, week, grain, help, news, Daily Cup, Olympics, expand/restore, barn and mill without changing the save. Checked scrolling to Lock in on short displays and simulated safe areas. No physical phone check or deployment.

## Phone controls at the other six locations

Separated signs from their buildings at the Nest, Market, Clubhouse, League Square and Olympic Grounds in the focused phone view. Each building and its sign still share one accessible button. The signs move below the scene in portrait and into side columns in short landscape. Open counters leave room above or beside them for the main building. On short screens a selected bid and its confirmation appear together above the filters. The Racetrack visit keeps the oval clear and the Golden Egg tappable. Race gameplay and the county overview retain their existing layouts.

Added tests/phone-sites.cjs. The extracted ZIP passed all six locations at 11 emulated sizes in Chromium and WebKit, including taps on the actual buildings, sign positions, counter clearance and save isolation. Also checked normal motion at 320 × 568, 390 × 844 and 667 × 375, extra sizes, simulated safe areas, all five Olympic events and saved calls, all nine town stations, a full season with active auctions, League Square, the HUD and county navigation. The skill client reached Olympic Grounds. Updated README and phone previews. All 27 rule and simulation checks and the offline check passed. Rebuilt Chicken-League-Pages.zip (f118043b1cba, 231 files). Long lists scroll within their panel. No physical phone check or deployment.

## Legends Circuit, career progression and release testing

Coordinated four Antigravity CLI jobs with Gemini 4 Neon at extra-high effort for the career journal, rival scouting, save protection and a game audit. Some headless shell checks could not run inside the workers. Ran the tests in the project, fixed integration issues and retained the existing game and local artwork.

Open the Season / Day sign for Road to the Golden Egg, 12 illustrated badges, six goals beyond Crown, rival scouting and Legends Circuit. Scouting works with public information, lets the player select a runner before lock and becomes read-only afterwards. Legends Circuit includes 14 fixed rivals, two tours, a full set of guest birds, call previews, race playback, 42 feathers and an equippable Moonwing crest. It shares the league's match engine and never charges the flock or moves the league clock. Verified all 1,064 starting plans and completed both tours with guest birds through visible controls.

Reconciled public odds, live gates and scorecards when higher-tier opponents make advanced calls. Added a legal Backyard-to-Crown route and 750 live gate checks. Kept every farm's first Golden Egg champion and ancestry during compaction. The save UI supports recovery from two verified backups, missing heads, damaged records and protected newer versions. Fixed challenge modes, saved dynasty headlines, replay labels and keyboard access. Tested both storage engines and both backup choices in isolated profiles.

Built Chicken-League-Pages.zip with ordered script and stylesheet bundles, deferred optional audio and map art, a verified lossless terrain encoding, scoped service worker caches, deferred upgrades and offline media range handling. The extracted build passed offline relaunch, audio playback, a saved turn and a worker update. The CI workflow includes browser smoke tests. The development client checked the calendar and locked lineup. Playwright captured the complete layered game across desktop and emulated mobile layouts. See tests/RESULTS.md for the final measurements, screenshots and limitations. No public deployment or physical phone tests.

## Quick play and Flock alumni

The design’s day-two sale and day-five reunion are playable from the title without a career. Mabel’s Return uses a repeatable county, regular buyer commitments and normal race rolls. All four choices, 28 legal runner and call combinations, six postcard endings and the construction budget have regression tests. The postcards share a six-bit collection on this browser. They survive a reload and stay outside the career files.

Pass & Play offers two local players a best-of-three series on the same screen. A handoff removes the first player’s choice from the dialog. The first barn alternates and each barn uses a fresh guest each round. Lane markers and floor rings match team colors. Backing out of a new round or a rematch restores the last completed scorecard.

Flock alumni reads transfers and recorded fixtures. It groups birds into five categories and links their buyer, next fixture and available replays. A temporary profile verified Mabel’s buyer before the return race and the reunion replay afterwards. New tests exercise both a fresh game and an existing career, check that guest play never writes a slot and cover the mobile title, handoffs and collection. The development client checked Quick play via render_game_to_text. Browser screenshots capture the full scene because the client’s canvas-only capture keeps the opening title.

The four Neon 4 CLI jobs used extra-high effort. Two returned final reports. The interface and alumni jobs wrote their files before their 22-minute deadline and timed out during refinement. Their code was integrated and tested locally. See tests/RESULTS.md for the package and measurements.

The final release 74fa59840623 passed 38 rule, simulation and package commands, 39 packaged browser cases and 184 syntax checks. A new 1,000-round benchmark found save latency close to the target. IndexedDB now leaves the newest valid backup untouched, checks the revision before rotation and handles older storage layouts. The 95th percentile was 197 ms for a saved turn after this change. Verified an offline upgrade from 33bf109d58ed with both backups intact, a new turn and a matching saved scorecard. The ZIP reproduced byte for byte.

## Coop Carnival

Added an optional party mode to Quick play and the Olympic event list. One to four players can share a keyboard, touch pads or controllers. Computer birds fill unused seats. The five Olympic venues now also support 12-second games with timed pecks, jumps, flaps, baton passes and team pulls. Free play runs one event. The Festival Trail combines 3, 5 or 10 rounds with spring spaces and feather boosts. Party scores expire when players leave. Career events and the existing two-player cup remain available.

Playtesting uncovered and fixed a grounded flight state, inconsistent computer grip management and a first-round spring that rewarded second place more than first. Added coverage for input release, focus loss, rematches, board bonuses and career isolation. Checked Quick play with the web game client and reviewed full-page browser captures at desktop, portrait and landscape sizes.

Build fbbfad476068 passed 360 tours, 2,160 simulated rounds, a full-speed three-player keyboard round with one computer rival, 19 packaged browser cases, 190 syntax checks, the first-visit budget and offline upgrade from 74fa59840623. The ZIP reproduced byte for byte and matched the local preview. See tests/RESULTS.md for measurements. Four-finger touch and gamepad tests used simulation. Physical keyboard rollover, controller mapping and touchscreen behavior remain to be checked on hardware.

## Trained birds and passive local multiplayer

Coop Carnival now snapshots Dash, Forage and Flair with completed drills from the active flock or any of 15 guests. Open it through Quick play, the Olympic board or a specific event’s local exhibition button. The picker compares all three ratings. Each event explains the relevant two, with a breakdown of catches, jumps, rings, passes or personal pull at the finish. Career Pep, fatigue, medal results, coins and dates stay separate.

Each seat can play or watch independently. Tap the player’s score to switch during live action. Watch all runs an entire tour after the first start and adds double speed, immediate round completion and a pause between events. Spectators use Regular timing. Difficulty controls only unclaimed seats. Initial balance checks showed a fixed pulling schedule obscured the benefit of Forage. Automated birds now rest when grip runs low. Tests cover every stat trade, human timing, automatic inputs, interruptions, mixed control, roster changes and unmodified saved games.

Build c87a8240ede7 passed 25 packaged browser cases, 16 targeted rules and packaging checks, 190 syntax checks, the offline smoke suite and a real upgrade from fbbfad476068. Rechecked the expanded guest comparison across 7,875 single-event simulations. A live browser run trained a hen, took her through the title screen and completed a three-round automatic race without input after starting. Reviewed play at 2560 × 1600 through 320 × 568. The rebuilt archive matched every file served locally. Physical input devices still need in-person testing. See tests/RESULTS.md for the skill comparisons.

## Chicken Olympics career minigames

The five Coop Carnival minigames now run inside their career events. Play and Watch use the same draw, entry-day skills, Pep charge and prizes. They share a single season entry with Coach. Free local exhibitions stay separate. Both relay runners contribute to Baton Blitz. Rope Riot supports a second local teammate and saves the semifinal before the gold or bronze match. Resume restarts an interrupted heat without another charge.

Finishes add medals to the season and individual profiles, pay the farm once and award skill XP to each bird. First through fourth earn 24/14/8/0 coins, 5/3/1/0 prestige and 4/3/2/1 XP. Six XP grants one permanent point per skill per bird, separate from drills. The transaction replays recorded controls against the saved draw. Save validation checks the result and the next season retains the skill gains.

Build 033c2275fa8f passed 80 simulated competitions, 31 packaged browser cases, 22 targeted rule and packaging checks, 194 syntax checks, the startup budget, offline smoke and an upgrade from c87a8240ede7. A normal-speed browser run earned gold in Worm Rush and silver in an unattended Rope Riot. Mabel gained a permanent Forage point. Reload kept the flock, 358 coins and 8 prestige. Reviewed layouts from 320 × 568 to 2560 × 1600. Physical controllers, keyboard rollover and touch hardware remain unverified. See tests/RESULTS.md and README.md for screenshots, controls and measurements.

## Career Olympic board and rewards review

The career Olympics now leads with the five minigames, their matching Olympic events and the skill each trains. Play and Watch share the same rewards. The Rewards panel previews every placement and the selected chickens’ XP before spending Pep. Each bird in a pair shows all three ratings. The board totals coins, prestige and individual XP earned this season. Reopening Olympics after one completed minigame returns to the board. An unfinished entry still resumes, and the separate exhibition is labeled “No rewards”.

Build 4be095443661 passed 22 packaged browser checks, 80 medal competitions, 360 exhibition tours and 194 JavaScript syntax checks. Reviewed the full board from 320 × 568 to 2560 × 1600, plus the two-player controls at 844 × 390. A normal-speed manual gold and automatic bronze awarded 32 coins and 6 prestige, bringing Mabel to exactly 6 Forage XP and a permanent skill point. Reload and the upgrade from 033c2275fa8f preserved progress. The offline run covered all five career minigames. The ZIP reproduced with 115 files matching the preview.

Investigated a cold launch over budget during this review. Open water at the edge of the phone yard was requesting the offscreen island sheet. It now loads on the first visible island. Verified the map, travel to Olympic Grounds and four mobile starts below the 2 MiB cap. Physical controller, keyboard rollover and touch hardware remain to be tested in person. See tests/RESULTS.md.

## 2026-12-28 — Olympic board, controls and podium

Gemini 4 Neon at extra-high effort in Antigravity CLI reviewed the visuals, gameplay and live score display. Three swarm agents worked on the arena, podium and startup cost. The board now features the actual entrants, previews Pep use and records medal colors. The live game shows time, the gap to the leader or team scores, and grip cues. The podium shows the chickens, previous and earned XP, permanent upgrades, both Rope Riot scores and the next event. The first finish animation respects reduced motion.

Holding Pull through the countdown now counts on the first tick. Both teammates can watch a semifinal and take back control in the medal match. The next league match report excludes Olympic earnings already paid to the farm. Entry costs and payouts stay the same.

The 23-case browser suite passed before the final label and focus styling changes. Build b5f0fef9c699 passed all 13 final browser runs, the cold offline upgrade from 4be095443661, offline smoke and three startup checks under 2 MiB. The real-time run earned gold manually and silver automatically. Also passed 80 seeded medal competitions and 360 exhibition tours. An earlier WebKit reload crashed once, then passed on retry and in the final build. Mobile coverage used emulated viewports. Physical touch, controllers and keyboard rollover remain unverified. See tests/RESULTS.md and the updated screenshots in design.

## 2026-12-28 — Comprehensive code review and remediation

Completed a full line-by-line review of all 104 JavaScript modules, all 38 stylesheets, `index.html`, `design/build-pages.py`, and `.github/workflows/ci-pages.yml` using a 7-worker swarm (`core-sim`, `ui-routing`, `minigames`, `render-world`, `opening-audio`, `css-infra`, and independent `qa-verifier`), resolving all confirmed P0, P1, and P2 defects without altering storage keys, RNG determinism, or gameplay balance.

- **Security, crashes & validation**: escaped SVG attributes in `C.hudSymbol()`, fixed `grounds.js` / `county.js` Grounds→Title `U.s === null` crash, clamped `score.js` race ambience volume `<= 1` (preventing `IndexSizeError`), guarded `signature-audio.js` hatch breed bounds and zero-size canvas operations in `opening.js` and `ambience.js`, added digits 8–9 and non-negative loss guards in `league-art.js`, fixed `pixels.js` / `effect-art.js` OOB species/breed crashes, fixed concurrent `IDB_BLOCKED` session poisoning in `storage.js`, reordered hostile-JSON save validation and `recap` day-8 checks, made `engine.js` `morning()` atomic with strict integer checks across `rename`/`decor`/`pin`/`eggPlan`/`validateListing`, aligned 80-char name limits and `seasonReport` validation across `homestead.js` and all five Olympic validators, and preserved completed Daily Cup summaries across UTC midnight.
- **UI, minigames, rendering, audio & CSS**: bound `#carnival` to `C.a11y` focus trapping with `Tab` pass-through and inert/closed-details/queued-close guards, preserved `U.readonly`/`U.stale` across reloads and Olympic coaches, stopped `carnival-ui.js` `release()` from resetting CPU `auto` seats on pause, cancelled rAF/timer/`ResizeObserver`/`ImageBitmap` leaks across `arena`, `studio`, `yard`, `locations`, `county`, `ceremony`, `olympics`, `olympic-podium`, `opening`, and `ambience`, synced `score.js` → `soundscape.sync()` to eliminate double-played ambience and disposed orphaned Web Audio nodes on suspended/interrupted contexts, fixed `opening.css` `body.calm .daylight` curtain freeze, fixed `#popup` sticky header padding/overflow across five stylesheets, upgraded WCAG focus-ring contrast, enforced `pointer-events: none` on passive HUD/FX overlays, and raised primary mobile controls to `>= 44px`.
- **Verification**: added `tests/review-regressions.cjs` (21/21 pass). Verified 104/104 JS syntax checks, 39/39 pure-Node test suites, fresh `Chicken-League-Pages.zip` build `bdee331dadac` (115 files, 115/115 HTTP 200, `offline-browser.cjs --smoke` pass), 14/14 repo Playwright suites, and a 42-check multi-viewport live browser sweep (`1366×850`, `390×844`, `320×640`) with 0 console/page/HTTP errors and 0 horizontal overflows. See `tests/RESULTS.md` for full counts.

## 2026-12-28 — Milestone 3 concepts and repository hygiene

- **Milestone 3 · Readable screens concepts**: Rendered three distinct `1280 × 800` UI directions in `design/readable-screens-concepts/` (`1-barn-chalkboard.png`, `2-county-broadsheet.png`, `3-fairground-pennants.png`, and `compare.png`) using the game's real `Coop` / `CoopText` fonts, live county backdrops, 3D bird sprites, and pixel icons (`>= 16 px` minimum font across all 9 screens, `21–37` words on Yard, `47–69` on Race Planning, `3` Market tabs, zero jargon/overflow). Recorded status and links in `GOAL.md`; awaiting selection before editing game screens.
- **Repository hygiene & CI**: Removed `11,438` stale temporary files (`2.31 GB`) from ignored `scratch/` directories; added `.gitattributes` to standardize LF line endings and binary asset handling across Windows and Linux CI; added `node tests/review-regressions.cjs` to `.github/workflows/ci-pages.yml`; synced missing `tests/scorecard.cjs`, `tests/league-motion.cjs`, and `tests/barn-race.cjs` entries into `README.md`.
