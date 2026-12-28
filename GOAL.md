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

## Rules for the work

- Offer new ideas, not a rearranged version of what's there. No mountains, and nothing that looks tacky or cheap.
- Take something away whenever you add something to a screen.
- Existing saves must load after every milestone.
- Run the existing test suites and the save, offline and reduced-motion checks before calling a milestone finished.
- Several sessions share this folder. Check who is working before you edit, and change only the files you need.
- Commit, publish or spend money only when asked.

## Not part of this goal

Online multiplayer, new minigames, new currencies, in-app purchases, phone app stores, and translation. Translation is worth deciding once the word count is down.

## Your decisions

1. **Which look** to build in milestones 2, 3 and 5, from the concepts.
2. **Whether to change the odds** in milestone 4. I recommend it, because losing most early races will cost you players.
3. **Price, release date and demo.** I recommend a free demo of season 1.
4. **Who tests it.** Milestones 2, 3, 4 and 6 need real people, a Steam Deck and a controller.

## How this was checked

I captured about 90 pictures in Chromium at 1440 × 900 and 1280 × 800, from a frozen copy of the current game. I timed three days of play, measured frame rates second by second, and reran the 200-farm opening simulation. The 2,100-season results come from [tests/counter-results.json](./tests/counter-results.json), and the rival calls from [tests/RESULTS.md](./tests/RESULTS.md).

I didn't test with real players, a controller or a Steam Deck, and I haven't judged the sound by ear. Frame rates should be measured again on a quiet PC before milestone 1 starts.

Valve's rules: [Steam Deck](https://partner.steamgames.com/doc/steamdeck/compat) · [store pictures](https://partner.steamgames.com/doc/store/assets/standard) · [trailers](https://partner.steamgames.com/doc/store/trailer) · [release steps](https://partner.steamgames.com/doc/store/releasing) · [AI disclosure](https://partner.steamgames.com/doc/gettingstarted/contentsurvey)
