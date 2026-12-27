# Chicken League

Open [index.html](./index.html) in a modern browser. Choose **Start game** on the [title screen](./design/title-screen.png) to enter the yard. Manage a farm in an eight-day season, climb from Backyard to Crown, and win the Crown final with a chicken you bred to earn the Golden Egg. You can keep playing after winning.

The first visit plays an [opening film](./design/opening-preview.mp4) from sunrise to the photo finish. If your browser blocks audio, choose **Play with sound** to hear it from the beginning. The speaker toggles mute. **Pause** holds the picture and soundtrack together. **Skip** or Escape jumps to the title. Later visits open the menu. **Play intro** replays the film. Reduced motion skips automatic playback and keeps the title still.

Use **Settings → Opening** on the title screen to adjust [First Flight](./assets/first-flight.mp3), the opening music and effects mix. The game includes the stereo MP3. The [WAV master](./design/first-flight.wav) and video preview stay outside the Pages build. Sound generated the original score and field sounds. The mix combines them with the game's whistle, gate, footfalls and other race effects.

**Continue** resumes the last saved decision. **Careers** lets you choose a slot, import a save or start a named farm with a league seed. Using the same seed reproduces the opening schedule. **Settings → Title screen** returns to the menu. Opening the title or watching the film leaves your careers untouched.

Use [the title link](./index.html#/title) to go straight to the menu or [the play link](./index.html#/play) to enter the current slot immediately. Refreshing a location such as [the league](./index.html#/league) reopens that location.

## Music around the county

[Listen to the 57-second sound tour](./design/county-soundtrack.mp3). Each location has a separate background recording and an original instrumental theme. The music follows the camera when you settle near a landmark. Leaving and returning during one session resumes a theme where you left it. The overview keeps the last location playing.

| Place | Music | Background details |
| --- | --- | --- |
| Title | [Ribbon in the Sky](./assets/music-title.mp3) | Wind and distant birds |
| Farm | [Clover Lane](./assets/music-yard.mp3) | Chickens scratching and clucking |
| Market | [Going Twice](./assets/music-market.mp3) | Carts, coins and trading stalls |
| Nest | [Under the Shell](./assets/music-nest.mp3) | Soft peeps and straw |
| Clubhouse | [Last Call at the Coop](./assets/music-club.mp3) | Fire and teacups |
| League Square | [Pennant Hall](./assets/music-league.mp3) | Fountain, footsteps and paper |
| Racetrack | [Before the Bell](./assets/music-match.mp3) | Fluttering pennants and the starting gate |
| Race | [Breakaway](./assets/music-race.mp3) | Grandstand cheers and running feet |

Open **Settings** to switch Music or Ambience on or off. **Sound levels** in a career has separate sliders for both, plus the opening film, interface, chickens and crowd. The speaker mutes the game. If your browser requires a gesture, select **Play sound** on the title.

Sound generated the original music and location recordings. The development script `design/export-soundtrack.py` aligns musical phrases, blends loop seams, matches levels and renders the listening tour. It uses NumPy, SciPy and FFmpeg. The game plays local MP3s.

## Run a season

Open **Desk** beside **Farm book** on the lineup panel. All six pages use your current career.

- **Work** assigns the best available reserve or pasture bird automatically. Forage rewards Forage skill. Egg gathering rewards Flair and gives hens an advantage. Care restores 1 Pep to your entrant. A bird that races or drills cannot work that day. Shifts repeat through day eight and pay when the league race settles.
- **Contracts** are under Work. Sign one per season. Deliver three shifts and win three corresponding heats, or take a sponsor order for five heat wins. Only progress after signing counts. Forage pairs with Forage, eggs with Flair and care with Dash.
- **Pasture** holds 15 permanent chickens. Move or swap before lock, before auction bids or at the fair. Keep at least two active racers. Moving a chicken out banks its streak. Pasture chickens rest, work and age. Bring them back to train, race or breed. Retired birds remain available to visit.
- **Hatchery** offers both sexes of Classic for 115 and a rotating Dragon, Bloom or Frost for 155. One purchase is available per day before lock or during listings. New birds replace a loan first. At the market, sell one eligible bird directly to the co-op for 40% of its appraisal rounded down to five, or list for competitive bids.
- **Lineage** follows parents, grandparents and offspring and tracks both legendary recipes. Start two different birds, train a reserve and win four fixtures to earn a breeding stamp. One stamp guarantees a hen or rooster on a successful hatch. Stamps carry over. The lab filters the normal inheritance possibilities for the highest roll in your chosen skill.
- **Cup** enters an eight-farm Harvest Cup. Win three knockout rounds before the season ends. Play one round per day before lineup lock. A round costs 1 Pep and leaves the league table and streaks alone. Victories pay 6, 10 and 20 coins plus prestige. The separate Daily Cup is still a shared-seed challenge.

Two active chickens cost 30 coins per day. Each extra racer costs 4. Every three pasture birds, rounded up, cost 1. The game protects two days of feed on purchases. An extra perch costs 105 or 155. If your third bird fills the coop on fair night, try moving it to pasture before hatching.

### Season investments

From season three, open **Desk → Season** to [spend surplus coins](./design/season-investments.png). Each choice leaves two days of feed in reserve. The annual recap shows what you spent.

| Choice | Price | When to use it |
|---|---:|---|
| Relay Shield | 55 | Enter before lineup lock on day one or two. From entry onward, win league races with three different birds and collect at least one heat win in each of Dash, Forage and Flair across the flock. Earn 8 prestige, a breeding stamp and a permanent shield on the farm. |
| Sports clinic | 30 | With the veterinary clinic built, give one active racer at 0–2 Pep an immediate 2 Pep before lock. Available once each season. |
| Heritage egg | +70 | With the breeding lab built, select a retired bird from your Hall with two wins or a rosette. Pair it with an eligible active partner in the Nest. Pay the extra fee only if the egg hatches. Each retiree gets one successful pairing. After a Heritage hatch the lab rests for two fairs. |

A Heritage egg uses the regular fair-night egg slot. Family restrictions, type recipes and space requirements still apply. You can switch back to active parents or skip the egg for free.

### Find a partner at auction

Use [Pairs](./design/auction-pairs.png) on days 2, 5 and 8. Pick a target egg to filter the lots. Each match names a compatible active mate in your flock. **New** marks recipes you have yet to hatch. A listed bird may sell, so the suggestions exclude your own listing. Make room for the purchase before bidding and leave a perch or move a bird to pasture at the fair.

On a [winning receipt](./design/market-egg-plan.png), pick an egg type and save the proposed pair. From season 3, win a league race with an auction purchase and hatch an egg with that racer and an active partner by the end of the following season. A [Market Star](./design/market-star.png) saves 20 coins and awards 5 prestige once per purchase. Only one bonus applies per egg. Birds still age out at five. The award excludes direct Hatchery recruits and Heritage eggs.

For example, a Heritage hatch in season 3 means seasons 4 and 5 use active parents. Another eligible retiree can breed in season 6. Existing saves keep completed pairings and pending plans. The new wait starts with your next successful Heritage hatch.

### Live coaching

Lock a bird with at least 3 Pep. Choose **Coach live → More calls** at any remaining gate. Hold to see one heat before deciding. The chosen call resolves the rest of the race.

| Call | Skill change | Pep cost |
|---|---|---|
| Whistle | +3 now | 3 on a hit, 2 for Bold, 4 on a miss |
| Sprint | +4 now and −1 in the following heat if one remains | 4 |
| Pace | +1 now | 2 |
| Focus | +2 now and +1 next heat | Usual whistle cost |
| Counter | +6 if the rival whistles now, +2 if they coast | Usual whistle cost |
| Signature | +3 and activate the special bonus once, even when dormant | 4 |

[Counter](./design/coach-counter.png) is available while the rival can still whistle. The menu shows your chance to win the current heat in each case. Try holding until the score is tied 1–1. If they already whistled, use a regular whistle or another call.

## Build your flock

Choose **Farm book** beside **Your flock**. It opens the racing builds, [chicken types](./design/type-grid.png), [rivals](./design/rival-preview.png) and [farm projects](./design/upgraded-farm.png).

### Hatch your first Dragon

1. Use the dumbbell to train a reserve in **Dash**. Race the other starter to commit the drill. The reserve learns Sprinter.
2. Go to **Nest → Breeding pair**. Pick the trained bird and an unrelated partner of the opposite sex. Both must be permanent chickens aged 1–4.
3. Tap **Dragon** to save that pair and egg type. The choice carries through reloads and ordinary day changes. Selling or releasing a parent clears the plan.
4. Leave a free perch. After day eight’s auction, confirm the [egg](./design/dragon-egg.png). The chosen type is guaranteed. The [hatchling](./design/dragon-hatch.png) can [race next season](./design/dragon-race.png).

All [15 special chickens](./design/special-motion.gif) share Classic’s scale. Open **Farm book → Types** to browse recipes, see the [ten new breeds in four color sets](./design/new-breeds.png), and preview a race or a farm walk. You can try any type before hatching it.

![The original chicken and five special types, shown from four directions](./design/chicken-types.png)

| Chicken | How to breed one | Race advantage |
|---|---|---|
| Classic | Any eligible pair | Original traits and plumage |
| Dragon | A Dash drill on either parent | +1 Dash on dry tracks |
| Bloom | A Forage drill on either parent | +1 Forage in mud |
| Frost | A Flair drill on either parent | +1 Flair in mud |
| Storm | At least one special parent and two different trained skills across the pair | +1 Dash and Forage in heats one and two at full Pep |
| Phoenix | At least one special parent and a rosette on either parent | No tired skill penalty |
| Ghost | Train Dash and Flair across the pair | +1 in the last heat with no current winning streak |
| Clockwork | Two drills in the same skill across the pair | +1 in the heat you whistle |
| Tide | Train Forage and Flair across the pair | +1 Forage at full Pep and +1 Pep when resting |
| Crystal | Frost parent and a Flair drill on either bird | +1 when the rival whistles |
| Vampire | Ghost parent and a Dash drill on either bird | +1 Dash on a streak or after a personal best of two wins |
| Mushroom | Bloom parent and a Forage drill on either bird | +1 Dash in mud |
| Celestial | Storm parent and a rosette on either bird | +1 in every County Medley heat |
| Mimic | Two different special types | +1 in the rival’s strongest skill by base plus drills at 2 or more Pep. Ties favor Dash, then Forage |
| Celestial Dragon | Celestial × Dragon with all three skills trained across the pair | +1 Dash on dry tracks and +1 in every County Medley heat |
| Eclipse Phoenix | Phoenix × Vampire with a rosette on either bird | +1 in every heat below 2 Pep to offset fatigue. Otherwise +1 Flair |

A special parent also unlocks its own type. Rival farms breed special chickens, and the hatchery sometimes sells Dragon, Bloom and Frost birds. Only chickens you hatch add discoveries to your Farm book. Drills, racing builds and habits stay with the parent.

### Race effects, sounds and colors

Open **Farm book → Types** and choose a special chicken. Select **Race ability**, **Farm walk** or **Hatch**, then tap the speaker to hear that sound once. You can try all 15 breeds before hatching them. Use the arrows to change types. To dress one of your own birds before lineup lock, go to **Farm book → Flock**, pick a special chicken, open **Race colors**, and equip a color for free. You can also open the color picker from the bird’s profile.

[Watch and hear all 15 pairs of sounds](./design/chicken-sounds.mp4). Each power plays once when it activates in a heat. If both runners activate, you hear two slightly staggered cues, with stereo separation in Web Audio. A special chicken walking nearby occasionally makes a softer, shorter sound when its footprint appears. The whole flock shares a short cooldown. Classic chickens retain their usual calls.

[Watch the 15 hatches with sound](./design/hatching.mp4). The Fair Night reveal shows the breed emblem on the egg before it cracks. Each breed has its own animation and call. Choose **Skip reveal** to see the result immediately or **Replay hatch** to watch it again. Reduced motion shows the final pose. Regenerate this video with `node design/export-hatches.cjs` while the local server is running.

**Settings → Sound levels → Chickens** adjusts all three sounds. **Ambience** also controls automatic farm sounds. The speaker in the book works with reduced motion and with ambience turned off. Mute silences every version.

The effects in [signature-audio.js](./game/signature-audio.js) use procedural noise, filtered air, changing pitch and short resonances. Web Audio renders them on first use. Browsers without Web Audio use small local MP3s generated from the same code. After editing the sounds, run `node design/export-signatures.cjs --audio` with FFmpeg installed before building the archive. To refresh the video, run `node design/export-signatures.cjs http://127.0.0.1:8563/project-chicken-game/` with the local server, Playwright and Chromium available.

[Founding breeds’ effects](./design/race-effects.gif) · [New race effects](./design/new-race-effects.gif) · [Walking effects](./design/farm-footsteps.gif)

Effects appear automatically in the heats that earn a type bonus. Dragon’s **Afterburn** sends twin streams of flame backward from the wings. Bloom leaves flowers at its footsteps, Frost raises crystal clusters, Storm trails forked lightning and Phoenix unfurls fiery feathers. When [Clockwork and Crystal race each other](./design/clockwork-crystal.png), a whistle from Clockwork can trigger both birds in the same heat. A +1 beside the racer identifies the bonus. The scorecard names the effect for each heat. Replays keep the original color sets, starting Pep and ability triggers. Reduced motion uses stills.

[On the track](./design/race-footprints.png), special breeds leave their usual farm trails in every heat. You can hear a quiet step per runner after the obstacle. The larger power effect and +1 marker appear only when the breed earns its bonus.

In the yard, each step can leave a small sign of that ability. A Ghost sheds wisps, a Clockwork drops gears, and a Mushroom sprouts tiny caps. The marks fade after the bird stops. They are cosmetic and disappear in Reduced motion.

### Develop a racer

Each drill teaches a [racing build](./design/racing-builds.png). The first equips automatically. Switch learned builds for free before locking your lineup.

- **Sprinter** gains 2 Dash with at least 3 Pep.
- **Forager** gains 1 Forage and recovers an extra Pep when resting from zero.
- **Showbird** gains 1 Flair, rising to 2 on a winning streak. Banking ends that streak.

A bird's last four league starts and drills shape its personality. Repeat an action at least twice. The most frequent activity wins, breaking ties in favor of the most recent. Whistling develops **Bold** and saves 1 Pep when a whistle succeeds. Coasting develops **Patient** and lowers the coast cost to 1 Pep. Training develops **Curious** and adds 1 Forage at full Pep.

### Meet a rival again

Every league opponent starts a head-to-head record. Before lineup lock you can challenge one previously faced farm per season on your last shared course. The [rematch](./design/rival-result.png) costs 1 Pep and leaves the day, league points, streaks and coins alone. Winning the exhibition or beating a farm after a loss to it earns a pennant and 3 prestige.

### Improve the farm

Build before locking a lineup or while listing birds at auction. The game protects two days of feed.

| Improvement | Unlock | Price | Effect |
|---|---|---:|---|
| Practice run | Finish a fixture | 45 | Each drill costs 15 coins |
| Rest pavilion | Earn a pennant or win three fixtures | 70 | A drill also restores 1 Pep |
| Sun incubator | Earn a rosette or breed a chick | 75 | Eggs cost 45 coins |
| Greenhouse | Finish a shift | 55 | Foraging and eggs earn 2 extra coins |
| Feed mill | Finish eight fixtures | 95 | Save 2 coins per day |
| Veterinary clinic | Fulfill a contract | 80 | Care restores 2 Pep |
| Training arena | Practice run and six wins | 90 | Drills cost 12 coins |
| Breeding lab | Hatch a special | 110 | Focus an inherited base skill |
| Trophy pavilion | Win a Harvest Cup round | 85 | Each round win earns 5 extra coins and 1 extra prestige |

## Explore the county

[Watch the 16-second tour](./design/county-tour.mp4) or [open the full map](./design/county-preview.png).

The [farm](./design/yard-preview.png), [racetrack](./design/county-oval.png), Market, Nest, Clubhouse and League Square share one island. Drag the ground to pan. Scroll over a point or pinch on a touchscreen to zoom there. The **−** and **+** buttons adjust the view around the center. The terrain and buildings stay in the same places on [phones](./design/county-mobile.png).

- Choose **Map** or press **M** to see the entire island. Select a sign to travel or tap the terrain to zoom in. Choose **Back** to return.
- Select an icon on the minimap for a quick trip. Click an unmarked point to center the camera there. The gold marker shows where the current decision belongs.
- Use the arrow keys or **WASD** to pan, **+** and **−** to zoom and **Home** to return to the last focused location. Reduced motion makes travel instant.
- Roaming hides the current panel. Use the gold action button to resume your day. Travel keeps a pending entrant, tactic or bid in memory. Only an explicit game action advances time.

## Explore the yard

On [desktop](./design/yard-preview.png) the ticket sits beside the pasture. On [phones](./design/yard-mobile.png) it fits underneath in portrait. Select the day for fixtures, the coins for the ledger and the newspaper for The Daily Cluck.

[Watch the flock in motion](./design/farm-walk.gif). Tap a roaming chicken to pick it for the next match. A gold ring marks the entrant. Tap it again for its history and [3D view](./design/chicken-turntable.gif). Drag the bird horizontally to turn it or vertically to tilt the view. With the canvas focused, use the arrow keys and press Home to reset. The matchday board groups the course, rival, heat order, flock and payout. Pick a chicken on its card, inspect it with the info button or train it with the dumbbell. Swipe the flock or use the arrows next to **Your flock** to reach more birds.

Tap open ground or use **Scatter grain** to call chickens over. This costs nothing and has no effect on Pep or standings. Click the barn to visit the Nest or the windmill to visit the Market. Use the expand button to hide the match ticket and flock strip. Tap it again to restore them. Reduced motion keeps the flock still and removes the grain control.

## Explore the village

Select a building or its sign to open its controls. Click a visiting chicken to inspect it. Use **×** or Escape to return to the scene. Keyboard users can Tab between the buildings and press Enter to visit. On [phones](./design/nest-mobile.png), close the counter to pan the map again.

- [League Square](./design/league-preview.png) — Visit the clock tower for [standings and rankings](./design/league-standings.png), the grandstand for rival farms, the newspaper office for the Daily Cluck and saved stories, or the scoreboard for fixtures and results. The board tracks your regular-season wins and losses. Tap the two visiting chickens to inspect their profiles. After lineup lock, they are the actual entrants. See the [phone layout](./design/league-mobile.png).
- [Market](./design/market-preview.png) — Check [auction dates](./design/auction-preview.png) at the striped pavilion. Open the teal stall for yard supplies and the noticeboard for your watchlist and recent sales. Purchases and rehoming open during the listing step on days 2, 5 and 8.
- [Nest](./design/nest-preview.png) — Choose a pair in the round hatchery to see those birds in the square. Check their ancestry under the flowering tree and visit the porch for retirements. Hatch one egg or skip the egg on fair night.
- [Clubhouse](./design/clubhouse-preview.png) — See trophies in the lodge, follow retired birds and alumni at the gold rooster, and watch pinned races or enter the Daily Cup at the outdoor cinema.

The active counter opens automatically at auction time, fair night and the season recap. Closing it leaves the decision pending.

## Your first match

[Watch a full lap](./design/race-lap.gif) or see the [mobile view](./design/race-mobile.png). The blue number 1 marks the inside lane and red number 2 marks the outside lane. Each heat covers one section of the oval. Both runners start the next heat together at the timing line. The checkered stripe ends the third heat. The winner takes two or more heats.

1. Look for the skill used twice on today’s course. Yard ratings already include the ground effect and tiredness. Use the dumbbell to drill a reserve in place of its rest.
2. Lock your entrant to reveal the rival and [plan your race](./design/tactics-preview.png). Choose Coast or a whistle heat for a quick race. With at least 3 Pep, you can also choose [Coach live](./design/coach-preview.png) on [desktop or phone](./design/coach-mobile.png).
3. **Hold** runs one heat and saves the result. The game waits at the next gate. **Whistle** adds three skill points to this heat and runs the rest of the race. Your rival’s order stays hidden until used. Odds ranges cover both possibilities. Base costs are 2 Pep to coast and 3 Pep to whistle, or 4 if you miss. Personalities can reduce the cost. Below 2 Pep, most birds lose one point in every skill until rested.
4. The [scorecard](./design/scorecard-preview.png) shows whether your call changed the result. Choose the suggested starter to advance to tomorrow’s yard with that chicken selected. You can still change your mind. A benched bird keeps its streak. Bank it before lock or risk it for a larger purse.
5. Auctions follow days 2, 5 and 8. Leave a spare perch, an eligible unrelated pair and 60 spendable coins for fair night, or 45 with the Sun incubator.

**Season challenge** — Win at least one Dash, Forage and Flair heat with a single chicken to earn its All-Rounder rosette. Gold skills on the yard card show progress. Each heat counts even in a lost fixture. Rosettes stay with the bird after a sale, and the farm that earned one keeps the credit in its Clubhouse. Try earning one with each starter.

**Try a comeback** — In an empty career slot, use league seed `Willow-13`. Lock Mabel, choose **Coach live** and hold twice. The last heat starts at 1–1. Try a whistle and check the same roll against the coasting odds on the scorecard.

Use the gear to manage three careers, two rolling backups per slot, JSON export and import, volume, reduced motion and instant results. Press **F** for fullscreen or **Esc** to dismiss a dialog or skip a race. All game decisions have button or form controls.

## Daily Cup

Open Daily Cup for three fixtures on a shared UTC calendar. Your career stays exactly where you left it. Copy the result code to share the same decisions with a friend. They can replay it in their own copy of the game. The code carries the date and plays. Your saved league stays on your device.

## What multiplayer means here

One human runs a local league against 63 simulated farms. Each has persistent chickens, a wallet, training and auction choices, rivals and match history. Every day resolves 32 fixtures. Changing computers or opening a different site creates a separate league. There are no live players, server accounts or network leaderboards. Only your commands advance the season.

Saves use IndexedDB with a local storage fallback. A warning appears when only the current session can be used. A confirmed lineup, result or auction is saved before the screen changes. Unsubmitted choices can be changed and are discarded on refresh. Export before clearing site data, switching origins or moving from a preview to Pages.

### Storytelling, audio, onboarding and career modes

- **Storytelling** (`game/story.js`, `game/story.css`): open **Nest → Family tree** or any bird’s **Family tree** button for a 3-generation pedigree with ownership trail and breed/honor tags. High-stakes fixtures display a pre-match marquee banner (Day-8 Tier Finals, former-owner reunions, grudges, or 3+ win streaks). **The Daily Cluck** tracks Alumni Watch and includes a **Season Almanac** (MVP, biggest upset, record auction sale, top breeder). Use **Save card** on a bird profile to export a 540×760 PNG Champion Trading Card.
- **Audio and race feedback** use `game/score.js` for music and location tracks (with `hasAmbience()` and smooth `duck()` dips on big moments), `game/soundscape.js` for procedural details and event cues (skipping duplicate procedural ambient beds when recorded MP3 ambience is active), and `game/ambience.js` for a purely cosmetic 4-season weather cycle (Spring blossoms, Summer fireflies, Autumn leaves, Winter snow). Race banners and the yard cheer respect reduced motion.
- **Ceremonies & rival identity** (`game/ceremony.js`, `game/ceremony.css`): skippable Egg-Hatch reveal, Crown/Golden Egg & promotion podium, Auction Hammer reveal, 6 distinct pixel-art rival archetype badges with grounded banter quotes, and Daily Cluck dynasty headlines.
- **Strategic planning** (`game/planner-ui.js`, `game/planner-ui.css`): 3-day Week-Ahead lookahead strip in the yard, pure What-If Breeding Simulator in the Nest (`0→1→2→0` drill cycle without spending coins), Clubhouse Hall of Records, and contextual attention pips.
- **Async social, oval replays & hotkeys** (`game/social.js`, `game/social.css`, `game/hotkeys.js`, `game/a11y.js`): checksummed `CLB1` Champion Codes with deterministic zero-stakes Exhibition Spar, `CLR1` single-match replay codes, live 3D isometric **Watch on the oval** playback for both spars and imported replays, shareable `#/?seed=&mode=` challenge links, desktop power hotkeys (`1–5` flock, `b` Farm book, `d` Desk, `?` legend, `h`/`w`/`c` live coaching gates), and modal focus trapping with polite `aria-live` status announcements.
- **Commentary, Chronicle & Crown AI** (`game/commentary.js`, `game/chronicle.js`, `game/planner.js`): deterministic trait-aware heat commentary (quirks, builds, moods, all 15 breed signatures, dual collisions, Counter/rival signals), style-specific auction outbid banter, **Export Dynasty Book** print-friendly offline HTML keepsake in the Clubhouse, and tier-scaled County/Crown rival signals (`C.aiSignal`: `Focus`, `Sprint`, `Counter`, `Signature`; Backyard/Market stay `0`).
- **Onboarding & recipe tracking** (`game/guide.js`, `game/guide.css`): collapsible, dismissible Season-1 Day 1–8 coach banner, one-time Season-3 and advanced-breed milestones, and a pinned breed target tracker in **Farm book → Types** that highlights needed drill skills during training and matching auction **Pairs**.
- **Career modes & customization** (`game/modes.js`, `game/modes.css`): choose among four starting presets when creating a new farm — **Founding Farm** (`standard`), **Struggling Coop** (`struggling`), **Breeder’s Ironman** (`ironman`, fixed-price Hatchery closed), and **Crown Survival** (`crown`). Pick an 8-color team scarf in farm rename, toggle **Fast graphics** in Settings to cap portrait render resolution at 128 px, view deterministic **Daily Cup** theme headers, and display a pinned Hall of Fame legend badge in the pasture.

## Static hosting

Use [the Pages ZIP](./Chicken-League-Pages.zip) for hosting. Its root contains `index.html`, `.nojekyll`, `manifest.webmanifest`, `sw.js`, `game/` and the runtime subset of `assets/` (including all 47 MP3s). Extract it into the publishing directory for GitHub Pages. All runtime URLs are relative. No installation, build step, tokens or backend are needed. The source also works directly from disk (service worker registration only runs over `http`/`https`). On hosted origins, the versioned service worker (`ctl-pages-<build>`) uses two-tier caching: `CORE_ASSETS` are precached eagerly on install, while `AUDIO_ASSETS` (the 47 MP3s) cache on demand and can be warmed via **Settings → Cache audio for offline** (`CACHE_AUDIO` → `AUDIO_CACHED`).

Rebuild the archive from the project root with `python design/build-pages.py`. The script produces a deterministic ZIP, injects `manifest.webmanifest` and service worker registration into the packaged `index.html` only, versions script/style/terrain references, validates two-tier SW coverage and checks all local paths. `.github/workflows/ci-pages.yml` runs JS syntax checks, rule/simulation tests, the Pages build and `tests/pwa-offline.cjs` on pushes and pull requests to `main`. The design, research, art boards, old paintings and development tools stay outside the ZIP.

## Procedural pixel art

The opening uses the same 3D chicken, building and trophy models as the game. On the [animated title screen](./design/title-preview.mp4), three cloud layers drift across the sunrise. Gusts ripple through four rows of grass, wheat and flowers, and butterflies land on the swaying blooms. The browser draws the scene in real time. Both preview videos stay outside the release. Regenerate the opening film preview and title image with `node design/export-opening.cjs` using Playwright, Chromium and FFmpeg.

[League Square](./game/league-art.js) and the other [village models](./game/village.js) share the farm’s 3D primitives, camera, light, materials and chicken scale. [The county model](./game/county-model.js) combines all six places, farmland, roads, bridges, river and shore in one 3D scene. The [camera](./game/county.js) draws the visible area of a 3360 × 2080 pixel terrain image. Live layers draw the flock, visitors, windmill, purchases, course obstacles and scoreboard. The browser can regenerate missing terrain from the model.

The racetrack and Rivals terrace use the same articulated chickens as the yard. The map keeps a still crowd for reduced motion. A 40-frame sheet adds the moving birds and their shadows, with the seats, railings and canopies included in the depth calculation.

After changing static scenery or spectator poses, run `node design/export-county.cjs` with Playwright and Chromium installed, then `python design/build-pages.py`. The exporter uses FFmpeg for lossless PNG compression when available. The terrain, spectator sheet and matching scripts share a version in the archive.

[The yard](./design/yard-preview.png) and [race](./design/race-preview.png) are rendered locally. [pixels.js](./game/pixels.js) builds a jointed 3D bird from its inherited appearance, team scarf and pose. [sdf.js](./game/sdf.js) ray marches its signed distance fields in JavaScript, shades visible surfaces and outputs a pixel grid. The [profile viewer](./game/model-view.js) uses the same model as the yard, career races and Daily Cup. No model files, external art service or 3D engine are required. 

[Watch the camera sweep](./design/world-sweep.gif) to see the farm and racetrack from changing angles. [pasture.js](./game/pasture.js) and [landscape.js](./game/landscape.js) build the two 3D environments using [world.js](./game/world.js) and [models.js](./game/models.js). The [21 course props](./game/obstacles.js) share the same ray marcher. The world camera moves freely at a fixed isometric angle. Race playback frames the oval automatically. The browser caches the scenery and updates moving models separately. [yard.js](./game/yard.js) handles movement on a separate clock. The art has no effect on match rolls. The [minimap and yard tools](./game/items.js) use miniature 3D models. The [interface renderer](./game/interface.js) builds wood grain, parchment, brass edging, coins and dropdown arrows on a pixel grid. It runs separately from the career simulation. Profile backgrounds use a miniature paddock. The auction stalls, trophy shelf and nest use the same renderer as the minimap.

[Utility icons](./game/icons.js) and skill symbols use original pixel drawings. The game groups adjacent pixels into short horizontal runs and displays them as crisp SVG shapes. Team crests are composed separately in SVG. The loading and browser icon is a fixed pixel export of a rendered hen.

[Coop and Coop Text](./design/coop-font.py) turn original glyph grids into local WOFF2 fonts. The display face handles headings. Two weights of Coop Text cover labels, tables, descriptions, replay codes and inputs. Digits in the text face share a common width, and both weights use the same spacing. Names with characters outside the included set use the browser’s fallback font. To regenerate the fonts, run `python design/coop-font.py` with FontTools and Brotli installed.

To rebuild the optional [sprite review pack](./assets/npcs/league-chicken/), run `node design/export-flock.cjs` with Playwright and Chromium installed. The exporter uses the local character validator if available. Set `CTL_ART_VALIDATOR` to its Python script path to override the default. The game requires neither the exported frames nor the validator. Run `node design/export-turntable.cjs`, `node design/export-world.cjs` or `node design/export-race.cjs` with the same tools and FFmpeg on PATH to regenerate the chicken turntable, world camera sweep or race preview.

## Tests

The rules checks use Node.js. The browser checks require Playwright and its matching browsers as development tools. Pass the URL of a local static preview, including its project subpath, in place of the example URL.

```sh
node design/league-checks.mjs
node tests/traits.cjs
node tests/coaching.cjs
node tests/loop.cjs 500
node tests/transactions.cjs
node tests/homestead.cjs
node tests/investments.cjs
node tests/season-desk.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 390
node tests/compact.cjs http://127.0.0.1:8563/project-chicken-game/ chromium
node tests/opening.cjs 420
node tests/opening.cjs 2100 lateCounter lateWhistle counter training
node tests/farm-strategies.cjs 64 20
node tests/farm-strategies.cjs 64 20 single
node tests/farm-strategies.cjs 64 20 market
node tests/farm-strategies.cjs 64 20 scout
node tests/market-star.cjs
node tests/story.cjs
node tests/juice.cjs
node tests/modes-guide.cjs
node tests/ceremony.cjs
node tests/planner-ui.cjs
node tests/social-hotkeys.cjs
node tests/commentary-chronicle.cjs
node tests/social-replay-a11y.cjs
node tests/rival-tactics.cjs
node tests/balance-crown.cjs 20 20
node tests/compaction.cjs
node tests/pwa-offline.cjs
node tests/auction-pairs.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 390
node tests/farm-desk.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 1280
node tests/season.cjs 250
node tests/balance.cjs 100 100
node tests/dynasty.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 1440
node tests/abilities.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 1280
node tests/live.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 390
node tests/soundtrack.cjs http://127.0.0.1:8563/project-chicken-game/ chromium
node tests/signature-audio.cjs http://127.0.0.1:8563/project-chicken-game/ chromium
node tests/hatch-effects.cjs http://127.0.0.1:8563/project-chicken-game/ chromium
node tests/front-door.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 1366
node tests/opening-audio.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 390
node tests/browser.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 390
node tests/browser.cjs http://127.0.0.1:8563/project-chicken-game/ firefox 1280
node tests/browser.cjs http://127.0.0.1:8563/project-chicken-game/ webkit 412
node tests/persistence.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/art.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/scenery.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/volume.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/yard.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/hud.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/county.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/locations.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/league.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/track.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/features.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/repro.cjs http://127.0.0.1:8563/project-chicken-game/
```

See the [current balance report](./design/auction-balance.md), [design audit](./AUDIT.md) and [automated test results](./tests/RESULTS.md) for the balance run, implementation choices and remaining work.
