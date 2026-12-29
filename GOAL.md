# Goal: make Chicken League good enough to sell on Steam

Written 2026-12-28 after playing and measuring the current build. Pictures of the main findings: [design/steam-review.png](./design/steam-review.png).

## The goal, ready to paste

> Bring Chicken League to the standard of a well-reviewed paid Steam game, working from `GOAL.md`. The art is already strong. Make the racing as exciting to watch as the world is to look at, make every screen readable at a glance, and make one more race hard to resist.
>
> Work through the six milestones in order: smooth, race day, readable screens, the pull, a richer world, Steam-ready. Finish each milestone's "Done when" list before starting the next, and measure each item in the running game.
>
> For the race, the screens and the world, first show me three different concepts as pictures. Build only the one I pick. Ask me before changing odds, prices or rewards.
>
> Keep the farm-and-competition feel, the pixel art, the approved First Light title and every existing save. Add no new modes, currencies or menus. Test every change at 1280 × 800, 1920 × 1080 and 2560 × 1440, with a mouse, keyboard only and controller only. After each milestone, show me before-and-after pictures, the measurements, and anything that failed or wasn't tested.
>
> The goal is met when all six "Done when" lists pass and ten new players have finished the playtest in milestone 6.

## Where the game stands

**Keep these.** The map, buildings and birds have a style of their own. The title and opening film set a high bar. A day takes about four clicks. There are 15 special breeds, music for each location, five minigames, and tests that cover the rules and saves.

**These hold it back**, most important first:

| # | What a player notices | What I measured |
|---|---|---|
| 1 | **The race looks far away.** The racers are smaller than the crowd. The exciting camera already exists, but it's behind a **Follow** button and off by default. | Racers are about 60 px tall on a 900 px screen, and about twice that with Follow on. |
| 2 | **Winning feels like paperwork.** The finish gets a small label for about a second, then a page of percentages opens. | The results screen shows 272 words. |
| 3 | **The game stutters.** All art is drawn by the processor, on the same thread that handles input. | County map: 9–55 frames per second, with 1.5 s and 1.3 s freezes as it opens. Yard: 16–59. This was on an RTX 3090 PC that was about 60% busy with other work. |
| 4 | **Too much small text.** Every panel is the same cream and brown, so nothing stands out. | The race planning screen shows 223 words, 83% of them under 16 px. |
| 5 | **Your big call rarely matters.** The whistle is the signature move. | In 200 simulated opening seasons, it changed the result 78 times out of 549 (14%). |
| 6 | **New players mostly lose.** | The same simulation won 42% of first races. Over 2,100 seasons, picking the best bird without calls won 42% of races, and careful play won 50%. |
| 7 | **Too much to learn at once.** | League Square has 8 tabs, the Desk 6 and the Farm book 4. How to play has 12 topics. |
| 8 | **The season's best moment can fall flat.** In my playthrough, an auction purchase filled the coop, so Fair Night opened with a greyed-out Hatch button and "No free perch for egg". | Seen once, in season 1. |
| 9 | **No controller support outside Coop Carnival.** | It takes 44 presses of Tab to reach **Lock in** from the yard. |

Two small visual fixes: at 1440 × 900 a beam of light runs through the words "Play sound" on the title screen, and Flight School still has mountains behind it.

![Steam review findings showing the original race camera, scorecard wordiness, frame times, and text sizes](./design/steam-review.png)

## Milestones

Targets are my proposals unless they're marked as Valve's rule.

### 1 · Smooth

Everything later adds more to draw, so this comes first. Prepare bird and scenery pictures ahead of time instead of calculating them during play. Move any remaining heavy drawing off the main thread or onto the graphics card.

**Done when**
- The yard, map and race hold 60 frames per second at 1920 × 1080 on this PC, with 95% of frames under 20 ms.
- No freeze is longer than 100 ms when opening the map, changing location or starting a race.
- The game holds at least 30 frames per second at 1280 × 800 on a real Steam Deck (Valve's rule).
- The art looks the same as before in side-by-side pictures.

**Result, 28 December 2026.** Met, except that nobody has tried it on a real Steam Deck. At 1920 × 1080, in a fresh browser with other programs using most of this PC's processor:

| | Before | After |
|---|---|---|
| Yard | 41 fps, 95% of frames under 67 ms | 60 fps, under 18 ms |
| Map | 30 fps, under 93 ms | 60 fps, under 19 ms |
| Race | 55 fps, under 24 ms | 60 fps, under 18 ms |
| Longest freeze opening the map | 245 ms | 61 ms |
| Longest freeze changing location | 140 ms | 90 ms |
| Longest freeze starting a race | 2,129 ms | 76 ms |

[Before and after](./design/smooth-before-after.png). Two things are left: a freeze of about two seconds while the game first loads, and one 131 ms freeze opening the lineup at 2560 × 1440.

![Before and after performance comparison across yard, county map, and race](./design/smooth-before-after.png)

### 2 · Race day

The race should be the picture that sells the game. *Three concepts first.*

- Start close on the racers. Cut or pull back only when it helps the story: the gate, the whistle, an overtake, the final straight.
- Draw the close view at full detail. Today it enlarges a finished picture.
- Give each skill its own look on the track, so you can tell Dash, Forage and Flair apart without reading.
- Make the whistle an event: a held breath, a burst of speed, the crowd on its feet.
- Build to a finish. A close heat slows at the line. The winner struts, the flock mobs them, and the loser reacts.
- Show the win first: the bird, the score, the coins and what comes next. Put the odds and rolls behind **How it happened**.

**Done when**
- Racers are at least 120 px tall at 1440 × 900 for most of the race, and larger than the crowd.
- Shown a muted clip, 8 of 10 people can say who won and when the whistle was used.
- The first results view has 40 words or fewer, with the full scorecard one press away.
- A normal race lasts 10–15 seconds and can always be skipped. Reduced motion still tells the whole story.

**Result, 28 December 2026.** Built as **Big Shadows**, the first of the [three concepts](./design/race-day-concepts/): each bird's shadow on the barn is what it thinks it is, and the bigger one is winning. The muted-clip check is still open, because it needs ten people. Everything else on the list is met.

| | Before | After |
|---|---|---|
| Racers at 1440 × 900 | about 60 px tall | about 230–250 px, roughly three times the crowd |
| Words on the first results view | 181 | 16–19, with the full scorecard one press away |
| Length of a race | 10.5 s | 10.5–12.8 s, with **Skip** always on the screen |
| Longest freeze in a race | 76 ms, at the start | 67–83 ms, one to three times a race |

Races ran at 60 frames per second at 1280 × 800, 1440 × 900, 1920 × 1080 and 2560 × 1440, with 95% of frames under 17 ms. The winner is visibly in front at the line in all 3,000 mixes of calls, rolls and courses tried. With reduced motion, three still pictures on the win tell the race.

[Before and after](./design/race-day-before-after.png) · [Film of one race, silent](./design/race-day.mp4), ready for the muted-clip check. League races can't be played with a controller yet; that is part of milestone 6.

![Before and after comparison of the Big Shadows barn race and simplified results screen](./design/race-day-before-after.png)

### 3 · Readable screens

One question per screen, with one obvious answer button. *Three concepts first, shown on the yard, race planning and market screens.*

- Create one set of text sizes, colours, spacing and button styles. Move all screens to it. Today there are 38 stylesheets and 28 text sizes.
- Keep three levels of importance: the decision, what helps you decide, and details on request.
- Replace number tables with pictures where you can, such as bird against bird with three clear heat matchups.
- Use plain words. Drop or hide labels such as `SIM`, `B001`, `RULESET DC1` and `1 mist · 1 stripe tokens`.
- Cut the tabs: at most four in any panel.

**Done when**
- No text is under 16 px at 1280 × 800, and there's a larger-text setting. (Valve's rule is that no character is under 9 px tall. At 16 px, this font's small letters are exactly 9 px.)
- Race planning shows 80 words or fewer before you open details, and the yard 60 or fewer.
- After five seconds on any main screen, 8 of 10 new players can say what they're being asked to do.
- Colour is never the only signal, and text contrast is at least 4.5 to 1.

**Result, 28 December 2026.** Built as **Fairground Pennants**, the third of the [three concepts](./design/readable-screens-concepts/), in the game's own pixel lettering. The five-second check is still open, because it needs ten people. Everything else on the list is met.

| At 1280 × 800 | Before | After |
|---|---|---|
| Words in the yard | 80 | 34 |
| Words on race planning | 148 | 59 |
| Words at the auction | 94 | 52 |
| Smallest text, over 44 screens | 10 px, with small text on 43 of them | 16 px |
| Text under 4.5 to 1 contrast | on 41 screens | none |
| Most tabs in one panel | 8 | 4 |
| Presses of Tab from the yard to the race button | 43 | 15 |

**Larger text** in Settings raises everything by a fifth, to 19 px or more. Everything that isn't today's decision moved into one **Menu**. The exact odds are behind **Details** on race planning. No odds, prices or rewards changed. Longer reading, such as the scorecard, the Daily Cluck and How to play, still runs past 100 words.

![Before and after comparison of the yard, race planning and auction](./design/readable-screens-before-after.png)

**Concepts ready, 28 December 2026.** [Compare all three](./design/readable-screens-concepts/compare.png) ([1 · Barn Chalkboard](./design/readable-screens-concepts/1-barn-chalkboard.png) · [2 · County Broadsheet](./design/readable-screens-concepts/2-county-broadsheet.png) · [3 · Fairground Pennants](./design/readable-screens-concepts/3-fairground-pennants.png)). All nine 1280 × 800 concept stills meet the `>= 16 px` font floor, word limits (`21–37` words on Yard, `47–69` on Race Planning), `<= 4` tab cap, and plain-word rules.

![Side-by-side comparison of the three Readable Screens concepts across Yard, Race Planning, and Market](./design/readable-screens-concepts/compare.png)

### 4 · The pull

Players should come back because they care about a bird and want to see what happens next. No timers, streak penalties for being away, or paid shortcuts.

- **First ten minutes:** one race, one choice, one win worth celebrating, one reason to race again. Introduce the market, Desk, Olympics and breeding one at a time, when each first matters.
- **Calls that matter:** make the whistle change more races, and make every call the best choice in some situation. Rival farms chose Pace 0 times in 19,077 recorded calls.
- **Birds you remember:** give each one visible habits, a rival, and a story that grows with their results.
- **Always something close:** after every race, show one thing nearly earned, such as a skill, a rosette, a rival's rematch or an egg.
- **Fair Night always pays off:** warn early about a full coop and offer the fix in one press. Every season should end on a hatch or an equally big moment.

*The odds changes here need your approval. Test them by simulation and keep old saves working.*

**Done when**
- In simulated first seasons, picking the best bird without calls wins 48–52% of races, careful play wins 57–62%, and racing the same bird every day stays under 40%.
- The whistle changes the result at least 25% of the time it's used.
- Every call is the best option in at least 5% of tested situations.
- No season reaches Fair Night with a blocked egg and no earlier warning.
- In playtests, 7 of 10 new players start season 2 without being asked.

**Result, 28 December 2026.** Built with the full odds package you approved. The playtest is still open, because it needs ten people. Everything else on the list is met.

| First seasons, 1,500 simulated farms | Before | After | Goal |
|---|---|---|---|
| Best bird each day, no calls | 40.9% of races won | 48.4% | 48–52% |
| Careful play | 50.3% | 61.5% | 57–62% |
| Same bird every day | 33.7% | 37.4% | under 40% |
| Whistle changes the result | about 15% of the time | 27.8% | at least 25% |
| First race won, without calls | 42% | 54% | |
| Least useful call | Pace, never chosen by rivals | Focus, best in 10.5% of situations | at least 5% |
| Fair nights with a blocked egg and no warning | not warned at all | 0 of 240 seasons | 0 |

- **First ten minutes.** A new farm starts with one race on a course that suits one of its birds. The market, Desk, Olympic Grounds and Nest open on days 2 to 5, and **Show it all now** in the Menu opens everything.
- **Always something close.** The win screen now ends on one thing within reach instead of a second line of statistics. It still has under 40 words.
- **Birds you remember.** Each bird has a favorite spot and habit in the yard, and a story on its page. The bird that beats you most becomes your rival and turns up at the back fence. Every win hangs a pennant between the barn and the windmill.
- **Fair Night.** A blocked egg is announced days ahead. When one move solves it, the button beside the warning makes it. A season without an egg closes on its result, led by the bird of the season.
- **The season's ending.** Built from [Hold It to the Light](./design/season-finale-concepts/README.md), the concept you picked. Hold the egg to the light to see the chick's shadow inside, and keep holding to hatch it. The barn lights up, and then your best bird's shadow fills the wall. It wears a crown after a prize, a promotion or a winning season. Every season now ends this way, not only the promoted ones.
- **How an auction ends.** Built from [Last Lantern Lit](./design/auction-concepts/README.md), the concept you picked. Every farm that bid has a lantern lit in a dark tent. The price climbs, and each lantern goes out at that farm's real limit until one is left. Wins, losses, ties, your own sales and birds nobody wants each have their own ending.

Coasting isn't counted as a call. It's the best choice in 1.5% of situations, because saving Pep mostly pays off later. Old careers load unchanged, keep all their places open, and replay old races with the old odds.

**Different from the card you approved**
- Every bird must have 15 inherited skill points, so Mabel is 7/5/3 plus a talent of her own worth one Dash, and Barnaby 3/5/7 plus one Flair. They race at the approved 8/5/3 and 3/5/8. Chicks don't inherit the extra point.
- County and Crown rivals now use Pace when they're saving Pep. Backyard rivals forget to whistle 9 times in 10.
- All 14 County Circuit stages have new targets that can be reached with the new odds.
- Mabel's Return charges 240 coins for winter repairs instead of 220, so that its choice still matters.
- Daily Cup codes now start with `CTL2`. Old `CTL1` codes still replay with the old odds.

![Before and after comparison of a win, a full coop on day 6 and fair night](./design/the-pull-before-after.png)

![Before and after comparison of the egg, the hatch and the end of the season](./design/season-finale-before-after.png)

![Before and after comparison of an auction ending](./design/auction-before-after.png)

### 5 · A richer world

*Three concepts first.* Build on the art instead of replacing it.

- **Light and weather:** dawn, noon, dusk and lantern-lit nights that change shadows, water and windows. Rain that leaves puddles and wet feathers.
- **Your farm shows your story:** trophies, upgrades, retired birds and new breeds all appear in the yard.
- **Each league looks grander:** from a village track in Backyard to a night stadium for the Crown.
- **Life up close:** birds that greet, squabble, nap and react to the last result.
- **One look everywhere:** the same light direction, outline and pixel size across the farm, races and minigames. Swap Flight School's mountains for farmland.

**Done when**
- Any random screenshot of the yard, a race or a location looks good enough for the store page.
- You can name the league, weather and time of day from a race picture with the text hidden.
- Milestone 1's speed targets still pass.

**Result, 28 December 2026.** Built as **The Long Day**, the one you picked from the [three concepts](./design/richer-world-concepts/README.md). The odds, prices and rewards are unchanged.

- **Light and weather.** A season is one day: misty dawn on days 1 and 2, noon, gold, dusk on day 7 and lamplight on Fair night. The sun drops, shadows stretch, water takes the color of the sky and windows light up. It rains on Mud days, with puddles that mirror the barn, and birds shake off the wet.
- **Your farm shows your story.** Up to four retired birds stand in copper on the barn, windmill and silo. Cups stand by the barn door, and every upgrade is lit by the hour like the rest of the farm.
- **Each league looks grander.** Backyard races past a neighbour's fence and washing lines, Market along a street of shops, County beside the long barn with two galleries, and the Crown in a full stadium that is floodlit from dusk. The Big Shadows fall on all four.
- **Life up close.** Yesterday's winner is cheered. The loser mopes until a friend comes over. Birds greet, bicker and nap.
- **One look everywhere.** Races and all five minigames share the farm's hour, sky and light. Flight School now looks out over farmland.

You can name the league and the weather from a race picture. An AI reader that hadn't seen the game got both right in all nine pictures, and the time of day in every dry race. In the rain, dawn and dusk look alike. No people have tried it yet.

**The frame target passes, and a typical pause is now under 100 ms.** By the browser's own frame clock, the yard, map and race hold 60 frames per second. On a busy PC, changing location and opening the lineup still go over now and then.

The pauses were shortened after the milestone. Both older versions were measured again that day, each in turn with the new one. Other programs kept the PC's processor 52 to 94% busy. The longest pauses for changing location (117 ms) and the lineup (167 ms) came in the busiest spell, at about 90%. Each start had an empty effect cache, as on a player's first visit.

What caused the pauses, and what changed:
- **Drawing effects** were made by the graphics driver on first use. The game now prepares them while it loads, so opening the map, the lineup or a race makes none.
- **The map** was painted twice per frame while it moved, and its sea and outer islands were built the moment it opened. It now paints once, builds them ahead of time, and rests while the lineup covers it.
- **Music** for a new place was decoded while its screen was being drawn. The screen now comes first, then one piece at a time. The old tune plays on until then.
- **Race scenery** was copied to the graphics card in one go as the lineup opened. It is now sent ahead while you're on the farm.

| At 1920 × 1080 | Before this milestone | Milestone finished | Pauses shortened | Target |
|---|---|---|---|---|
| Yard, 95% of frames | under 17 ms, none skipped | under 17 ms, none skipped | under 17 ms, none skipped | 20 ms |
| Map, 95% of frames | under 17 ms, none skipped | under 17 ms, 2 of 600 skipped | under 17 ms, 2 of 300 skipped | 20 ms |
| Race, 95% of frames | under 17 ms, none skipped | under 17 ms, none skipped | under 17 ms, none skipped | 20 ms |
| Longest pause opening the map, middle run (range) | 83 ms (67–133) | 75 ms (67–100) | 33 ms (17–50) | 100 ms |
| Longest pause changing location | 67 ms (67–100) | 100 ms (83–100) | 67 ms (50–117) | 100 ms |
| Longest pause opening the lineup | 83 ms (67–117) | 84 ms (67–117) | 83 ms (67–167), with the new On the Line screen | 100 ms |
| Longest pause in the first 5 seconds of a race | 267 ms (200–333) | 117 ms (83–133) | 67 ms (50–100) | 100 ms |
| Work per picture without a graphics card, yard and map | 37 and 44 ms | 22 and 23 ms | not measured again | |
| Runs measured for the pauses | 3 | 4 | 7 | |

**Different from the concept**
- The Crown races in daylight on days 1 to 6. Its floodlights come on at dusk, at night and in rain.
- Days 1 and 2 share the dawn, 3 and 4 noon, and 5 and 6 the gold light, so there are six kinds of light, not eight.
- The hours are pictures drawn ahead, which makes the packaged game larger: 21.1 MB instead of 14.0 MB. The first start still loads about 2 MB. Offline, an hour you haven't seen yet shows the noon farm, unless you press **Save the farm for offline play**.

![Before and after comparison of the farm at dawn and on fair night](./design/richer-world-before-after.png)

![Before and after comparison of a Backyard race at dawn and a Crown race at dusk](./design/richer-world-races-before-after.png)

### 6 · Steam-ready

- **Desktop version** for Windows that opens straight into the game, fullscreen, and works offline.
- **Controller everywhere:** every action reachable, clear focus, and button pictures that match the controller in use (Valve's rule). Naming a farm or bird must work with a controller.
- **Steam features:** achievements from the existing 12 badges, cloud saves, and a way to bring over browser saves.
- **Store page:** at least five gameplay screenshots at 1920 × 1080 or larger, a trailer that opens on gameplay, and a logo that's readable at 120 × 45.
- **AI disclosure:** Steam asks how AI was used to make the art, sound and writing players see. Describe it accurately.

**Done when**
- One person plays from the title to the end of season 1 using only a controller, and another using only a keyboard.
- The game passes our own run through Valve's Steam Deck checklist on a real Deck.
- Ten people who have never seen the game each play for 45 minutes. At least 8 finish season 1, at least 7 say they'd keep playing, and nobody hits a crash or loses a save.
- The store page has been public as "coming soon" for at least two weeks, and Valve has approved the page and the build (Valve's rules).

**Result, 28 December 2026.** Everything that can be built and checked on this PC is done. The "Done when" list is still open: it needs players, a Steam Deck and Valve.

| Done when | Now |
|---|---|
| A controller-only and a keyboard-only season | Automatic tests play the whole first season both ways, from the title to the end. No person has tried it. |
| Valve's Steam Deck checklist on a real Deck | Not done. The parts that can be measured here pass: 60 frames per second at 1280 × 800 on this PC's graphics card, and capitals at least 11 px tall, where Valve asks for 9. |
| Ten new players | Not started. |
| Store page public, page and build approved | Not started. The text, pictures and trailer are ready to upload. |

- **Windows version.** It opens full screen at the title, blocks every internet connection and has **Quit game** in its menus. Farms are files on the computer, each with two backups. [How to build it](./desktop/README.md)
- **Controller.** The D-pad or left stick moves a gold frame to any button on screen. The pictures on the buttons match Xbox, PlayStation, Nintendo or Steam Deck, and names are typed on the game's own keyboard. A test opens 103 screens and reaches every button on each one.
- **Achievements and cloud saves.** The 12 badges are ready as Steam achievements, with pictures for won and locked. Steam Cloud only has to copy the save folder. This has run against a stand-in for Steam, not the real thing.
- **Browser farms.** **Import a career** lists the farms you exported from the browser, so nobody has to work a file window with a controller.
- **Store page.** Nine screenshots of the game at 1920 × 1080, a 37-second trailer that opens on a race, a logo you can read at 120 × 45, and every picture size Steam asks for. [Everything for the page](./design/store/STEAM.md)
- **AI disclosure.** Written from the project's own records. Only you can confirm it, above all the line about the music.

**What needs you**
- A Steamworks account, with its fee and agreements. It gives you the app number that achievements need.
- Adding the Steam library, a download the build doesn't include yet.
- A real controller, a Steam Deck and ten new players.
- The price, the release date and the demo.

![Four screenshots from the store page: a race, the auction, the farm and Flight School](./design/store/preview.png)

## Rules for the work

- Offer new ideas, not a rearranged version of what's there. No mountains, and nothing that looks tacky or cheap.
- Take something away whenever you add something to a screen.
- Existing saves must load after every milestone.
- After a change, run the light tests and the ones for what you changed (`node tests/run.cjs light <name>`). Run the full version (`node tests/run.cjs full`) once, before calling a milestone finished. It includes the save, offline and reduced-motion checks.
- Several sessions share this folder. Check who is working before you edit, and change only the files you need.
- Commit, publish or spend money only when asked.

## Not part of this goal

Online multiplayer, new minigames, new currencies, in-app purchases, phone app stores, and translation. Translation is worth deciding once the word count is down.

## Your decisions

1. ~~Which look to build in milestone 5.~~ Decided: The Long Day. Milestones 2 and 3 are decided too.
2. ~~Whether to change the odds in milestone 4.~~ Decided: the full package.
3. **Price, release date and demo.** I recommend a free demo of season 1.
4. **Who tests it.** Milestones 2, 3, 4 and 6 need real people, a Steam Deck and a controller.

## How this was checked

I captured about 90 pictures in Chromium at 1440 × 900 and 1280 × 800, from a frozen copy of the current game. I timed three days of play, measured frame rates second by second, and reran the 200-farm opening simulation. The 2,100-season results come from [tests/counter-results.json](./tests/counter-results.json), and the rival calls from [tests/RESULTS.md](./tests/RESULTS.md).

I didn't test with real players, a controller or a Steam Deck, and I haven't judged the sound by ear. Frame rates should be measured again on a quiet PC before milestone 1 starts.

Valve's rules: [Steam Deck](https://partner.steamgames.com/doc/steamdeck/compat) · [store pictures](https://partner.steamgames.com/doc/store/assets/standard) · [trailers](https://partner.steamgames.com/doc/store/trailer) · [release steps](https://partner.steamgames.com/doc/store/releasing) · [AI disclosure](https://partner.steamgames.com/doc/gettingstarted/contentsurvey)
