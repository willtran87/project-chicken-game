# Release checks

## Steam-ready

[What was built and what is still open](../GOAL.md#6--steam-ready)

Build `1dd62435a65e` contains 130 files, 23,262,098 bytes unpacked and 21,119,388 bytes in the ZIP. It holds the controller support, the Mown Field events, Egg Rise and the shorter pauses. The Windows version is made from the same build. On this build, three cold starts took a middle time of 2,480 ms and up to 2,055,035 bytes, and the offline, controller, Egg Rise and Windows tests pass.

- The full version of the tests passed 102 of 103 in Chromium on build `c880e542899a`, the one before Egg Rise. The light version passed with Egg Rise in. [turn-performance.cjs](./turn-performance.cjs) missed its limit: saving took up to 294 ms in 95% of tries, where 250 is allowed. It needs a quiet PC, and it also missed before this work, at 333–627 ms. Three tests passed only on their second try, by themselves: [browser.cjs](./browser.cjs), [carnival-browser.cjs](./carnival-browser.cjs) and [grounds-sound.cjs](./grounds-sound.cjs). Each depended on lucky timing or a lucky season, and has since been fixed.
- [desktop.cjs](./desktop.cjs) starts the built Windows version. All eight checks pass: files replaced whole, the title offline, a farm played by controller and continued after a restart, a farm copied from another computer, a browser farm brought over, a damaged file noticed, badges sent once, and Quit. Steam itself was a stand-in.
- [controller-tour.cjs](./controller-tour.cjs) opens 103 screens and reaches every button on each, at 1280 × 800 in Chromium, Firefox and WebKit and at 1920 × 1080 in Chromium. Two of its four passes use a farm in its third season, so charts and records have something in them. It also measures the text: capitals are at least 11 px tall at 1280 × 800, where Valve asks for 9.
- [controller.cjs](./controller.cjs) plays the whole first season with a pretend controller, and again with only the keyboard, in Chromium, Firefox and WebKit. It also names a farm, plays an event, holds the egg to the light and checks the button pictures for all four kinds of controller.
- The Windows version at 1280 × 800 ran at 60 frames per second on the title, the farm, the lineup and in a race, with an RTX 3090. The slowest 1% of pictures took up to 67 ms with the PC 46 to 86% busy. It used about 1 GB of memory. None of this says how a Steam Deck will do.
- [persistence.cjs](./persistence.cjs) gave a page 5 seconds to open, and failed on a busy PC. It now waits up to 20, like the other tests. [startup.cjs](./startup.cjs) is the one that measures speed.
- Not tested: a physical controller, a Steam Deck, Steam itself, or a person playing with either controls.

### Light and full test runs

[run.cjs](./run.cjs) replaces the long list of commands. Light runs 36 tests. It took 60–75 seconds in three runs in a row, and 121 seconds while other programs were busy. Full runs 103 tests in 23 minutes. Before, the same tests took about 10 minutes and as much of the PC as they could get. The PC has 80 processors. Light stays within about 8 of them and full within about 16, measured with every program they start.

- Browsers now draw on the graphics card, which halved the light browser tests. Sixteen tests compare pixels and still draw on the processor. [olympic-playback.cjs](./olympic-playback.cjs) showed why: on the card it failed two times in three, because the browser moves a picture from the card to the processor after a few readings and the two round colors differently.
- Every wait in a browser test gets three times as long, because a busy PC can stall a page for seconds. The speed tests get no such help.

## First lessons

[Four of the lessons](../design/first-lessons.png)

A new farm now starts with a white rooster who teaches the first season, one new thing a day. Odds, prices and rewards are unchanged, and nothing is added to a career's save.

- [lessons.cjs](./lessons.cjs) is new. It plays 20 first seasons and 6 later starts by the rules alone. It acts on what the rooster says and checks the outcome: the job pays what he said and the worker still rests, the event costs 1 Pep, the skill he names is the bird's best, the training price and the egg it leads to are right, and so are the league place, who moves up, and what stands in the way of an egg. Every lesson comes up, and only the player's own moves change the career.
- [lessons-browser.cjs](./lessons-browser.cjs) is new. It plays the season at 1280 × 800 and 375 × 812, mostly by pressing whatever the light falls on, in pop-ups as well as on the page. It checks that he never stands on that button. It also skips him on the page and inside a pop-up, starts him again, and checks that a returning player is left alone. It passes in Chromium, Firefox and WebKit. WebKit is slow on this PC and timed out once while Firefox ran beside it.
- Whole seasons were also played and looked at in pictures at 1920 × 1080 and 844 × 390, and the lessons only some farms get at the first two sizes.
- Light passed: 39 of 39. [review-regressions.cjs](./review-regressions.cjs) counts the stylesheets, and now expects one more. [startup.cjs](./startup.cjs) passed, and so did 13 tests of the screens he visits. Those 13 and the Firefox run came just before the wording of his league line was corrected. Light, [startup.cjs](./startup.cjs) and the lesson tests in Chromium and WebKit ran after it.
- With a lesson showing, the farm and a pop-up kept 60 frames per second at 1920 × 1080 on a graphics card. Stepping into a pop-up takes about 20 ms.
- A pretend controller reaches both the lit button and **Skip lessons** in a pop-up.
- [turn-performance.cjs](./turn-performance.cjs) missed its 250 ms limit for saving when the lessons covered three days, and was not run again. Taking turns on a busy PC, the last commit took 444 to 596 ms in 95% of tries and this version 489 to 763 ms, three runs each.
- Not tested: a full run, a physical controller, or a new player learning from it.

## Mini games that start, build, end and are won

[Before and after](../design/mini-weight-before-after.png)

A mini game used to open on a small number, play under the map's music in the same light throughout, and cut to the result. Now it has an opening, a falling light, a finish that carries into the win, and 12 pieces of music that follow it. Rules, scores, odds and rewards are the same. Old saves open as before.

- [mini-weight.cjs](./mini-weight.cjs) is new. It plays in real time with the sound on. Each part has its own piece, in order, and the music is never out of step with the game for more than 1.5 seconds, even when a busy computer stalls the page. Pausing silences it, it carries on from the same place, and leaving gives the location its music back. Any key skips the name, and later the finish. Reduced motion and instant results see neither the opening nor the finish. Birds that are level show the same number, and none counts past the winner.
- The fields for the opening were painted in advance and then lost, because the queue for pictures forgets the oldest past 64 and the birds' poses pushed them out. The game then waited a second on an empty field. Fields now stay in the queue and go first. The wheat moves 0.15 to 0.25 seconds after **Start** at three window sizes, on a PC with a graphics card.
- In the final scores, two birds side by side first showed different numbers, because close scores are drawn further apart than they are. The number now belongs to the place in the field.
- The falling light and the red edge of the last three seconds were first blended afresh on every frame. Drawn without a graphics card, in Firefox, the end of a game fell to 10 frames per second. The light is now painted once per step of the sun, and the end runs at 20 to 31. The old version ran at 24 to 52 there. With a graphics card, Chromium stays at 56 to 60.
- [mini-endings.cjs](./mini-endings.cjs) expected a chime for every win. A win now has its own tune, and the chime is for playing without music.
- The 12 pieces take 3.0 MB. They load when a game is near, never at the start.

## Lamplit rooms, a clear map and presses that mean one thing

[Rooms before and after](../design/lamplit-rooms-before-after.png) · [Map before and after](../design/map-paths-before-after.png)

Training is a doorpost with a notch for every point, today's race is seen from the starters' tent, and the Harvest Cup shows its draw beside the choices, or behind **View draw** on a phone. Bushes and trees no longer stand on the map's paths. Three reviews reported 32 faults in the season, the mini games and the screens. They are fixed, apart from two small parts: reloading the page still forgets the plan for the day, and the trophy cabinet still has places that only say when they open. Odds, prices, rewards and who wins are unchanged.

- [lamplit.cjs](./lamplit.cjs) is new. It checks that each post has as many notches as the bird has points, that a post says why it can't be used, that the tent names no racer before lineups lock, and that nothing spills over at six sizes of screen, down to 320 × 568.
- [presses.cjs](./presses.cjs) is new. Every part of it fails on the game as it was. The key that skipped an event's name also made its first call, and saved it. A tap did too. After taking your bird back from Watch, the next Space gave it away again. With reduced motion, whoever was still tapping when time ran out never saw the result. **Escape** on the farm wiped the day's plan.
- A medal match in Rope Riot that ended level showed two winners, then a loss. The rule was always that more grip left wins. Now the finish says so. A free match was always "Shared win", whoever won.
- [controller-tour.cjs](./controller-tour.cjs) now fails when text has the colour of what is behind it. The wins in a scouting report were green on green, twice.
- [map-roads.cjs](./map-roads.cjs) now fails if a bush or tree grows on a path or hides the middle of one. Plants hid about 6,900 map pixels of path before, and hide about 500 now.
- [journey.cjs](./journey.cjs), [modes-guide.cjs](./modes-guide.cjs) and [commentary-chronicle.cjs](./commentary-chronicle.cjs) check ten sentences that told the player something untrue, such as an Olympic event being open after it had closed.
- The full run passed 112 of 121 in Chromium. Eight of the others failed because of this work: six pressed a button before the new pause was over, the Harvest Cup no longer fitted a phone, and a longer button pushed a notice under the top bar. All eight are fixed and pass. Every other test near the last changes was run again: 26 passed, one of them on its second try.
- [turn-performance.cjs](./turn-performance.cjs) missed its limit of 250 ms for saving, on a PC that was half busy. Run in turns there, 95% of saves took up to 306–320 ms on this version and 322–390 ms on the one before. How a farm is saved has not changed.
- [startup.cjs](./startup.cjs) passed: 2.4 seconds and 2,037,931 bytes, of the 3 seconds and 2,097,152 bytes allowed.
- The new rooms, the family tree and the presses also pass in Firefox and WebKit.
- Not tested: a physical controller or a real phone.

## A family at roost, nesting boxes, a winning photograph and phones put right

[Family tree before and after](../design/family-tree-before-after.png) · [Nest boxes before and after](../design/nest-boxes-before-after.png) · [Winning photograph before and after](../design/winning-photograph-before-after.png) · [Phones before and after](../design/phone-buttons-before-after.png)

The three plainest screens left were redrawn. Five reviews, of the events, the league, every screen, the other modes and careers of up to 18 seasons, turned up the faults below. Odds, prices, rewards and rules are the same. Old saves open as before.

**The new screens**

- [roost.cjs](./roost.cjs) is new. The family tree is now The Roost, the coop at night. Every bird sits above its own name, one grandmother can sit on both sides, a lost page and a loop are told apart, and 18 chicks fit. Names stay whole on seven window sizes, with normal and larger text. It passes in Chromium, Firefox and WebKit.
- [nest-boxes.cjs](./nest-boxes.cjs) is new. The wall shows which types you have hatched and who hatched first, every box opens its type, each egg looks like no other and looking changes nothing. No name spills on eight window sizes, with normal and larger text. It passes in Chromium, Firefox and WebKit.
- [family-photo.cjs](./family-photo.cjs) is new. The photograph shows the champion that won the Golden Egg with its own parents and grandparents, says the year it was taken, and leads back to where you came from. It passes in all three browsers.

**Phones**

- On the map, the zoom keys were stretched across the whole width and lay over the main button. Pressing **Pick your entrant** zoomed in instead.
- On the smallest phones, notes in the yard slid under the top bar, and with larger text one note put each word on its own line.
- In the coached Olympic events, what a call says ran past the ground mown for it, rivals' names were cut, and on windows up to 1180 pixels wide the words along the bottom ran under the buttons beside them.
- On the start line a name could lose its last letters to a fraction of a pixel, with room to spare.
- The info button on a bird's card was 28 pixels wide, inside a card that does something else. It and the other small buttons now take a press from further out.
- [small-screens.cjs](./small-screens.cjs) is new and checks all of these, the coached events at nine window sizes with both text sizes. It fails on the old code and passes in Chromium, Firefox and WebKit.

**Records and wording**

- When a season opened, a loan bird that had won for you was forgotten, and its wins, rosettes and longest run went with it. It now stays on record.
- A chick could get the name of a bird you keep in the pasture.
- The pennant for a sweep, the biggest upset, the rosettes in the Dynasty Book and the money spent on feed were each counted one way on one screen and another way elsewhere. A pinned type followed you to your other farms.
- A Daily Cup opened from a friend's code showed today's date, theme and best score. Its tips could suggest a type or build the cup never gives you.
- In the bronze match of a pair event, all four birds carried the winner. Now the beaten pair does.
- Between seasons, two screens still asked for work on a Fair night that was over. A bird in the auction was described with the word the code uses for it.
- [record-keeping.cjs](./record-keeping.cjs) is new. It plays whole careers and compares the books with the matches. It fails on the old code.

**Later seasons**

- A second Crown title was announced as winning the Golden Egg again, with the bird that won it years before.
- A farm that was going down was told to stay in Crown.
- "You are 2 coins short of an egg" came without a button, although resting one bird would have paid for it.
- A founding bird let go for free lost its record two seasons later. A co-op sale was not counted as your first sale.
- The menu pointed to contracts that could no longer be finished, the breeding page drilled retired birds, and a type hatched years ago was announced as new.
- [later-seasons.cjs](./later-seasons.cjs) is new. It plays the seasons and fails on the old code.

**Around the career**

- A challenge link did nothing in a game that was already open. With three farms it could only replace the first. Now it asks which one.
- A switch in Settings pressed with the keyboard moved the focus to Close, so a second press shut the page.
- A finished Daily Cup was lost if the page was reloaded on its last result.
- A Champion Code left out a bird's natural gift and its Olympic points. Codes now carry both, and older codes still work. A replay code names the call that was made. An older copy of the game cannot read a new code that has these extras.
- Notes and news you had read on one farm were hidden on the others. The coach, once hidden, can come back in Settings.
- Quick play offered two modes before they open, Breeder's Ironman sent you to a closed Hatchery, and some Daily Cup tips were not true of the day.
- [side-modes.cjs](./side-modes.cjs) is new and checks all of these. It fails on the old code and passes in all three browsers.
- [grounds.cjs](./grounds.cjs) and [postcards-browser.cjs](./postcards-browser.cjs) had not learned about the winners' ride home and pressed buttons underneath it. They now move on from it first.

**Runs**

- All 118 tests that run without the Windows version were run on this change, and every one passes except the speed test below. Six of them first caught a new switch in Settings that had taken the name of a button on race day. It has its own name now, and [review-regressions.cjs](./review-regressions.cjs) fails if two buttons ever share one. The light version passed again at the end, with the new tests, 44 of 44.
- [turn-performance.cjs](./turn-performance.cjs) missed its limit: 95% of saves must take less than 250 ms. The PC was 88% busy with other programs. Run in turns on the same busy PC, that figure was 234–508 ms for the code from before this change and 304–580 ms for this one, depending more on the processor than on the code. How a farm is saved has not changed. It needs a quiet PC to settle.
- First load to a playable yard on a limited connection: a middle time of 2,346 ms and up to 2,036,842 bytes over three cold starts. The limits are 3 seconds and 2,097,152 bytes.
- Not tested: a real phone. The ZIP and Windows version in the project were built before this change.

## A fair first day for every start

A new farm is promised a first race on a course that suits one of its two starters. Struggling and Crown starts broke that in about a third of careers, because they move the farm to another division after the first day is arranged. That division now trades its first day for its first later one that suits a starter. All eight farms still race the same seven courses, in another order.

- [modes-guide.cjs](./modes-guide.cjs) now checks 90 careers in all four starts: the course suits a starter, the paper names the right course, and no other division changes. It fails on the old code.
- The same 600 careers for each start, always racing the better suited bird:

| Start | Suits neither, before | After | First race won, before | After | Wins in the season, before | After |
| --- | --- | --- | --- | --- | --- | --- |
| Struggling | 37.0% | 0% | 39.8% | 39.5% | 2.86 | 2.86 |
| Crown | 32.5% | 0% | 46.0% | 49.2% | 3.22 | 3.21 |

- The usual start and Ironman are the same as before, to the byte. Careers already begun keep their courses.
- The light suite passes, 37 of 37. First load to a playable yard on a limited connection: 2,760 ms and 2,091,551 bytes, inside the limits of 3 seconds and 2,097,152 bytes.
- The full suite was not run. The ZIP and Windows version in the project were built before this change.

## A lamplit trophy cabinet, a printed Daily Cluck and a round of fixes

[Cabinet before and after](../design/trophy-cabinet-before-after.png) · [Daily Cluck before and after](../design/front-page-before-after.png)

Two screens were redrawn, and three reviews of the rules, the screens and the latest merge turned up the faults below. Odds, prices, rewards and rules are the same. Old saves open as before.

**The new screens**

- [trophy-cabinet.cjs](./trophy-cabinet.cjs) is new. The cabinet shows what the career has won and nothing else, every place leads somewhere, looking changes nothing, and it holds still in reduced motion. On eight window sizes from 320 × 568 to 1920 × 1080, with normal and larger text, no plate spills, overlaps or can't be pressed. It caught two plates too narrow for their words.
- [front-page.cjs](./front-page.cjs) is new. The results and the next race match the career's own records on five days of a season, a race in the results plays, and nothing leaves the page or breaks a score over two lines on six window sizes. It caught the close button sitting on the paper's name at 320 pixels.

**Faults that were fixed**

- A coached event ended without its win scene or chime when Instant results or reduced motion was on, and so did Pass & Play and Mabel's Return started from the title screen. [mini-endings.cjs](./mini-endings.cjs) is new, plays all five events three ways and both title screen games, and fails on the old code.
- On a tie, the win scene named only one of the farms that shared the place. In a pair event, only one of your two birds got the silver or bronze medal. In the Circuit, the winner could also be one of the birds carrying its own bale.
- On Fair night, the button beside the egg warning could move a bird and still leave no egg. Over 640 scripted fair nights, 99 of the 317 buttons offered did that. Now it is offered 227 times and works every time. The warning also counts the feed for the chick.
- Buying a bird that had won five in a row for its old farm earned you the Five in a Row badge, and its run and upset went into your records. Both now count only what a bird did for you.
- The highest auction sale could go down, because only the last 50 sales were kept. In scripted careers it read too low on 1,940 of 5,120 days. The dearest sale now stays.
- Wealth Leader was earned on the first day, when every farm is worth the same.
- Pass & Play's rules gave the wrong numbers for Whistle, Sprint and Focus. They now come from the rules themselves.
- How to play, the coach, the README and the Road to the Golden Egg pointed at buttons that had moved, at races already run, and at places a new farm had not opened yet. Closed places now say which day they open.
- A Hatchery bird's story read "Bought from  for 115 coins", the ledger said every farm started with 320 coins, and counts read "1 wins".

**Runs**

- The light suite passes, 37 of 37, on the finished code, and so do 39 more tests in Chromium, including all five events, the Circuit, the title screen games, the county places, the desks and playing offline.
- The three new tests also pass in Firefox and WebKit.
- Four older tests were changed with the game: `phone-sites` and `locations` allow the cabinet to fill the window, as the league table does, `modes-guide` expects "egg mates", and `egg-rise` no longer reaches the last step in a farm's first week, when some places are still shut.
- The same 100 scripted careers were played on the old and new code, 400 seasons and 3,200 days across all four starts. Every save matched, apart from the two records that now keep more and retired birds nobody owns.
- First load to a playable yard on a limited connection: 2,508 ms and 2,091,173 bytes. The limits are 3 seconds and 2,097,152 bytes, so 5,979 bytes are left.
- 26 KB of styles for an older line-up panel were removed. A browser read the stylesheets before and after, and all 5,298 rules that can still apply are the same, in the same order.
- Not changed here, and fixed afterward in the section above: a Struggling or Crown start opens on a course that suits neither starter in about three careers of ten. The usual start always suits one.
- Not tested: a real phone, a physical controller or Safari itself. The ZIP and Windows version in the project were built before this change.

## Mini game wins: Carried Home, and fuller races: The Whole League

[Wins before and after](../design/mini-game-wins-before-after.png) · [Races before and after](../design/fuller-races-before-after.png) · [Concepts](../design/bigger-wins-concepts/README.md)

Every mini game now ends with the winner carried home by the birds they beat, over the results page it had before. League races have all eight farms' birds on the track instead of two. Rules, odds, prizes, replays and saves are the same.

- [carried.cjs](./carried.cjs) is new. It checks who rides, who carries and what the words say for first to fourth place, alone and in pairs. It covers Skip, Esc, a controller, turning a phone, reduced motion and instant races, and that the press that ended the game can't skip its ending. If the pictures never arrive, the result still shows within 4 seconds. On ten window sizes from 320 × 568 to 2560 × 1080, six of them with larger text, nothing spills, overlaps, covers the winners or is too small to read or press. It passes in Chromium, Firefox and WebKit.
- [whole-league.cjs](./whole-league.cjs) is new and needs no browser. Over 224 race days, 28 of them at the fair, the other three races match the league's records heat by heat, never run ahead of yours and change nothing in the save.
- The five coached events and the played or watched ones now check that the scene names the same place as the scorecard. Fourteen older tests see the win through before they press on, using [ride-home.cjs](./lib/ride-home.cjs).
- All 37 light tests pass with these two added. So do the race, start line, coaching, Olympic, Carnival, Circuit, Daily Cup, Pass & Play, Mabel's Return, sound and controller tests in Chromium. The Circuit, quick play and career minigame tests also pass in Firefox and WebKit. The full set of tests was not run. [olympic-audio.cjs](./olympic-audio.cjs) failed once on a busy PC, at a check that allows about 6 ms, then passed five times out of five.
- The farm behind the win scene used to keep moving, unseen, and it held up the drawing. It now rests. With the processor slowed four times, the scene is ready in 465 ms instead of 2,316, and runs at 74 frames a second instead of 20. On this PC at full speed it is ready in about 200 ms.
- Racing eight birds instead of two didn't slow the race on a processor slowed four times: 9 frames a second before and after, with a middle paint time of 36 ms both times and a slow one of 55 ms against 50.
- Three cold starts from a package built on a private copy took a middle time of 2,429 ms, inside the 3 second budget. The most downloaded was 2,081,635 bytes, 15,517 under the limit.
- Not tested: a real phone, a physical controller or Safari itself. The ZIP and Windows version in the project were built before this change.

## Feeding, roads and the beach

Fixes after a play session. None of them is in the packed build above yet.

- Feeding twice keeps both handfuls. The birds eat a pile a few grains at a time, finish it and walk to the next. [yard.cjs](./yard.cjs) feeds twice and fails if more than six grains go in a tenth of a second, or if food is left while the birds wander off.
- The southern and northern bridges reach both banks and meet their roads. The bridge behind the windmill crossed nothing, so it is gone. The western lane now runs from the Nest road to the Market road.
- Birds on the beach nap, stretch, walk to the water and peck. They were part of the painted map before. With reduced motion they sleep on their towels.
- Trees no longer hide the northern bridge, and one towel moved out of a wheat field onto the sand.
- Travellers no longer walk through the two birds in each square, cut across the grass by the Coop or drive over the barn's roof in the overview.
- [map-roads.cjs](./map-roads.cjs) checks the bridges, all eight routes, the western lane and the beach birds in a second, without a browser. It is part of the light run.
- The light run passed with these changes, along with the farm, map, scenery, places, phone, status bar and standings tests: 44 of 44 in Chromium. The full run has not been repeated.

## League standings: The Long Table

[Before and after](../design/standings-before-after.png) · [Concepts](../design/standings-concepts/README.md)

The standings show the same places, wins, losses, heats and prizes as before, from the same rules. Only how they look and are laid out has changed. "Ranked by" no longer repeats under every farm. A farm level with another on both wins and heats now says what split them. The lists of richest farms and most prestige are as they were.

- [long-table.cjs](./long-table.cjs) is new. It compares every place in all eight leagues, on days 1, 4 and 8, with what the rules say. It checks eight window sizes from 320 × 640 to 1920 × 1080, with both text sizes: words stay in their own place, captions don't overlap, and each farm can be clicked. It also covers ties, the keyboard, resizing and less motion. It passes in Chromium, and in Firefox and WebKit at two window sizes.
- All 43 light tests pass in 141 seconds on the project, among them [league.cjs](./league.cjs), [hud.cjs](./hud.cjs), [locations.cjs](./locations.cjs) and [phone-sites.cjs](./phone-sites.cjs). [controller-tour.cjs](./controller-tour.cjs) reaches every button in all three browsers. The full set of tests was not run.
- The first version redrew the whole window every frame, and a test browser crashed three times under load. Now only what moves is redrawn, and the map underneath rests. After that, the standings opened 120 times in busy test browsers without a crash. The page is also less busy than with the old panel, about 50% against 80% five seconds after opening at 1920 × 1080, drawn without a graphics card.
- Three cold starts from a package built on a private copy took a middle time of 2,847 ms on a busy PC, inside the 3 second budget. The most downloaded was 2,075,166 bytes, 21,986 under the limit. The ZIP and Windows version in the project were built before this change.
- Four older tests changed to match: league.cjs looks for eight places instead of table rows, phone-sites.cjs lets the standings fill the window, hud.cjs also checks that the places fit, and [review-regressions.cjs](./review-regressions.cjs) counts one more stylesheet.
- Not tested: a real phone, a physical controller or Safari itself.

## Road to the Golden Egg: Egg Rise

[Before and after](../design/golden-egg-before-after.png) · [Concepts](../design/golden-egg-concepts/README.md)

The screen shows the same five steps, twelve badges and six extra goals as before, worked out by the same rules. Only how it looks and is laid out has changed. The light tests ran on the project with Egg Rise in it. The other checks ran on a private copy with the same Egg Rise files, and on a package built from that copy. The ZIP and the Windows version were rebuilt afterwards as build `1dd62435a65e`, which includes Egg Rise.

- [egg-rise.cjs](./egg-rise.cjs) is new. In Chromium it checks every stage of the egg in six window sizes from 320 × 568 to 1920 × 1080: captions don't overlap or leave the window, each flower can be clicked, and looking changes nothing in the save. It also covers steps done out of order, being sent down from Crown, the keyboard, resizing and reduced motion. A shorter version passes in Firefox and WebKit.
- All 38 light tests pass in 73 seconds, among them egg-rise.cjs, [circuit-browser.cjs](./circuit-browser.cjs) and [controller-tour.cjs](./controller-tour.cjs) in Chromium. On the private copy, circuit-browser.cjs also passes in Firefox and WebKit. The full set of tests was not run.
- The screen was also looked at with larger text, on a 2560 × 1440 screen, and with a real career that won the Golden Egg in season 5.
- Six cold starts, taking turns between this package and the ZIP in the project, took 2,656–3,093 ms and 2,593–3,059 ms on a busy PC. The most downloaded was 2,055,056 bytes, 9,840 more than before. In a separate run of three, the middle time was 2,973 ms, just inside the 3 second budget.
- [journey.cjs](./journey.cjs) looked for the old drawing and the badge count beside the title. It now looks for the new picture, five steps and the count on the Badges tab.
- Not tested: a real phone, a physical controller or Safari itself.

## Chicken Olympics: The Mown Field

[Before and after](../design/olympic-field-before-after.png) · [Concepts](../design/olympic-concepts/README.md)

These checks ran on the project folder and on a private package built from it. The ZIP in the project was rebuilt afterwards and has the new event screens.

- The five coached events pass in Chromium at 1366 and 390 wide, with full motion, reduced motion and instant results, in Firefox at 1366 and in WebKit at 390. The live minigames and medal rounds pass in all three browsers too. Every event was also looked at in 844 × 390 and 320 × 568, and its first call was played with the keyboard alone.
- Every other test passes in Chromium except [desktop.cjs](./desktop.cjs), which needs the Windows build first. [pwa-offline.cjs](./pwa-offline.cjs) failed on the ZIP of that time, which was older than the folder. It passes on the rebuilt ZIP and on the private package, and so does [offline-browser.cjs](./offline-browser.cjs). [startup.cjs](./startup.cjs) only passes on a package, as before.
- Some tests failed while many ran at once and passed on their own: [art.cjs](./art.cjs), [browser.cjs](./browser.cjs), [persistence.cjs](./persistence.cjs) and [postcards-browser.cjs](./postcards-browser.cjs).
- Three cold starts on the private package took a middle time of 2,603 ms and up to 2,045,216 bytes, inside the 3 second and 2 MiB budget. The ZIP in the project took 2,371–2,660 ms in turn with it.
- All shadows are now drawn in one pass. That cut the drawing time of a tug picture from 62 to 9 ms in Firefox and from 60 to 24 ms in WebKit, without a graphics card.
- The instant-results mode of the five coach tests never reached an event, because it switched off the setting that opens every place. It failed the same way on the last commit. It now runs.
- Several tests looked for the old pictures: the rope's centre, the lane positions, and guards inside each event's own backdrop. They now check the same things on the shared field.
- Not tested: a real phone, a physical controller or Safari itself.

## Shorter pauses

[Causes and measurements](../GOAL.md#5--a-richer-world)

Build `26cf01baa418` contains 130 files, 23,164,922 bytes unpacked and 21,082,013 bytes in the ZIP. It holds On the Line and this work, but not the Olympic field event that was begun in the folder at the same time.

- All 101 tests pass in Chromium on a frozen copy of the project, 98 of them in one run. [grounds-sound.cjs](./grounds-sound.cjs) expected the music and the ambience of a new place to start in the same instant. They now follow each other, so the test waits for both. [startup.cjs](./startup.cjs) and [turn-performance.cjs](./turn-performance.cjs) measure time and were run alone.
- [soundtrack.cjs](./soundtrack.cjs), [grounds-sound.cjs](./grounds-sound.cjs) and [start-line.cjs](./start-line.cjs) also pass in Firefox and WebKit.
- Three cold starts on the package took 2,484–2,672 ms and up to 2,017,088 bytes, inside the 3 second and 2 MiB budget. It opens offline.
- Both older versions were measured in turn with the new one at 1920 × 1080 with a graphics card, each start with an empty effect cache. The middle value of the longest pause is now 33 ms for the map, 67 ms for changing location, 83 ms for the lineup and 67 ms for a race. The PC was 52 to 94% busy. The worst single readings were 117 ms changing location and 167 ms opening the lineup.
- Opening the map, the lineup and a race for the first time used to prepare up to four drawing effects each. It now prepares none.
- The map's land is the same pixel for pixel, and its sea keeps the same colors at every hour. The race sound mix is the same too: a real race came out identical.
- [start-line.cjs](./start-line.cjs) failed once with a picture that had been released before it was drawn. The race borrowed the last window size's track picture without marking it as in use. Filling the picture store on purpose showed the fault in the version before this work, in two of three orders. With the fix, 690 pictures were drawn without it.
- A recording that never finishes decoding, or fails, no longer matters to the ones after it. Both cases were tried, and the lineup's music and ambience still played.
- "Page crashed" and "Target crashed" in these runs were not game faults. A command run under `timeout` ends the browser first, and Playwright then reports a crash. An empty page does the same, and every lost page that could be traced ran under a limit.
- Not tested: a real phone, a Steam Deck, a physical controller, or the pauses in Firefox and Safari.

## Race planning: On the Line

[Before and after](../design/race-start-before-after.png) · [Concepts](../design/race-start-concepts/README.md)

These checks ran on the project folder and on a private package built from it. The ZIP in the project was not rebuilt.

- [start-line.cjs](./start-line.cjs) is new. It checks that the sheets show the plan's own scores and odds, that a whistle changes only its own heat, that the scene never blinks, and that the race starts on the picture planning ended on. It visits seven screen shapes with normal and larger text, and reduced motion. It passes in Chromium, Firefox and WebKit.
- In Firefox it found a real bug: about one whistle in six made the scene disappear for a moment. A long queue for bird pictures could drop a shadow the scene was waiting for. Scenery now keeps its place in the queue, and 32 whistles passed without a blink.
- Planning first opened with a pause of about 300 ms on a graphics card at 1920 × 1080. The hem colours and the dark corners are now made ahead of time, the page is measured before it is changed, and the game prepares its drawing effects while it loads. On a busy PC the pause was 110 ms in the last check (middle of three runs), close to the 100 ms target. The last commit before this work gave 146 ms (middle of five) in an earlier check, so the two are not a direct comparison.
- A dry race also paused for 150–188 ms about 0.7 seconds in, as a shadow landed on the wall. Its soft scaling made the browser prepare a new effect. With only that setting changed, three dry races ran without the pause. The picture was compared at five sizes: no pixel moved by more than 2 of 255 shades. One dry race on the finished game still had a single pause of 106 ms.
- The last picture of planning and the first of the race differ by about 1% of their pixels, from rain and blinking.
- The related tests all passed in Chromium, though not all in one run. Seven stalled or failed when four ran at once on a busy PC, then passed again later. [barn-race.cjs](./barn-race.cjs) also passed in Firefox and WebKit.
- The package starts in 2,476 ms and up to 2,016,607 bytes, inside the 3 second and 2 MiB budget, and it opens offline.
- [long-day.cjs](./long-day.cjs) passes on the project folder but not on a package, where the offline copy supplies the picture the test tries to hide. The last commit's package fails at the same step.
- [browser.cjs](./browser.cjs) passes or fails by luck: some random farms have no hen left to breed at the fair. That is not from this work.
- [turn-performance.cjs](./turn-performance.cjs) missed its save-time limit of 250 ms on the busy PC, at 333–627 ms. It times saving, which this work does not touch. It needs a run on a quiet PC.
- The four leagues were checked by eye on desktop and at 390 × 844. Not tested: a real phone, a physical controller or Safari itself.

## Auction: Last Lantern Lit

[Before and after](../design/auction-before-after.png) · [Concepts](../design/auction-concepts/README.md)

These checks ran on the project folder, on a snapshot of it and on a package identical to the ZIP in the project.

- [sale.cjs](./sale.cjs) is new. It plays eight real auctions through the market in Chromium, Firefox and WebKit: a win, being outbid, your own sale followed by a win, a bird nobody wants, Skip, Escape, reduced motion and instant results. It reads the screen on every frame and fails if any word or sound gives the result away early. It also checks every lantern against that farm's real bid.
- A screenshot from it showed your own flock missing from the reduced-motion picture. That's fixed, and the test now checks for it.
- The old pop-up played its hammer sound the moment you won, before the reveal. The sound now waits for the last lantern.
- Reduced motion used to skip this moment. It now shows the ending as a still picture.
- [ceremony.cjs](./ceremony.cjs) checks the words for every ending, ties included. [juice.cjs](./juice.cjs) covers the two new sounds.
- All 41 rule checks and 55 browser tests passed in Chromium, though not all in one run. [art.cjs](./art.cjs), [obstacle-coach.cjs](./obstacle-coach.cjs) and [olympic-audio.cjs](./olympic-audio.cjs) failed on a busy computer, then passed alone. [long-day.cjs](./long-day.cjs) passed once its rainy first day was fixed. [startup.cjs](./startup.cjs) needs the packaged game and passed there, without its speed and size limits.
- The scene ran at 57 to 60 frames a second at 1920 × 1080 and 2560 × 1440 with a graphics card, and at 56 on a phone profile slowed to a quarter speed. Its pictures take 23 MB, all given back when it closes.
- The tent is dark for one to three seconds while its first pictures are drawn. The bird's name fills the wait.
- The layout was checked by eye from 320 × 568 to 2560 × 1440, upright and on its side.
- Not tested: a real phone, a physical controller or Safari itself.

## A richer world: The Long Day

[Before and after](../design/richer-world-before-after.png) · [Races](../design/richer-world-races-before-after.png) · [Goal and measurements](../GOAL.md#5--a-richer-world)

Build `85cee4c9acd6` contains 130 files, 23,114,379 bytes unpacked and 21,064,991 bytes in the ZIP. It also holds the season finale and the auction scene.

- 97 of 100 tests passed in the last full run in Chromium, on a frozen copy of the project. [repro.cjs](./repro.cjs) looked for a Firefox build that isn't installed here. [long-day.cjs](./long-day.cjs) expected a dry first day, and [yard.cjs](./yard.cjs) expected two birds to greet when they had bickered. Both checks are fixed, and all three passed when run again.
- After that run, the moon was moved clear of the clouds and the barley taken off the street and the stadium track. The 16 tests that cover races and the package passed again on the final build.
- [long-day.cjs](./long-day.cjs) is new. It checks the light of all eight days, that all 18 hour pictures line up with noon, that a lost picture falls back to the noon farm, that the rain stands still with reduced motion, and that ten race views can be told apart. It passes in Chromium, Firefox and WebKit. Firefox crashed once with four other test runs beside it, then passed alone.
- [yard.cjs](./yard.cjs) now accepts birds that cheer, mope, nap and shake off the rain. [pull.cjs](./pull.cjs) checks which retired birds stand in copper. [studio.cjs](./studio.cjs) follows the new waiting screen before a race.
- The first start was too heavy at first, at up to 2.66 MB. Tidier dithering made the hour pictures a third smaller. Three cold starts on the packaged game now take 2,476–2,916 ms and up to 2,000,556 bytes, inside the 3 second and 2 MiB budget.
- Drawing without a graphics card showed that the new light made the yard and map slower. The crowd was tinted again for every picture, and birds on the roads redrew most of the view. With both fixed, the yard and map need about 40% less work per picture than before this milestone. Races need the same as before.
- The audit of 44 screens at 1280 × 800, 1920 × 1080, 2560 × 1440 and 390 × 844 found no text under 16 px on computers or 13 px on phones, and none under 4.5 to 1 contrast. The yard has 35 words, race planning 59 and the win screen 18.
- A career saved by the version before this work loads unchanged, and played on for two more days without an error. The game also runs when opened straight from the folder.
- Not tested: a physical controller, a Steam Deck, Firefox or Safari beyond the tests above, or how people judge the pictures. The pauses have since been shortened: see [Shorter pauses](#shorter-pauses).

## Season finale: Hold It to the Light

[Before and after](../design/season-finale-before-after.png) · [Concepts](../design/season-finale-concepts/README.md)

These checks ran on the project folder, on a snapshot of it and on private packages built from the snapshot.

- All 41 rule checks passed, and 46 of 47 browser tests in Chromium. [county.cjs](./county.cjs) failed because the map's new pictures were half in place. [opening-audio.cjs](./opening-audio.cjs) and [olympic-playback.cjs](./olympic-playback.cjs) ran out of time on a busy computer, then passed alone.
- [season-podium.cjs](./season-podium.cjs) now plays six season endings in Chromium, Firefox and WebKit. It holds the egg with a mouse and with the keyboard, lets go early, skips, presses Escape and starts the next season. It also checks that the chick's name stays hidden until the shell breaks.
- WebKit found a real bug: pressing the egg moved the focus off it, which counted as letting go, so the egg could not be held in Safari. That's fixed.
- [ceremony.cjs](./ceremony.cjs) checks which seasons earn the crown. [hatch-effects.cjs](./hatch-effects.cjs), [dynasty.cjs](./dynasty.cjs), [season-desk.cjs](./season-desk.cjs) and [locations.cjs](./locations.cjs) follow the new ending.
- All 15 special types hatch with their own shadow and effects. The layout was checked by eye from 320 × 568 to 2560 × 1440, upright, on its side and square.
- That check found the ending drawn too large and running off the window at 1920 × 1080 and above. That's fixed, and [season-podium.cjs](./season-podium.cjs) now checks the fit at five sizes.
- If a picture is lost, the hatch waits a few seconds and carries on without it.
- At 1920 × 1080 and 2560 × 1440 the ending ran at 60 frames a second with a graphics card. On a phone profile slowed to a quarter speed, it ran at about 15 while hatching and 20 on the result.
- All drawing stops when the ending closes, and memory stayed level over eight hatches in a row.
- In WebKit, [hatch-effects.cjs](./hatch-effects.cjs) stops at the race footprints ("Replay retained stale steps") before it reaches Fair Night. The last commit does the same.
- Not tested: a real phone, a physical controller or Safari itself.

## The pull: first season, calls and birds

[Before and after](../design/the-pull-before-after.png) · [Goal and measurements](../GOAL.md#4--the-pull)

Build `e64a77aa4a1e` contains 115 files, 15,980,671 bytes unpacked and 14,013,145 bytes in the ZIP.

- 95 of 98 tests passed in the last full run in Chromium, and the other three passed when run again. [carnival-browser.cjs](./carnival-browser.cjs) and [dynasty.cjs](./dynasty.cjs) still expected the old skills and coins. [grounds-sound.cjs](./grounds-sound.cjs) looked at the music just before the trip began. It now waits for the change.
- [pull.cjs](./pull.cjs) is new. It plays 36 seasons with rematches, cups and overfilled coops, and reloads the save every day. It checks that no blocked egg goes unwarned, that old replay and Daily Cup codes keep their old odds, and that first seasons stay winnable.
- [pull-browser.cjs](./pull-browser.cjs) is new. It plays the first five days with a keyboard, fixes a full coop in one press, meets the rival and closes a season without an egg. It found that typing a place's address opened it before its day. That's fixed.
- Two save checks still held races to the old 15–85% limits, for the Harvest Cup and for rematches. A race at 90% would have made the save refuse to load. Both are fixed and now tested.
- A career saved by the version before this work loads unchanged, and played on for two more days without an error.
- The audit of 44 screens at 1280 × 800 found no text under 16 px and none under 4.5 to 1 contrast. The yard has 34 words, race planning 59 and the win screen 17.
- In a [late-game run](./balance-crown.cjs) of 20 leagues over 20 seasons, rivals chose Pace 8,799 times and 85% of farm lots sold.
- [all-open.cjs](./lib/all-open.cjs) is new. Tests of the market, Desk, Olympics and Nest use it to start with every place open. Tests built on one exact race now use a farm that tells the same story under the new odds.
- Not tested: a physical controller, a Steam Deck, Firefox or Safari, or whether 7 of 10 new players start season 2 unprompted.

## Readable screens: Fairground Pennants

[Before and after](../design/readable-screens-before-after.png) · [Goal and measurements](../GOAL.md#3--readable-screens)

Build `0271bcd6b6e5` contains 115 files, 15,955,044 bytes unpacked and 14,003,521 bytes in the ZIP.

- 95 of 96 tests passed in the last full run in Chromium. [front-door.cjs](./front-door.cjs) missed: it measures drifting dust on the title screen, and got 39 where it needs more than 40, with other tests running beside it. It then passed five times out of five by itself on the same build.
- A career saved by the version before this work loads unchanged at the same address, and played on for two more days without an error.
- [startup.cjs](./startup.cjs) used to fail because one sound file loaded before the first press. The game was right: a player who touches nothing downloads no sound. The test's own questions to the page counted as a press. It now waits for the page to report back. Three cold starts on the packaged game took 2,045–2,123 ms and 2,093,796 bytes, inside the 3 second and 2 MiB budget.
- [hud.cjs](./hud.cjs) is rewritten for the new screens. At 11 window sizes it checks that the top bar never overlaps, that no text is under 16 px on a computer or 13 px on a phone, and that the race button and the chosen bird are always in view.
- [open-menu.cjs](./lib/open-menu.cjs) is new. Tests use it to open the Menu, the calendar, the map or a Desk tab first, as a player would, when a button has moved there.
- Tests that read old labels such as `SIM`, `B999999` and `S2 D4` now look for the plain words that replaced them.
- The new checks found a button that shook under the mouse pointer. Buttons now light up instead of lifting.
- Not tested: a physical controller, a Steam Deck, Firefox or Safari, or whether 8 of 10 new players can say what each screen asks.

## Race day: Big Shadows

[Before and after](../design/race-day-before-after.png) · [Film](../design/race-day.mp4) · [Player guide](../README.md#watching-a-league-race)

Build `7592237cb779` contains 115 files, 15,975,429 bytes unpacked and 14,018,729 bytes in the ZIP.

- 95 of 96 tests passed in Chromium. [startup.cjs](./startup.cjs) failed because of the test itself, fixed above.
- [barn-race.cjs](./barn-race.cjs) is new. It plays from **Whistle** to the scorecard with only a keyboard at three sizes, holds the first results view to 40 words, checks that the runners never share a scarf color, reloads on the win, and checks the still pictures shown with reduced motion.
- [track.cjs](./track.cjs) now checks that the recorded winner is ahead at the line on all seven courses, that runners are at least 120 px tall, and that nothing covers them at eight window sizes.
- [league-motion.cjs](./league-motion.cjs) checks that the sound follows the race when it slows for a call or a close finish.
- Tests that read the scorecard now press **How it happened** first, because the win comes before the numbers.
- Not tested: a physical controller, a Steam Deck, or whether real viewers can follow a silent race.

## Comprehensive code review and remediation

Build `bdee331dadac` contains **115 files**, **15,924,873 bytes** unpacked and **13,998,074 bytes** in [Chicken-League-Pages.zip](../Chicken-League-Pages.zip) (SHA-256 `18FC508603034ED21E4F767CA018A136EB08AC062D2E4B8EAB9E161144F54303`). Disk `index.html` remained untouched (104 scripts, 38 stylesheets, zero `serviceWorker`/`manifest` injections), `game/storage.js` persistence keys remained unchanged, and `C.create()` RNG remained deterministic byte-for-byte.

- **Syntax & regression guard**: `node --check` passed **104/104** `game/*.js` modules plus the new [review-regressions.cjs](./review-regressions.cjs) (**21/21** assertions covering all 6 review domains: `core-sim`, `ui-routing`, `minigames`, `render-world`, `opening-audio`, and `css-infra`).
- **Pure-Node test suite**: **39/39 PASS**, including `balance-crown.cjs 20 20`, `balance.cjs 16 16`, `loop.cjs 200`, `season.cjs 40`, `farm-strategies.cjs 16 10`, `opening.cjs 40 fit training`, `compaction.cjs`, `save-recovery.cjs`, `carnival.cjs`, `medals.cjs`, `circuit.cjs`, `duel.cjs`, `homecoming.cjs`, `alumni-history.cjs`, `story.cjs`, `ceremony.cjs`, `planner-ui.cjs`, `modes-guide.cjs`, `social-hotkeys.cjs`, `social-replay-a11y.cjs`, `commentary-chronicle.cjs`, `juice.cjs`, `olympic-mix.cjs`, `worms.cjs`, `flight.cjs`, `obstacles.cjs`, `relay-race.cjs`, `tug-of-war.cjs`, [pwa-offline.cjs](./pwa-offline.cjs), and [review-regressions.cjs](./review-regressions.cjs).
- **Offline Pages archive**: [pwa-offline.cjs](./pwa-offline.cjs) passed (`ctl-pages-bdee331dadac`, 15 zero-MP3 `CORE_ASSETS`, 99 `AUDIO_ASSETS`, 10/10 `index.html` refs matched); extracted local HTTP smoke test returned **115/115 HTTP 200** non-empty responses; [offline-browser.cjs](./offline-browser.cjs) `--smoke` passed all 7 embedded Playwright suites (`scouting-browser`, `recovery-browser`, `circuit-browser`, `quick-browser`, `carnival-browser`, `medals-browser`, `postcards-browser`), cold offline relaunch, 99 cached MP3s, and deferred service-worker upgrade.
- **Live Playwright Chromium checks**: **14/14** repo browser suites passed (`browser`, `front-door`, `compact`, `matchday-polish`, `phone-sites`, `scorecard-browser`, `persistence`, `season-podium`, `abilities`, `olympics`, `grounds`, `olympic-handoff`, `soundtrack`, `olympic-audio`), plus a **42-check multi-viewport sweep** (`1366×850`, `390×844`, `320×640`) across 14 screens (Opening, Yard, Match lineup, Arena/results, League Square, Market, Nest, Clubhouse, Daily Cup, Farm Book, Farm Desk, Olympic Grounds, Olympics Program, and Coop Carnival including Tab focus-trap and Grounds→Title regression) with **0 console errors**, **0 uncaught page errors**, **0 HTTP ≥ 400**, and **0 horizontal overflows**.

## Olympic board, live controls and podium

[Entry cost](../design/olympic-entry.png) · [Watching Cloud Cruise](../design/olympic-live.png) · [Two-player controls](../design/olympic-team.png) · [Silver medal](../design/olympic-podium.png) · [Tiebreak](../design/olympic-tiebreak.png) · [Season results](../design/olympic-season.png)

| Olympic entry & Pep preview | Olympic podium & XP progress |
| --- | --- |
| ![Olympic minigame entry screen](../design/olympic-entry.png) | ![Olympic silver medal podium and XP progress](../design/olympic-podium.png) |

Build `b5f0fef9c699` contains 115 files, 15,863,426 bytes unpacked and 13,994,815 bytes in the ZIP. SHA-256 is `50392F1959C11BD487158864BB10E4956A156CB6021A5D3DAD30DBABAF482C83`.

- All 13 final browser runs passed. The [career checks](./medals-browser.cjs) covered all five events, Pep, switching control, new XP, returning to a result and opening the next event without charging Pep. The package ran in Chromium from 320 × 568 to 2560 × 1600, WebKit at 390 × 844 and Firefox at 1280 × 720. Checks included reduced motion, the original coaching flow and a 568 × 320 landscape pause menu.
- The [two-player test](./olympic-handoff.cjs) held A and L through the countdown, switched both seats to automatic, used Space to change speed, handed control back to Player 2 in the medal match and reloaded the result. One WebKit reload crashed on an earlier build. An immediate repeat and the final packaged WebKit run passed. Mobile sizes were emulated. Physical touch, controller and simultaneous key handling still need a hardware check.
- [Normal-speed play](./medals-realtime.cjs) produced a manual gold in Worm Rush with 1,325 points and a watched silver in Rope Riot with 1,186 points. The two finishes earned 38 coins and 8 prestige. Mabel earned a permanent Forage point and Barnaby gained 3 XP. Reload preserved the result.
- The [medal rules](./medals.cjs) passed 80 seeded competitions and season rollover, including a check that the next league report excludes earlier Olympic winnings. The exhibition simulation passed 360 tours covering 2,160 rounds.
- Three cold mobile starts each transferred 2,077,874 bytes. Median startup was 2,321 ms. A [cold offline relaunch and upgrade](./offline-browser.cjs) from `4be095443661` retained both backups, allowed another turn and verified 99 cached audio tracks. Offline smoke tests included the career minigames.

## Finding and tracking Olympic rewards

[Event selection](../design/olympic-program.png) · [XP and prizes](../design/olympic-prizes.png) · [Completed board](../design/olympic-season.png) · [Player guide](../README.md#chicken-olympics)

Build `4be095443661` contains 115 files, 15,894,892 bytes unpacked and 14,013,872 bytes in the ZIP. Its SHA-256 digest is `020F1435EB544B59BC3F57CBB98F90E29835AFD1ED25F9BB3ADAC718FE4C0F0D`.

- [Career tests](./medals-browser.cjs) checked all five event names, prize amounts, selected birds’ progress and the season totals against farm balances and individual XP after each result. Browsing rewards left the saved entry unchanged. The yard returned to the board after a completed minigame and reopened an interrupted entry. Coverage included Chromium at 2560 × 1600, 1366 × 900, 844 × 390 and 320 × 568, Firefox at 1280 × 720 and WebKit at 390 × 844.
- [Normal-speed play](./medals-realtime.cjs) produced a 1,301-point gold in Worm Rush after seven catches. Mabel and Barnaby then won [bronze in Rope Riot](../design/olympic-bronze.png) without input. Their 1,178 points beat 1,161 in the bronze match. Mabel’s 4 and 2 Forage XP earned the permanent bonus at exactly 6. Reload kept the flock, 352 coins and 6 prestige.
- [Rules](./medals.cjs) passed 80 medal competitions including both Rope Riot brackets and season rollover. The [exhibition tests](./carnival.cjs) passed 360 tours and 2,160 rounds. The [coaching board](./olympics.cjs) correctly reported prestige with zero coin and XP payouts.
- A startup test caught a 72,957-byte island image request while the portrait farm showed only open water beyond the map. The [Olympic Grounds test](./grounds.cjs) now checks that the image loads when opening the map. Four [cold launches](./startup.cjs) transferred 2,096,540 bytes each at 10 Mbps and 30 ms latency. They took 2,449, 2,282, 2,351 and 2,362 ms.
- The [offline upgrade](./offline-browser.cjs) from `033c2275fa8f` retained both backups, all 99 cached tracks and the ability to advance the career. Device input was simulated in browsers. Physical controllers and touchscreens remain unverified.

## Career Olympics with playable and automatic minigames

[Player guide](../README.md#chicken-olympics) · [Enter a minigame](../design/olympic-entry.png) · [Season board](../design/olympic-season.png) · [Pages ZIP](../Chicken-League-Pages.zip)

Build `033c2275fa8f` contains 115 files, 15,893,518 bytes unpacked and 14,013,523 bytes in the ZIP. The SHA-256 digest is `DA212BDCC7A50DA5A81AFA70D12995209D77C0EEE754EC33FCE28B24C643C833`. All 31 packaged browser cases, 22 targeted rules and package checks and 194 JavaScript syntax checks passed.

### Two entries on the same farm

The [normal-speed browser test](./medals-realtime.cjs) ran in Chromium at 1366 × 900 without changing the game clock or skipping a round.

| Entry | Result | Farm payout | Bird progress |
| --- | --- | --- | --- |
| [Worm Rush](../design/olympic-gold.png) with keyboard input | Mabel caught seven worms for 1,325 points and gold | 24 coins and 5 prestige | Mabel gained 4 Forage XP |
| [Rope Riot](../design/olympic-silver.png) on Watch | Mabel and Barnaby scored 1,178 in the gold match and took silver | 14 coins and 3 prestige | Each gained 3 Forage XP |

The two Rope Riot matches ran unattended in 30.97 seconds. [Mabel reached 7 Forage XP](../design/olympic-progress.png) and gained one permanent point, from 5 to 6. Reloading preserved the flock, 358 coins and 8 prestige. Both entries took place on the same league day.

### Coverage

- [Rules](./medals.cjs) passed 80 competitions across all five events. Checks covered every placement, both Rope Riot brackets, individual and pair rewards, Pep, repeated settlement attempts, edited scores, coaching conflicts, the season archive and a fresh entry next season.
- [Career browser tests](./medals-browser.cjs) passed in Chromium at 2560 × 1600, 1366 × 900, 844 × 390 and 320 × 568, WebKit at 390 × 844 and Firefox at 1280 × 720. They covered switching control, leaving an entry, reloading a saved semifinal, two-player pulling, automatic finals, the ledger and the bird profile. The original five coaching events and free local exhibitions also passed. Physical controllers, simultaneous key rollover and touchscreen hardware still need in-person testing.
- [Offline smoke and upgrade](./offline-browser.cjs) passed. The upgrade from `c87a8240ede7` preserved both backups and allowed the next league turn. A cold offline launch, all 99 cached tracks and the five new career events passed.
- [Cold startup](./startup.cjs) on throttled mobile Chromium at 10 Mbps and 30 ms took 2,359, 2,409 and 2,462 ms. First load used 2,096,179 bytes, 973 bytes under the 2 MiB budget.

## Trained chickens, automatic play and shared controls

[Player guide](../README.md#coop-carnival) · [Flock picker](../design/carnival-flock.png) · [Mixed play](../design/carnival-mixed.png) · [Watch all](../design/carnival-watch.png) · [Pages ZIP](../Chicken-League-Pages.zip)

Build `c87a8240ede7` contains 115 files, 15,875,656 bytes unpacked and 14,008,009 bytes in the ZIP. The ZIP reproduced byte for byte with SHA-256 digest `77089FB6BEBC9E5EA4AD366A98DA734A5CFF5EFC3FC97F58AA338AEFE07BC236`. All 115 files matched the local preview. All 25 packaged browser cases, 16 targeted rule and package checks and 190 JavaScript syntax checks passed.

### How much do stats change the outcome?

The [rules suite](./carnival.cjs) compared 80 identical sets of cues per skill at ratings 3 and 7. The other relevant rating stayed at 5. Each bird traded four points from the unused rating to keep its total at 15. These are mean individual scores for the same seat playing automatically. Each column varies one skill independently. Rope Riot uses personal pull before adding a teammate.

| Game | First skill, 3 → 7 | Second skill, 3 → 7 | Top guest on Regular |
| --- | --- | --- | --- |
| Worm Rush | Forage 972 → 1,224 | Dash 1,026 → 1,169 | Sorrel |
| Hay Hop | Dash 603 → 808 | Flair 687 → 771 | Garnet |
| Cloud Cruise | Flair 573 → 729 | Dash 625 → 690 | Velvet |
| Baton Blitz | Flair 903 → 1,055 | Forage 898 → 1,090 | Bramble |
| Rope Riot | Forage 541 → 635 | Dash 556 → 627 | Sorrel |

The guest comparison ran 35 seeds for each of 15 guest birds in every event at all three rival settings. Every bird averaged more points as difficulty rose. Local Watch scores stayed independent of the rival setting. The suite also checked identical manual inputs across stat spreads, 360 seeded board races covering 2,160 rounds, four fully automated ten-round tours, and switching control while another player was pulling.

### Playthroughs

- [Browser checks](./carnival-browser.cjs) ran each event in Play and Watch, changed control during a live pull, checked speed, skipped rounds, paused autoplay and returned to the Olympics with fresh and existing saves intact. Chromium ran at 320 × 568, 844 × 390, 1366 × 900 and 2560 × 1600. WebKit ran at 390 × 844 and Firefox at 1280 × 720. Four-finger touch and gamepad checks used emulation. Physical controllers, keyboards and touchscreens still need hardware testing.
- [Real-time test](./carnival-realtime.cjs) completed Worm Rush with three keyboard players and a computer rival. It then trained a hen in Flair, locked the lineup and started a two-player Watch race from the title screen. The higher rating appeared in the lobby and round. Three rounds finished in 59.9 seconds with no further input or change to the saved career.
- [Olympic event checks](./olympics.cjs) brought the selected birds into each of the five local exhibitions, finished it, returned to the original event and verified the unchanged league before playing all five medal competitions.
- [Startup](./startup.cjs) took 2,426, 2,606 and 2,730 ms on a Chromium phone profile at 10 Mbit/s with 30 ms latency. Peak transfer was 2,090,573 bytes with no early audio. The [offline checks](./offline-browser.cjs) covered a cold relaunch, all 99 cached tracks, an upgrade from `fbbfad476068`, both career backups and another turn.

## Coop Carnival and local multiplayer

[Player guide](../README.md#coop-carnival) · [Festival Trail](../design/coop-carnival.png) · [Rope Riot](../design/rope-riot.png) · [Mobile Free play](../design/carnival-arcade.png) · [Pages ZIP](../Chicken-League-Pages.zip)

| Festival Trail board race | Four-player Rope Riot |
| --- | --- |
| ![Coop Carnival Festival Trail](../design/coop-carnival.png) | ![Four-player Rope Riot tug of war](../design/rope-riot.png) |

Build `fbbfad476068` contains 115 files and occupies 15,864,100 bytes unpacked or 14,004,386 bytes zipped. Rebuilding produced the same SHA-256 digest, `279C65F62DCF010DCCE284789E50786E22F80AD16B8B75BC217DED2003812E89`. Each archive entry matched the directory served for the browser tests.

| Check | Result |
| --- | --- |
| [Carnival rules](./carnival.cjs) | 360 seeded tours and 2,160 rounds across all player counts, race lengths and rival levels. Checks covered ties, held inputs, feather use, spring landings and difficulty progression in all five events. |
| [Browser playthroughs](./carnival-browser.cjs) | Completed all five games, standings, rematch, pause, canceled exit and return to the Olympics. Checked that fresh and existing career slots stayed unchanged. Chromium ran at 320 × 568, 844 × 390, 1366 × 900 and 2560 × 1600, WebKit at 390 × 844 and Firefox at 1280 × 720. |
| [Real-time round](./carnival-realtime.cjs) | Three sets of Playwright keyboard presses and one computer rival finished Worm Rush at normal speed. The four scores were 1,085, 1,083, 1,081 and 710. Chromium also handled four simultaneous emulated touches and a simulated gamepad in the browser suite. Physical touchscreens, keyboard rollover and controllers still need in-person testing. |
| Regression checks | Passed 19 of 19 packaged browser cases, including the six Carnival runs, Quick play, the Olympics, audio, fixtures, controls and persistence. All 190 JavaScript syntax checks passed. |
| [Offline use](./offline-browser.cjs) | Cold offline relaunch and Carnival smoke test passed. Upgrading from `74fa59840623` preserved both career backups and allowed a new turn. The service worker retained all 99 tracks for offline playback after caching. |
| [First visit](./startup.cjs) | Three Chromium phone runs at 10 Mbit/s and 30 ms latency reached the yard in 2,413, 2,315 and 2,307 ms. Median time was 2,315 ms with a peak of 2,087,045 bytes and no early audio downloads. |

## Quick play, alumni and faster backups

[Play from source](../index.html) · [Pages ZIP](../Chicken-League-Pages.zip) · [Quick play](../design/quick-play.png) · [Race](../design/pass-and-play.png) · [Album](../design/mabel-postcards.png) · [Flock alumni](../design/flock-alumni.png)

Build `74fa59840623` has 115 files, 15,819,716 bytes unpacked and 13,989,002 bytes in the ZIP. The 98 scripts and 37 stylesheets ship in three files including the separate Olympic sound bank. Two consecutive builds returned the same SHA-256, `80A1745E5AAB24093152736E080C5587EACAA71FEC91AB1E8CD61A6A76DF1418`. All entries matched the extracted directory byte for byte.

### What changed for players

| Check | Result |
| --- | --- |
| [Mabel’s Return](./homecoming.cjs) | Four market decisions produced 28 legal paths and all six postcards. With a 65-coin reserve, Velvet Spur bought Mabel for 145 coins. Barnaby beat her with a whistle in heat one or three. The other two calls let her win. Both sale branches funded the fourth perch. |
| [Pass & Play](./duel.cjs) | 60 simulated series. The [browser tests](./quick-browser.cjs) covered secret handoffs, alternating first pick, series wins, replays and closing a rematch. Empty slots stayed empty and existing careers stayed unchanged. |
| [Flock alumni](./alumni-history.cjs) | Five filters, sale prices, buyer, recorded results, untrusted names and no save writes. The [browser checks](./postcards-browser.cjs) completed the album, reloaded it and followed a sold bird through a rematch and replay. |
| [Save recovery](./save-recovery.cjs) | IndexedDB keeps the newest healthy backup in place and replaces the other one. Twelve suites covered reordered backups, older clients, damage, orphaned snapshots, incompatible saves, quota failures, rollback and concurrent writes. |
| [Offline update](./offline-browser.cjs) | Installed the previous build `33bf109d58ed`, cached 99 audio tracks and played a match offline. Activated this release after closing the old tab. Reopened offline, compared the scorecard and both complete backups, saved the next turn and compared the rotated backups. Unrelated site caches survived. |

### Performance

The [cold-start test](./startup.cjs) used three new Chromium profiles, reduced motion, a 390 × 844 viewport, local gzip, 10 Mbps and 30 ms latency. Direct play reached the yard with terrain ready in 2.425, 2.346 and 2.349 seconds. It transferred 2,071,692 bytes (1.98 MiB) before play and requested no early audio. Advancing or reversing the device clock by 30 days left the farm unchanged. These measurements exclude service worker installation.

The [turn benchmark](./turn-performance.cjs) ran 1,000 county rounds, 32 fixtures each, and sampled 40 commits across seasons 1, 25, 50, 75 and 100. A commit includes the state copy, race simulation, validation, revision check, backup rotation and IndexedDB transaction. The 100-season save occupied 1,967,161 UTF-8 bytes.

| Measurement | Median | 95th percentile | Maximum |
| --- | ---: | ---: | ---: |
| County resolution | 3.2 ms | 5.2 ms | 9.9 ms |
| Saved turn | 106.5 ms | 197.0 ms | 230.5 ms |

The earlier backup implementation measured 357.1 ms at the 95th percentile during parallel browser tests and 246.9 ms in isolation. The table shows the revised implementation in isolation. Performance depends on the device, disk and other workloads.

### Release coverage

- All 39 packaged cases passed. The 32 existing cases include full seasons in Chromium, Firefox and WebKit, an export and restore, the full Circuit, race controls, sound, Olympic events and podiums. The seven new cases cover the two guest modes and alumni on 320 × 568 through 2560 × 1600 viewports. Each engine reproduced the same 240 comparison records.
- All 38 rule, simulation and package commands passed, including 250 seasons with 64,000 fixtures. The longest campaign peaked at 4,356,755 characters. Syntax checks passed for 184 JavaScript files.
- The [100-county balance study](./balance-results.json) used the same league rules in the preceding build. It covers 2,560,000 matches. The new story runs on a separate copy and the two-player cup uses isolated draws.
- Browser checks used local HTTP and disposable profiles. Touch layouts were emulated. Physical phone performance, public hosting and independent human playtests remain unverified. Earlier build measurements follow. The ZIP link always points to the latest release.

## Legends Circuit and career recovery

[Play from source](../index.html) · [Pages archive](../Chicken-League-Pages.zip) · [Circuit](../design/legends-circuit.png) · [Moonwing](../design/moonwing.png)

![Legends Circuit challenge screen](../design/legends-circuit.png)

Build `33bf109d58ed` contains 115 files, 15,739,785 bytes before compression and 13,962,970 bytes in the ZIP. SHA-256 is `6FA1F6D0922CE2C41459D7C20C895A554E9539FC4783611CB985EF946CABE1CD`. The archive has 15 core cache entries including the directory route, 99 audio files and 10 matching HTML references. The 126 source scripts and styles ship in three files, including the separate Olympic sound bank.

### First visit

[Startup checks](./startup.cjs) used three fresh Chromium profiles at 390 × 844 on this desktop, reduced motion, a 10 Mbps link with 30 ms latency, and a local HTTP server with gzip compression. The direct play link reached an interactive yard with the terrain ready in **2.384, 2.350 and 2.282 seconds**. Each visit transferred 2,045,882 bytes (1.95 MiB) for the document and its resources. The measurement excludes background service worker installation. Other hosts, real phones and the opening film can have different timings.

The lossless WebP terrain and source PNG produced the same SHA-256 over decoded RGBA pixels. Advancing the system clock in the test browser by 30 days, then rolling it back to 30 days before the start, left the entire career unchanged. The clock check also passed on the source opened from disk.

### Career and competition

| Check | Result |
| --- | --- |
| [Golden Egg](./championship.cjs) | Standard Backyard seed `Ascend-777` reached the homebred Crown title in season 5 using normal commands. The retired champion, parents and final replay remained in season 13. |
| [Live coaching](./championship.cjs) | All 750 gates across 250 Crown seeds agreed with the scorecard. |
| [Legends Circuit](./circuit.cjs) | Tested 1,064 race plans. Previously recruited guests can complete all 14 stages and collect all 42 feathers. The same league commands produced identical match records after the Circuit. |
| [Career journal](./journey.cjs) and [scouting](./scouting.cjs) | Four starts, twelve badges, six additional goals, legacy careers, rival form, rematches, lineup privacy and selection before lock. |
| [Save safety](./save-recovery.cjs) | Twelve suites covered quotas, rollback, concurrent writers, unavailable storage, malformed imports, future versions, damaged records and missing current saves. |
| [Long careers](./season.cjs) | 100 seasons reached 1,966,653 serialized characters at peak. The separate 250-season campaign completed 64,000 fixtures and peaked at 4,356,755 characters. The 50-season [compaction check](./compaction.cjs) preserved champions from every farm and removed 832 unrelated birds. |

### League balance

The [100-county run](./balance.cjs) covered 100 seasons each, or 2,560,000 matches. Median ending cash was 512 coins and the 90th percentile was 843. Net cash grew by 1,192,394 coins across all counties. The mature-season run recorded zero feed relief, 0.59% of farm seasons in a three-year all-loan streak and a 59.45% buyer share. Buyers took 229,483 of 273,710 owner lots (83.84%). Mean retirement age was 4.97. The leading farms accounted for 3.43% of titles by the concentration measure in the test. Breeders led at 7.87 titles per simulated farm, followed by Tacticians at 7.57. Mean compressed career size was 267,953 bytes.

### Packaged play

- **32 of 32 final browser cases passed** against the extracted archive. All three engines completed an eight-day season, exported and imported a career, restored a backup and reopened the second season. An earlier Firefox run exceeded a 4.5-second reload limit during a concurrent balance study. Both the isolated rerun and the final packaged run passed with the original limit.
- The browser checks used the extracted game on a nested local HTTP path. Chromium, Firefox and WebKit produced the same 240 comparison records in [the reproducibility test](./repro.cjs).
- [Complete Circuit playthroughs](./circuit-browser.cjs) at 1366 × 900 in Chromium and 390 × 844 in WebKit used ordinary controls to collect every feather, equip Moonwing, reload and enter the league. Additional layout checks included 320 × 568 and 2560 × 1600, keyboard navigation, touch, playback and reduced motion.
- [Recovery checks](./recovery-browser.cjs) removed or damaged the current IndexedDB record in disposable profiles. Both backup choices restored correctly. A future save remained protected while another slot was played.
- [Offline tests](./offline-browser.cjs) installed the packaged service worker, warmed all 99 tracks, reopened a closed lineup without a connection, played and requested portions of cached audio, resolved a fixture offline and kept the resulting scorecard through a deferred update. An unrelated cache survived.
- A previous run of [the feature test](./features.cjs) expected immediate confirmation. It now checks both backup choices and selects the latest before confirming. The revised test passed. All five season podium scenarios passed.

These are local checks with automated players and emulated phone layouts. Physical devices, public hosting and independent human playtests remain unverified. The entries below describe earlier builds.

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

The [hatch suite](./hatch-effects.cjs) checks the motion of all 15 breeds independently of their colors. It verifies foot lift, beak opening, settled feet, distinct motion and an identical final pose on replay. These checks passed in Chromium from the extracted build and in WebKit and Firefox on the local site. All 15 race previews also looped cleanly in Chromium. The course checks passed for all 48 headings and seven courses.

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

The checks covered the Farm book speaker, farm contact timing and spacing, both lanes activating together, a second heat with one activation, 2× replay, mute, hidden pages and unchanged career records. The existing yard, ability, music and soundscape checks passed. The [39-second preview](../design/chicken-sounds.mp4) shows all 15 race powers and farm walks together at 30 fps.

The [ability checks](./abilities.cjs) also hold the camera and runner position fixed for each breed. Three samples of the race and walk effects must differ, and returning to the middle time must reproduce that exact image. The checks compare the underlying body gestures as well as the four palettes. Serve the game over HTTP for canvas comparisons so the browser can read pixels from the terrain texture.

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

[Watch the 56-second preview](../design/opening-preview.mp4) with the score and the title reveal. The [opening checks](./front-door.cjs), which now step through all 23 shots, and the [audio test](./opening-audio.cjs) passed for the 51.5-second film on Chromium at 390 and 1366 pixels. The film has not run in the Firefox and WebKit suites since the recut. Nine moments of the 51.5-second version drew correctly in Firefox. The earlier film passed on Firefox at 1366 and WebKit at 390. It verifies the sound prompt or autoplay, picture and audio sync, pause, mute, resume, skip, volume, replay, natural finish, the last chord ringing under the title and entering the yard. The stereo WAV and MP3 each run 54.6 seconds, 3.1 past the picture. The MP3 measures −14.2 LUFS with a −0.6 dBFS peak. The film is capped at 30 fps. Playback averaged 27.8 fps at 1440×810, with no gap over 83 ms, and 27.2 fps at 390×844 with the CPU slowed four times, with no gap over 217 ms. The longest gaps come in the first 20 seconds, while later shots are still being prepared. The script heap peaked at 102 MB on desktop and 41 MB on the phone size. The slowest devices draw a coarser pixel grid. All 4,320 game poses still match the renderer without the film's additions pixel for pixel.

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
