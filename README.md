# Chicken League

![Chicken League title screen with morning sun shining through the sawn barn doors](./design/title-screen.png)

Open [index.html](./index.html) in a modern browser. Choose **Start game** on the [title screen](./design/title-screen.png) to enter the yard. Manage a farm in an eight-day season, climb from Backyard to Crown, and win the Crown final with a chicken you bred to earn the Golden Egg. You can keep playing after winning.

The first visit plays a 51.5-second [opening film](./design/opening-preview.mp4) in 23 shots. A white rooster calls up the sun and trains in the rain with a small chick at their heels, while a hen and a dragon train elsewhere. All three meet under the floodlights to race for the Golden Egg. Dragon fire knocks the rooster down and the stadium goes quiet, until the chick crows from the stands. The rooster gets up, charges through a wall of flame to a photo finish, and the two of them crow together at sunrise. Watch to the end and a pair of barn doors swings shut on the last hit of the score, with the title sawn through the boards. **Start game** or **Continue** opens them again. If your browser blocks audio, choose **Play with sound**. In the first 12 seconds the film starts over so you hear it from the beginning. After that, the sound joins where the picture is. The speaker toggles mute. **Pause** holds the picture and soundtrack together. **Skip** or Escape jumps to the title. Later visits open the menu. **Play intro** replays the film. Reduced motion skips automatic playback and keeps the title still.

Use **Settings → Opening** on the title screen to adjust [First Flight](./assets/first-flight.mp3), the opening music and effects mix. The game includes the stereo MP3. The [WAV master](./design/first-flight.wav) and video preview stay outside the Pages build. `node design/mix-opening.cjs` synthesizes the score and effects, adds the rooster and the game's crowd and meadow recordings, and exports both files with FFmpeg.

**Continue** resumes the last saved decision. **Careers** lets you choose a slot, import a save or start a named farm with a league seed. Using the same seed reproduces the opening schedule. **Settings → Title screen** returns to the menu. Opening the title or watching the film leaves your careers untouched.

Use [the title link](./index.html#/title) to go straight to the menu or [the play link](./index.html#/play) to enter the current slot immediately. Refreshing a location such as [the league](./index.html#/league) reopens that location.

## Quick play

Choose [Quick play](./design/quick-play.png) at the title screen or under the **Season / Day** sign in a career. All three games work without a farm and leave your coins, flock, match draws and calendar alone.

- **[Coop Carnival](#coop-carnival)** brings up to four players together on one screen. Race around the Festival Trail or jump straight into a favorite minigame.
- **Mabel’s Return** starts after two wins and an expensive winter. Keep your best hen or set a reserve at the blind auction. Pick a runner for the Cider Cup and decide when to whistle. The market, race and fourth perch all use the league rules. Try another choice to fill the [six-postcard album](./design/mabel-postcards.png). The collection is shared on this browser and site, separate from career exports.
- **Pass & Play** is a two-player cup on one screen. Hand the device to the named barn before opening the choices. Lock a bird, call and heat, then pass it back. Both players can choose the same guest, but each barn has to change runners between races. The first barn to win twice takes the cup. A new series draws three fresh courses. Closing the game ends the series.

In a career, open **Flock alumni** from the market watchlist or the Quick play menu. Find the farm that bought a bird, check when you might meet again and [watch a reunion](./design/flock-alumni.png) while the race record is available. A fixture against the buyer is a chance to meet your former bird. The buyer still has to enter that bird.

![Quick play menu featuring Coop Carnival, Mabel's Return, and Pass & Play](./design/quick-play.png)

### Coop Carnival

Open **Quick play → Coop Carnival**, or choose **Exhibition** from the Chicken Olympics board. **Local exhibition** on an event screen brings your selected birds into a free match with up to four local players. It leaves your career entry and rewards untouched. To earn prizes, choose **Play** or **Watch** in the [Chicken Olympics](#chicken-olympics).

Tap a bird to [compare your active flock with the 15 guest birds](./design/carnival-flock.png). Choosing a bird in another seat swaps the two birds. The three numbers are Dash, Forage and Flair, including completed drills. All birds play rested on neutral ground. The event card shows which two skills matter this round.

Pick one to four local players. Computer rivals fill the remaining seats. Choose Easy, Regular or Tough for the rivals. You can name each local player and choose how they participate.

- **Play** lets you control your bird after the countdown. Use your key, the matching touch pad or the first face button on your controller (usually A). Controller order follows player order.
- **Watch** lets your bird make its own moves using the same rules and its own skills. It plays at Regular difficulty regardless of the rival setting. You can [play alongside a spectator](./design/carnival-mixed.png). Tap your score during the round to take over or hand control back.
- **Watch all** lets you [watch the whole competition](./design/carnival-watch.png) after you start the first event. Birds spend feathers automatically. Select **Speed** for 2× playback or **Finish round** to simulate the remaining action immediately. Between rounds, use **Pause autoplay** to inspect results, or **Next** to change controls and boosts. Taking control restores normal speed.

The keys stay with their seats when another player switches to Watch.

| Local players | P1 | P2 | P3 | P4 |
| --- | --- | --- | --- | --- |
| 1 | Space | CPU | CPU | CPU |
| 2 | A | L | CPU | CPU |
| 3 | A | G | L | CPU |
| 4 | A | F | J | L |

Choose **Board race** for 3, 5 or 10 rounds on the [Festival Trail](./design/coop-carnival.png). A five-round race visits each venue once in a shuffled order. First through fourth place move 4, 3, 2 and 1 spaces. Tied players get the same place. The farthest traveler wins, counting all laps. Tied leaders share the win.

| Festival Trail board race | Rope Riot (up to 4 local players) |
| --- | --- |
| ![Coop Carnival Festival Trail board race](./design/coop-carnival.png) | ![Rope Riot four-player tug of war minigame](./design/rope-riot.png) |

Each bird starts with one feather, or two in a ten-round race. Tap your card before a round to spend one feather for two extra spaces. Tap again to change your mind. Land on gold to spring two spaces farther. Land directly on purple to earn a feather for a later round. A spring jump never triggers another prize.

Choose **[Free play](./design/carnival-arcade.png)** to practice any single 12-second event.

| Minigame | How to score | Which bird to pick |
| --- | --- | --- |
| Worm Rush | Peck once per worm. Gold doubles your catch. Skip the beetles to keep your streak. | Forage increases the value of each catch. Dash gives you longer to earn full points. |
| Hay Hop | Jump over bales and time the peak for the three taller barrels. | Dash raises your jump and clear score. Flair makes the ace window wider and the bonus bigger. |
| Cloud Cruise | Tap to flap and glide between taps. Stay in your gold lane as each of eight rings closes. | Flair widens your lane. Dash makes rings worth more. |
| Baton Blitz | Tap once per pass. Chain green hits for a streak and aim for the gold center for an ace. | Flair widens both targets. Forage adds points to every successful pass. |
| [Rope Riot](./design/rope-riot.png) | Hold to pull and release to recover. Gold surges count double. Teammates share their score. With two local players, each gets a computer partner. | Forage slows grip loss and speeds recovery. Dash increases pulling force. |

For a first try, pick Sorrel for Worm Rush or Rope Riot, Garnet for Hay Hop, Velvet for Cloud Cruise and Bramble for Baton Blitz. They had the highest average individual scores in [35 rounds per guest on Regular](./tests/carnival.cjs). A well-timed jump or a clean streak can change the outcome.

Press **Esc** or **Pause** for a break. Switching windows also pauses the action. Review the standings between rounds or choose **Rematch** after the finish. Leaving the party clears its scores. Your career keeps its Pep, coins and calendar day.

### From standing wheat to sunset

Every mini game and coached Olympic event is an afternoon in one field, with music of its own from the first cut to the ride home.

- **It starts in standing wheat.** Two birds mow the event's name into the field, then the whole flock runs through and the course is behind them. Press **Space**, **Enter**, **A** on a controller or the field to go straight to the countdown.
- **It builds.** The light turns from afternoon to sunset and the shadows grow as the time or the calls run out. In the games, whoever leads wears a gold score card, and the last three seconds are counted out. In the coached events, the band fills out as the last call comes nearer.
- **It ends with the scores being mown.** Time is called, and each bird cuts a strip as long as its score. One of them does not stop. It runs on into the sun, and that light opens on the winner. Close scores are drawn further apart than they were. The numbers beside them are exact. Press any key or the field to go straight to the winner.

With reduced motion or instant results you go straight from the countdown to the game and from the game to the result. The music still changes.

![Worm Rush before and after: the start, the last seconds, the end and the win](./design/mini-weight-before-after.png)

### Carried home

The birds the winner beat carry them home on a bale at sunset, and cheer each time they throw them up. **Come second and you do the carrying.** Second and third still get their medal, and a winning pair rides together. The place, the prize and the button for what's next come up as the winner lands. The full scores are underneath. Press **Skip** or **Esc** to go straight to the result. With reduced motion, the scene is a still picture.

It ends the Olympic events, Coop Carnival, Pass & Play, Mabel's Return, the Daily Cup and the first win of each Circuit stage. League races keep their own finish.

![Mabel on a bale at sunset with a gold medal, carried by the birds she beat](./design/carried-home.png)

## Pick your next challenge

Press the sign with your farm's name and the day, at the top left, to open the calendar. It shows when the next auction and breeding fair take place. **Menu**, at the top right, holds everything that isn't today's decision: the Olympics, the Daily Cup, quick play, the Farm book, the Farm desk, news and settings.

- [Road to the Golden Egg](./design/career-road.png) shows how far your farm has come. The Golden Egg is the sun over your fields. Each step you finish opens a sunflower and lifts the egg, until it clears the fields when you win. Click a flower to see what that step takes. Win it, and the champion’s family lines up in front of your barn for the [winning photograph](./design/winning-photograph.png): parents behind, grandparents at the back, and nobody holding still until the flash. The trophy cabinet and the season’s ending keep a way back to it. Your twelve badges and six more goals are at the top.
- [Scout your opponent](./design/rival-scout.png) compares the day's heats with your flock. Check recent results, call habits and head-to-head form. Select a bird to bring that choice back to your yard. You can still change your mind before locking the lineup.
- [Legends Circuit](./design/legends-circuit.png) puts a fixed target on each of three heats. Pick a guest or a farm bird, move your call and watch the numbers change. Match or beat two targets to recruit the rival. You can practice without spending coins, Pep or a day of the season.

Beat seven Sunrise opponents to open Moonlight. Each race has three feathers for winning, sweeping all three heats and winning with a specified guest and call. You can collect them across different attempts. Earn [all 42 feathers](./design/moonwing.png) to unlock the Moonwing crest. Choose **Edit farm**, select the crest and save.

![Legends Circuit challenge board with three fixed heat targets](./design/legends-circuit.png)

## Recover a career

Each slot keeps up to two rolling backups. If a save is missing or damaged, **Career recovery** shows verified copies with their season, day and phase. Choose the copy you want and confirm. If neither copy is usable, import an exported career or use another slot. A save from a newer version stays protected. Keep a JSON export before changing browsers, switching hosts or clearing site data.

## Music around the county

[Listen to the 57-second sound tour](./design/county-soundtrack.mp3). Each location pairs an original instrumental theme with background sounds. The music follows the camera when you settle near a landmark. Leaving and returning during one session resumes a theme where you left it. The overview keeps the last location playing.

| Place | Music | Background details |
| --- | --- | --- |
| Title | [Ribbon in the Sky](./assets/music-title.mp3) | Wind and distant birds |
| Farm | [Clover Lane](./assets/music-yard.mp3) | Chickens scratching and clucking |
| Market | [Going Twice](./assets/music-market.mp3) | Carts, coins and trading stalls |
| Nest | [Under the Shell](./assets/music-nest.mp3) | Soft peeps and straw |
| Clubhouse | [Last Call at the Coop](./assets/music-club.mp3) | Fire and teacups |
| League Square | [Pennant Hall](./assets/music-league.mp3) | Fountain, footsteps and paper |
| Olympic Grounds | [Parade by the Sea](./assets/music-grounds.mp3) | [Beach wash, fluttering flags and the crowd](./assets/ambience-grounds.mp3) |
| Racetrack | [Before the Bell](./assets/music-match.mp3) | Fluttering pennants and the starting gate |
| Race | [Breakaway](./assets/music-race.mp3) | Grandstand cheers and running feet |

The mini games have a suite of their own, the County Reel. It has an [opening](./assets/music-game-open.mp3), a run for each game ([Worm Rush](./assets/music-game-run-worms.mp3), [Cloud Cruise](./assets/music-game-run-flight.mp3), [Hay Hop](./assets/music-game-run-obstacles.mp3), [Baton Blitz](./assets/music-game-run-relayRace.mp3), [Rope Riot](./assets/music-game-run-tug.mp3)), three layers for the coached events ([early](./assets/music-game-wait-0.mp3), [halfway](./assets/music-game-wait-1.mp3), [last call](./assets/music-game-wait-2.mp3)), the [final score](./assets/music-game-tally.mp3) and the ride home, [won](./assets/music-game-win.mp3) or [carrying](./assets/music-game-carry.mp3). Every hit falls on something you see, and the music follows the game's clock through a pause or double speed. `node design/mix-games.cjs` composes and renders it with FFmpeg.

Open **Settings** to switch Music or Ambience on or off. **Sound levels** in a career has separate sliders for both, plus the opening film, interface, chickens and crowd. The speaker mutes the game. If your browser requires a gesture, select **Play sound** on the title.

Sound generated the original music and location recordings. The development script `design/export-soundtrack.py` aligns musical phrases, blends loop seams, matches levels and renders the listening tour. It uses NumPy, SciPy and FFmpeg. The game plays local MP3s.

[Listen to the Olympic Grounds sound tour](./design/grounds-sound-tour.mp3). The 16-bar march and 23.4-second seaside recording loop independently. The venue cues combine new close-up sounds with the existing competition effects. To mix them again, use `python design/export-soundtrack.py SOURCE --grounds` with the three original WAVs listed in the script.

## Run a season

Open **Menu → Farm desk**. It has four tabs, **Today**, **Flock**, **Hatchery** and **Season**, and all of them use your current career.

- **Today** assigns the best available reserve or pasture bird automatically. Forage rewards Forage skill. Egg gathering rewards Flair and gives hens an advantage. Care restores 1 Pep to your entrant. A bird that races or drills cannot work that day. Shifts repeat through day eight and pay when the league race settles.
- **Contracts** are under Today. Sign one per season. Deliver three shifts and win three corresponding heats, or take a sponsor order for five heat wins. Only progress after signing counts. Forage pairs with Forage, eggs with Flair and care with Dash.
- **Pasture** holds 15 permanent chickens. Move or swap before lock, before auction bids or at the fair. Keep at least two active racers. Moving a chicken out banks its streak. Pasture chickens rest, work and age. Bring them back to train, race or breed. Retired birds remain available to visit.
- **Hatchery** offers both sexes of Classic for 115 and a rotating Dragon, Bloom or Frost for 155. One purchase is available per day before lock or during listings. New birds replace a loan first. At the market, sell one eligible bird directly to the co-op for 40% of its appraisal rounded down to five, or list for competitive bids.
- **Lineage** follows parents, grandparents and offspring and tracks both legendary recipes. Start two different birds, train a reserve and win four fixtures to earn a breeding stamp. One stamp guarantees a hen or rooster on a successful hatch. Stamps carry over. The lab filters the normal inheritance possibilities for the highest roll in your chosen skill.
- **Cup** enters an eight-farm Harvest Cup. Win three knockout rounds before the season ends. Play one round per day before lineup lock. A round costs 1 Pep and leaves the league table and streaks alone. Victories pay 6, 10 and 20 coins plus prestige. The separate Daily Cup is still a shared-seed challenge.

Two active chickens cost 30 coins per day. Each extra racer costs 4. Every three pasture birds, rounded up, cost 1. The game protects two days of feed on purchases. An extra perch costs 105 or 155. If something would block your egg on fair night, such as a full coop, the yard says so days ahead. When moving birds solves it, the button beside the warning makes the move, and it only appears when an egg can hatch afterward.

### Season investments

From season three, open **Desk → Season** to [spend surplus coins](./design/season-investments.png). Each choice leaves two days of feed in reserve. The annual recap shows what you spent.

| Choice | Price | When to use it |
|---|---:|---|
| Relay Shield | 55 | Enter before lineup lock on day one or two. From entry onward, win league races with three different birds and collect at least one heat win in each of Dash, Forage and Flair across the flock. Earn 8 prestige, a breeding stamp and a permanent shield on the farm. |
| Sports clinic | 30 | With the veterinary clinic built, give one active racer at 0–2 Pep an immediate 2 Pep before lock. Available once each season. |
| Heritage egg | +70 | With the breeding lab built, select a retired bird from your Hall with two wins or a rosette. Pair it with an eligible active partner in the Nest. Pay the extra fee only if the egg hatches. Each retiree gets one successful pairing. After a Heritage hatch the lab rests for two fairs. |

A Heritage egg uses the regular fair-night egg slot. Family restrictions, type recipes and space requirements still apply. You can switch back to active parents or skip the egg for free.

### Watch the bidding

When you bid on a bird or sell one, the auction [plays out by lantern light](./design/auction-before-after.png). Every farm that bid has a lantern lit. The price climbs, and each lantern goes out when the price passes that farm's limit. The last one lit takes the bird home. If two farms are tied, the draw decides. Selling and buying on the same day plays one after the other. **Skip** goes straight to the results. Reduced motion shows how it ended as a still picture, and instant results leaves it out.

### Find a partner at auction

Sort the auction by [**Egg mates**](./design/auction-pairs.png) on days 2, 5 and 8. Pick a target egg to filter the lots. Each match names a compatible active mate in your flock. **New** marks recipes you have yet to hatch. A listed bird may sell, so the suggestions exclude your own listing. Make room for the purchase before bidding and leave a perch or move a bird to pasture at the fair.

On a [winning receipt](./design/market-egg-plan.png), pick an egg type and save the proposed pair. From season 3, win a league race with an auction purchase and hatch an egg with that racer and an active partner by the end of the following season. A [Market Star](./design/market-star.png) saves 20 coins and awards 5 prestige once per purchase. Only one bonus applies per egg. Birds still age out at five. The award excludes direct Hatchery recruits and Heritage eggs.

For example, a Heritage hatch in season 3 means seasons 4 and 5 use active parents. Another eligible retiree can breed in season 6. Existing saves keep completed pairings and pending plans. The new wait starts with your next successful Heritage hatch.

### Planning a race

The Racetrack shows today's race from [the starters' tent](./design/lamplit-rooms-before-after.png). Your bird stands in the light. Behind a lamplit sheet are the shadows of everyone the other farm may send, because its racer stays hidden until lineups lock. Below are the three heats and your odds against each of them.

Select a chicken in the yard to see its starting skill in each of the three heats. The numbers include terrain and fatigue, and a tick marks a heat where it's the best of your flock. Conditional bonuses against a particular rival appear after the lineup reveal. The green button names the bird it will race, and says **Coast only** when that bird has less than the 3 Pep needed to whistle.

After locking in, [all eight birds wait at the start line](./design/start-line.png) with yours and your rival's named, under three sheets hung out for the three heats. Each sheet has both birds' shadows on it, and **the bigger shadow has the higher score**. The scores and your odds are along the hem, and a cap says in words who's ahead. Press a sheet, or **1**, **2** or **3**, to try a whistle there. Press it again to return to Coast. The bar at the bottom says how the race looks and how much Pep will be left. **Details** has the exact odds, the traits in play and your last meeting. Trying a call spends nothing. Choose **Start race**, or **Coach live** to decide at the gates. The race sets off from the same spot, and the shadows leave the sheets to run it.

![Two birds at the start line under three sheets, with the whistle on heat 2](./design/start-line.png)

### Live coaching

Lock a bird with at least 3 Pep. Choose **Coach live → More calls** at any remaining gate. Hold to see one heat before deciding. The chosen call resolves the rest of the race.

| Call | Skill change | Pep cost |
|---|---|---|
| Whistle | +6 now | 3 on a hit, 2 for Bold, 4 on a miss |
| Sprint | +8 now and −2 in the following heat if one remains | 4 |
| Pace | +3 now | 2 |
| Focus | +4 now and +2 next heat | Usual whistle cost |
| Counter | +9 if the rival whistles now, +3 if they coast | Usual whistle cost |
| Signature | +7 and activate the special bonus once, even when dormant | 4 |

No heat is ever safer than 90% or worse than 10%. Races recorded before these numbers changed keep their own odds, so old replays, codes and scorecards still read the way they did.

[Counter](./design/coach-counter.png) is available while the rival can still whistle. The menu shows your chance to win the current heat in each case. Try holding until the score is tied 1–1. If they already whistled, use a regular whistle or another call.

### Watching a league race

**All eight farms race at once.** Your race is still the two named birds, best of three heats. The other three pairs are the league's other races that day. Their scores run under yours, and they finish as the standings say they did. A bird from another race can cross the line before yours without costing you anything. The Daily Cup, Pass & Play and other races with only two farms have neighbours' birds running along for company.

![Eight birds racing past the Market shops, with the scores of all four races](./design/whole-league.png)

Each league has its own track. Backyard races past a neighbour's fence and washing lines, Market along a street of shops, County beside the long red barn, and the Crown in a stadium that lights up after dark. The light follows [the day of the season](#the-long-day), and on Mud days it rains.

Each bird's shadow on the wall is what it thinks it is: a racehorse in Dash, a fox in Forage and a peacock in Flair. **The bigger shadow is winning.** On a whistle the yard holds its breath, that shadow grows wings and the rival's shrinks to a plain rooster. [See it](./design/race-day.png), photographed when two birds raced alone.

**Skip** is always on the screen. Move the pointer, or press Tab, to bring up the timeline: use **½×** to study the footwork or drag it to pause on a moment. Each white mark starts a new heat or the final result. Holding your whistle only plays the heat you just committed.

[Watch two fixtures with sound](./design/league-in-motion.mp4), filmed on the earlier oval track. In the first, Mabel sprints over the crate and starts the next heat tired. In the second, listen for the two calls and watch her crouch before the matched Counter. The odds compare coasting with your call. The roll appears at the line.

### Reading the scorecard

The win comes first: who, by how much, the coins and one line about what it meant. Press **How it happened** for the numbers.

The [coaching review](./design/league-scorecard.png) shows your odds for each heat, with a diamond marking your roll. A roll at or below your odds wins. The arrow compares coasting with the plan you used. Look for the next heat after Sprint or Focus to see what the call changed.

![Coaching review scorecard showing heat odds, rolls, and call comparison](./design/league-scorecard.png)

Open [Compare calls](./design/compare-calls.png) to try a different plan from the start of that race. The rival keeps the same plan and the rolls stay fixed. Compare the three results, race odds and Pep spent before Care. The suggested plan first looks for a way to win a lost race, then for a way to save Pep or improve the odds while keeping at least as many heats. Comparing plans leaves your save untouched.

## Build your flock

Open **Menu → Farm book**. It opens the racing builds, [chicken types](./design/nest-boxes.png), [rivals](./design/rival-preview.png) and [farm projects](./design/upgraded-farm.png).

### Hatch your first Dragon

1. Open a reserve from the **i** on its card and train it in **Dash**. Race the other starter to commit the drill. The reserve learns Sprinter.
2. Go to **Nest → Breeding pair**. Pick the trained bird and an unrelated partner of the opposite sex. Both must be permanent chickens aged 1–4.
3. Tap **Dragon** to save that pair and egg type. The choice carries through reloads and ordinary day changes. Selling or releasing a parent clears the plan.
4. Leave a free perch. After day eight’s auction, confirm the [egg](./design/dragon-egg.png). The chosen type is guaranteed. The [hatchling](./design/dragon-hatch.png) can [race next season](./design/dragon-race.png).

All [15 special chickens](./design/special-motion.gif) share Classic’s scale. **Farm book → Types** is a wall of nesting boxes. Each type’s egg has a shell of its own and waits in the straw, and turns over now and then. Hatch one and your chick moves in, with its lamp lit and its name on the card. Open a box to read its recipe, see the [ten new breeds in four color sets](./design/new-breeds.png), and preview a race or a farm walk. You can try any type before hatching it.

![A timber wall of fifteen nesting boxes, five with chickens in lamplight and ten with patterned eggs in straw](./design/nest-boxes.png)

![The original chicken and five special types, shown from four directions](./design/chicken-types.png)

![Ten additional special breeds across four color sets](./design/new-breeds.png)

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

[Watch all 15 race powers and farm walks with sound](./design/chicken-sounds.mp4) or [compare five of the updated animations](./design/stride-comparison.mp4). Each breed has its own posture, wing movement and lighting. Mimic's mirrors show its running doubles, Tide sends a pair of waves curling along the lane, and Clockwork winds up before releasing the gears. The two trails narrow when both runners activate together. On the farm, smaller effects follow each bird’s steps and fade when it stops.

Each power plays once when it activates in a heat. If both runners activate, you hear two slightly staggered cues, with stereo separation in Web Audio. A special chicken walking nearby occasionally makes a softer, shorter sound when its footprint appears. The whole flock shares a short cooldown. Classic chickens retain their usual calls.

[Watch the 15 hatches with sound](./design/hatching.mp4) or [compare four of the revised sequences](./design/hatch-comparison.mp4). On Fair Night, [hold the egg to the light](./design/season-finale-before-after.png) to see the chick’s shadow inside. Keep holding, with the mouse, a finger, Space or Enter, and it hatches. Let go early and the egg goes dark again. Each chick has its own jump, landing and call. Choose **Skip** to see the chick immediately or **Hatch again** to watch it again. Reduced motion shows the chick straight away.

**See your season** then shows how the league ended. Your best bird’s shadow wears a crown after a prize, a promotion or a winning season, and none after a poor one. A season without an egg goes straight there. The recap keeps it under **Season result**. Regenerate the full preview with `node design/export-hatches.cjs` while the local server is running.

**Settings → Sound levels → Chickens** adjusts all three sounds. **Ambience** also controls automatic farm sounds. The speaker in the book works with reduced motion and with ambience turned off. Mute silences every version.

The effects in [signature-audio.js](./game/signature-audio.js) use procedural noise, filtered air, changing pitch and short resonances. Web Audio renders them on first use. Browsers without Web Audio use small local MP3s generated from the same code. After editing the sounds, run `node design/export-signatures.cjs --audio` with FFmpeg installed before building the archive. To refresh the video, run `node design/export-signatures.cjs http://127.0.0.1:8563/project-chicken-game/` with the local server, Playwright and Chromium available.

[Founding breeds’ effects](./design/race-effects.gif) · [New race effects](./design/new-race-effects.gif) · [Walking effects](./design/farm-footsteps.gif)

Effects appear automatically in the heats that earn a type bonus. Dragon’s **Afterburn** sends twin streams of flame backward from the wings. Bloom leaves flowers at its footsteps, Frost raises crystal clusters, Storm trails forked lightning and Phoenix unfurls fiery feathers. When [Clockwork and Crystal race each other](./design/clockwork-crystal.png), a whistle from Clockwork can trigger both birds in the same heat. A +1 beside the racer identifies the bonus. The scorecard names the effect for each heat. Replays keep the original color sets, starting Pep and ability triggers. Reduced motion uses stills.

[On the track](./design/race-footprints.png), special breeds leave their usual farm trails in every heat. You can hear a quiet step per runner after the obstacle. The larger power effect and +1 marker appear only when the breed earns its bonus.

In the yard, each step can leave a small sign of that ability. A Ghost sheds wisps, a Clockwork drops gears, and a Mushroom sprouts tiny caps. The marks fade after the bird stops. They are cosmetic and disappear in Reduced motion.

### Develop a racer

Training happens at the doorpost. There's one post for each skill, with a notch for every point the bird has, and you press a post to add one. The next notch is chalked in, and the ones the bird trained for are painted gold. If a drill isn't available, the post says why.

Each drill teaches a [racing build](./design/racing-builds.png). The first equips automatically. Switch learned builds for free before locking your lineup.

- **Sprinter** gains 2 Dash with at least 3 Pep.
- **Forager** gains 1 Forage and recovers an extra Pep when resting from zero.
- **Showbird** gains 1 Flair, rising to 2 on a winning streak. Banking ends that streak.

A bird's last four league starts and drills shape its personality. Repeat an action at least twice. The most frequent activity wins, breaking ties in favor of the most recent. Whistling develops **Bold** and saves 1 Pep when a whistle succeeds. Coasting develops **Patient** and lowers the coast cost to 1 Pep. Training develops **Curious** and adds 1 Forage at full Pep.

### Meet a rival again

The bird that has troubled you most is your **rival**. On the morning you race them, and the day after they beat you, they watch from behind the back fence. Select them to read your history together and ask for a rematch.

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

![Upgraded farm yard with Sun incubator and expanded flock](./design/upgraded-farm.png)

## Explore the county

[Watch the 16-second tour](./design/county-tour.mp4) or [open the full map](./design/county-preview.png).

[Watch the water up close](./design/county-water.mp4). Waves run up the beach and leave wet sand as they recede. Follow a trawler’s wake past the pier or watch the ducklings paddle across the farm pond. The Canvas 2D effects take inspiration from [Cozywater’s shoreline guide](https://github.com/LeanEntropy/cozywater/blob/main/docs/shore.md).

The [farm](./design/yard-preview.png), [racetrack](./design/county-oval.png), Market, Nest, Clubhouse, League Square and [Olympic Grounds](./design/olympic-grounds.png) share one island. Drag the ground to pan. Scroll over a point or pinch on a touchscreen to zoom there. The **−** and **+** buttons adjust the view around the center. The terrain and buildings stay in the same places on [phones](./design/county-mobile.png).

- Choose **Map** or press **M** to see the entire island. Select a large landmark or its sign to travel. Tap open terrain to zoom in, or choose **Back** to return.
- The county carries on around you. Neighbours, hay carts and hens with chicks walk the roads. Sunbathers nap on their towels, then get up to paddle. Sloops and trawlers round the coast, whales and dolphins surface offshore, and balloons and clouds drift over. On fair night the lighthouse sweeps the bay and fireworks go up. None of it affects the league.
- Press **Farm** at the top to go straight home from anywhere.
- Use the arrow keys or **WASD** to pan, **+** and **−** to zoom and **Home** to return to the last focused location. Reduced motion makes travel instant.
- Roaming hides the current panel. Use the gold action button to resume your day. Travel keeps a pending entrant, tactic or bid in memory. Only an explicit game action advances time.

## Explore the yard

The yard asks one question: who races today? On [desktop](./design/yard-preview.png) your birds stand at the lower left and the race hangs at the lower right. On [phones](./design/yard-mobile.png) the race sits under the birds, and the [small phone layout](./design/yard-compact.png) keeps the barn in view. Select the day for the calendar, the coins for the ledger, **Map** to travel and **Menu** for everything else.

### The Long Day

A season is one long day. It starts at a misty dawn on days 1 and 2, reaches noon on days 3 and 4, turns gold on days 5 and 6 and dusk on day 7, and ends by lamplight on Fair night. The shadows, water, windows and lanterns change with it, across the farm, every location, the races and the minigames. When today's course is Mud, it rains. Puddles form on the paths, and birds shake off the wet. None of it changes the odds.

The farm remembers what you've done. Up to four of your retired birds stand in copper on the barn, windmill and silo, starting with the one on your sign, and a cup stands by the barn door for each title. The winner of yesterday's race is cheered. The loser mopes until a friend comes over. Birds also greet, bicker and nap.

Every win hangs a pennant on the rope between the barn and the windmill, in the color of the skill that settled the race. Each bird has a favorite spot, where it naps, digs, keeps watch or crows. Its page tells its story so far, and the story grows with its results.

![Desktop farm yard with matchday board and roaming flock](./design/yard-preview.png)

[Watch the flock in motion](./design/farm-walk.gif). Tap a roaming chicken to pick it for the next match. A gold ring marks the entrant. Tap it again for its history and [3D view](./design/chicken-turntable.gif). Drag the bird horizontally to turn it or vertically to tilt the view. With the canvas focused, use the arrow keys and press Home to reset. The matchday board groups the course, rival, heat order, flock and payout. Pick a chicken on its card, inspect it with the info button or train it with the dumbbell. Swipe the flock or use the arrows next to **Your flock** to reach more birds.

Tap open ground or use **Scatter grain** to call chickens over. They finish one handful before they walk to the next, and whatever they leave fades after 20 seconds. Feeding costs nothing and has no effect on Pep or standings. Click the barn to visit the Nest or the windmill to visit the Market. Use the expand button to hide the match ticket and flock strip. Tap it again to restore them. Reduced motion keeps the flock still and removes the grain control.

## Explore the village

Select a building or its sign to open its controls. On [small phones](./design/phone-landmarks.png), the signs sit below the scene in portrait and along the sides in [landscape](./design/grounds-landscape.png). The main building stays in view when you [open a counter](./design/nest-mobile.png). Click a visiting chicken to inspect it. Use **×** or Escape to close the counter and pan the map again. Keyboard users can Tab between the buildings and press Enter to visit.

- [League Square](./design/league-preview.png) — Visit the clock tower for the [league standings](./design/league-standings.png), where all eight farms sit down to supper in the order they stand. There's a pie for every win, grand chairs for the farms going up, and hardly any seat for the ones going down. Your place has the gold cloth. Choose any farm to see its profile, or use the menu for the other leagues, the richest farms and the most prestige. Visit the grandstand for rival farms, the newspaper office for the [Daily Cluck](./design/daily-cluck.png) and saved stories, or the scoreboard for fixtures and results. The board tracks your regular-season wins and losses. Tap the two visiting chickens to inspect their profiles. After lineup lock, they are the actual entrants. See the [phone layout](./design/league-mobile.png).
- [Market](./design/market-preview.png) — Bid at [the auction](./design/auction-preview.png) in the striped pavilion, three birds at a time. Each card shows a bird's three skills and says where it beats your best. Open the teal stall for the **Coop**, with perches, feed and decorations, and the noticeboard for the birds you're watching and recent sales. Purchases and rehoming open during the listing step on days 2, 5 and 8.
- [Nest](./design/nest-preview.png) — Choose a pair in the round hatchery to see those birds in the square. Check their ancestry under the flowering tree and visit the porch for retirements. Hatch one egg or skip the egg on fair night.
- [Clubhouse](./design/clubhouse-preview.png) — Everything you have won stands under its own lamp in the [trophy cabinet](./design/trophy-cabinet.png). What you haven't won yet is an outline on the back board, with the way to win it on the plate. Press a place to go there. Follow retired birds and alumni at the gold rooster, and watch pinned races or enter the Daily Cup at the outdoor cinema.

| League Square | Market |
| --- | --- |
| ![League Square with clock tower, grandstand, and scoreboard](./design/league-preview.png) | ![Market square with three auction lots, their skills and prices](./design/auction-preview.png) |
| **Nest** | **Clubhouse** |
| ![The Nest hatchery, family tree, and retirement porch](./design/nest-preview.png) | ![Clubhouse trophy lodge, Hall of Fame, and outdoor cinema](./design/clubhouse-preview.png) |

The active counter opens automatically at auction time, fair night and the season recap. Closing it leaves the decision pending.

## Your first match

**A new farm opens up a little each day.** Day 1 is one race on a course that suits one of your two birds. The market opens on day 2, the Farm desk on day 3, the Olympic Grounds on day 4 and the Nest on day 5. **Menu → Show it all now** opens everything at once. From season 2 everything is open, and farms you already have aren't affected.

**The white rooster teaches you the first season.** On a new farm he says one short thing at a time, while a shaft of sun falls on the button or number he means. He starts with picking a bird, the whistle, rest and your first auction. Then he takes one new thing a day: the Farm desk, the Olympics, the Nest, training and the league. He leaves after your first Fair Night egg. Every button still works, so you can ignore him, or choose **Skip lessons**. To hear him again, open **Menu → How to play → First lessons** on your farm. Farms you already have are left alone.

![The first lessons: picking a bird, a job at the Farm desk, an Olympic event and the season’s chick](./design/first-lessons.png)

**After every race** the win screen names one thing within reach: a rosette, a skill, a rematch with your rival, or a pair for an egg.

[Watch a full lap](./design/race-lap.gif) or see the [mobile view](./design/race-mobile.png). The blue number 1 marks the inside lane and red number 2 marks the outside lane. Each heat covers one section of the oval. Both runners start the next heat together at the timing line. The checkered stripe ends the third heat. The winner takes two or more heats.

1. Look for the skill used twice on today’s course. Yard ratings already include the ground effect and tiredness. Open a reserve from the **i** on its card to drill it in place of its rest.
2. Lock your entrant to reveal the rival and [plan your race](./design/start-line.png). Choose Coast or a whistle heat for a quick race. With at least 3 Pep, you can also choose [Coach live](./design/coach-preview.png) on [desktop or phone](./design/coach-mobile.png).
3. **Hold** runs one heat and saves the result. The game waits at the next gate. **Whistle** adds six skill points to this heat and runs the rest of the race. Your rival’s order stays hidden until used. Odds ranges cover both possibilities. Base costs are 2 Pep to coast and 3 Pep to whistle, or 4 if you miss. Personalities can reduce the cost. Below 2 Pep, most birds lose one point in every skill until rested.
4. The [scorecard](./design/scorecard-preview.png) shows whether your call changed the result. Choose the suggested starter to advance to tomorrow’s yard with that chicken selected. You can still change your mind. A benched bird keeps its streak. Bank it before lock or risk it for a larger purse.
5. Auctions follow days 2, 5 and 8. Leave a spare perch, an eligible unrelated pair and 60 spendable coins for fair night, or 45 with the Sun incubator.

**Season challenge** — Win at least one Dash, Forage and Flair heat with a single chicken to earn its All-Rounder rosette. The chicken's own page shows which heats it still needs. Each heat counts even in a lost fixture. Rosettes stay with the bird after a sale, and the farm that earned one keeps the credit in its Clubhouse. Try earning one with each starter.

**Try a comeback** — In an empty career slot, use league seed `Willow-13`. Lock Mabel, choose **Coach live** and hold twice. The last heat starts at 1–1. Try a whistle and check the same roll against the coasting odds on the scorecard.

Use the gear to manage three careers, two rolling backups per slot, JSON export and import, volume, reduced motion and instant results. Press **F** for fullscreen or **Esc** to dismiss a dialog or skip a race. All game decisions have button or form controls.

## Chicken Olympics

Choose **Map → Olympic Grounds** on the southeast coast, or **Menu → Olympics**. It also fits on [phones](./design/olympic-grounds-mobile.png). Open the central **Olympic Pavilion** to see the season board. Each medal [raises a flag above the Pavilion](./design/olympic-grounds-medals.png). Select a venue or its sign to choose your birds, practice, resume a saved entry or review your result.

![Olympic Grounds seaside plaza with all five event venues](./design/olympic-grounds.png)

The practice birds take turns making sounds as you explore. Adjust **Ambience** and **Chickens** to change their volume. **Reduced motion** pauses the drills. Selecting a venue plays a short cue at the **Interface** level, even when ambience is off.

| Venue | Event | Sound |
| --- | --- | --- |
| Digging Pits | Worm Wars | Scratching dirt and a worm popping out |
| Feather Heights | Flight School | Wings beating at takeoff |
| Training Grounds | Obstacle Course | Wooden rail rattle and a landing in straw |
| Relay Stadium | Relay Race | Running feet and a baton exchange |
| Rope Arena | Tug of War | Rope creak and a taut snap |

### Enter a career minigame

Open **Menu → Olympics**, [pick a minigame](./design/olympic-program.png) and [choose your chicken or pair](./design/olympic-entry.png). You can also enter through **Farm desk → Today** or the medals in the [trophy cabinet](#explore-the-village). You face three farms from your division. Your birds compete with the skills they had at entry, including training, fatigue and ground effects.

Open [**Rewards**](./design/olympic-prizes.png) under Play and Watch to check your birds’ XP and the prize for each place before entering. The [season board](./design/olympic-season.png) adds up your Olympic coins, prestige and XP as you finish. Flock XP counts each bird’s individual award, including both partners in the pair events.

Each event has **one medal entry per season** across all formats. Entry costs **1 Pep per chicken**. Finish before the day-eight lineup lock. Competing leaves your league day, points and streaks unchanged.

- **Play** with Space, the on-screen pad or the first face button on your controller. See the [minigame controls and skill effects](#coop-carnival).
- **Watch** lets your chickens compete automatically for the same prizes. You can speed up the action to 2× or finish the round immediately. Tap your score during a round to take over or hand control back.
- **2 players** in Rope Riot lets you and a teammate pull together with A and L. In solo play your partner pulls automatically. Win the semifinal to play for gold. Lose it and you still have a match for bronze. If both teams finish level, the one with more grip left wins.
- **Resume** restarts an interrupted round with the same birds and draw at no extra Pep cost. A completed Rope Riot semifinal stays saved. The medal match decides the payout.

The [live scoreboard](./design/olympic-live.png) shows your place and how many points separate you from the lead. In [two-player Rope Riot](./design/olympic-team.png), it compares team totals instead. Release to refill your grip and pull on gold for double points. You can hold Pull through the countdown. Even if both players switch to Watch in the semifinal, either player can tap their own score to take over in the medal match.

| Olympic event | Minigame | Birds | Skill that gains XP |
| --- | --- | ---: | --- |
| Worm Wars | Worm Rush | 1 | Forage |
| Flight School | Cloud Cruise | 1 | Flair |
| Obstacle Course | Hay Hop | 1 | Dash |
| Relay Race | Baton Blitz | 2 | Flair |
| Tug of War | Rope Riot | 2 | Forage |

Baton Blitz uses both runners’ average ratings for each exchange. In both pair events, each bird receives the full XP and any medal. The farm receives coins and prestige once.

| Finish | Farm coins | Farm prestige | XP per chicken |
| --- | ---: | ---: | ---: |
| Gold | 24 | 5 | 4 |
| Silver | 14 | 3 | 3 |
| Bronze | 8 | 1 | 2 |
| Fourth | 0 | 0 | 1 |

At **6 XP in a skill**, a chicken earns a permanent **+1** in that skill. Each chicken can earn this bonus once per skill, alongside training. Progress carries into the next season. For example, [gold in Worm Rush](./design/olympic-gold.png) and [silver in Rope Riot](./design/olympic-silver.png) give Mabel 7 Forage XP, raising her Forage from 5 to 6. Open [her profile](./design/olympic-progress.png) to see medals and progress. The [season board](./design/olympic-season.png) records the farm’s results.

After the [ride home](#carried-home), **Scores and training** opens the scorecard. On its [medal card](./design/olympic-podium.png), green segments show the XP you brought into the event. Gold segments show what you just earned toward the bonus. The scorecard lists both Rope Riot matches and marks [tiebreaks](./design/olympic-tiebreak.png). **Next** opens the next event so you can choose your birds before spending Pep. Once all five are complete, **Season results** shows your farm’s medal tally, earnings and XP.

| Entering a career minigame | Medal podium and skill XP progress |
| --- | --- |
| ![Choosing an entrant for Worm Rush in the Chicken Olympics](./design/olympic-entry.png) | ![Chicken Olympics silver medal podium with skill XP progress](./design/olympic-podium.png) |

The original coaching events still award medals and prestige. Choose **Play** or **Watch** for coins and skill XP as well.

Select **All events** from any event screen to return to the board. It lists each event’s cost, saved checkpoint or final result alongside your season medal tally. Select a chicken or pair to preview the cost. Each striped orange segment is Pep you’ll spend. Green segments show what you’ll have left. An amber note warns you when an entry would cost a bird its whistle or make it tired for the league race.

The **Resume** medal in the yard counts unfinished events. Select it to return to a single entry or choose from several. If you lock the day-eight lineup with unfinished medal entries, [the reminder](./design/olympic-deadline.png) lets you jump to any remaining event. **Lock anyway** closes those entries for the season.

### Coaching the original events

[Watch and hear all five events](./design/olympics-in-motion.mp4). Once you make a call, use **Pause** or **½×** to study the move. Drag the gold slider to freeze a frame, or focus it and use the arrow keys. **Play** continues from that point and **Skip** goes to the next decision or result. The same controls work in replays. Reduced motion keeps the still views.

All five events, and the live minigames, play in [one field of ripe wheat](./design/olympic-field-before-after.png). Each course is mown into the crop and you look down on it, with the birds' long shadows stretching ahead of them. Your calls are mown circles below, and a better chance gets a wider circle.

Watch the worm move into a basket, a bird's shadow pull away from it as it climbs, or the whole rope slide past the marks. In the course and relay all four lanes stay in view, with your team nearest you.

Listen for the worm popping free, the flap at your chosen height, or a skid after a missed landing. On the course you can hear the difference between taking the stones and ploughing through mud. In the relay, the whistle follows your incoming runner and a dropped baton rattles before the handoff. In Tug of War a brace digs in, a steady pull creaks twice and a big heave lands in one beat.

**Chickens** controls the birds and field sounds, **Interface** controls the whistle and **Crowd** controls the spectators. The effects play offline and follow the replay speed. Pausing or dragging the timeline silences the action until you press **Play**.

Gold, silver and bronze earn 5, 3 and 1 prestige. Tied competitors share a place in the first four events. Tug of War has a deciding pull. The Clubhouse counts medals across all five events. Each event shows its own best score. Medal calls save before playback, so you can close the window or switch events and resume in the yard. **Free practice** leaves your career untouched and ends when you leave the event.

### Worm Wars

Each of the six rounds waits for one call. The [coaching screen](./design/worm-wars.png) shows the rivals’ plans, the worms each bird carries and its protected basket score. The chickens move on their own. Ratings use muddy ground, with skills fixed at entry.

![Worm Wars coaching screen showing rival plans and basket scores](./design/worm-wars.png)

| Call | When to use it |
| --- | --- |
| Dig | Find 2–4 points in your own patch. High Forage improves the yield. |
| Tug | Compete for the center worm. Gold is worth 5 and pink 4. Forage counts twice, Dash once. An unopposed tug always wins. |
| Steal | Chase the largest exposed load for up to 4 points. Dash helps thieves and Flair helps defenders. |
| Bank | Move your load to safety before raids hit. You can carry 8 points. Every 3 carried reduces speed and defense by 1. |

The last whistle banks all remaining loads. Open **Teams, rounds & replays** to review a past call. The podium shows how many raids you blocked, how much you lost to raids and how much the last whistle banked.

### Flight School

Pick a jumper for three attempts from progressively higher ramps. Dash adds takeoff speed and Flair adds lift and improves landings. Both ratings use dry conditions at entry. The longest marked jump wins.

1. Read the forecast and set the launch angle. A low arc helps in a headwind. A high arc can make the most of a tailwind. Choose **Steady** or use your one **Sprint** for extra speed at greater risk.
2. Select **Start run**. The chicken stops at the ramp while you read the actual wind, which can shift by 1 m/s. The [coaching screen](./design/flight-school.png) estimates each call’s clean distance and tumble risk.
3. Call **Early lift** for more height, **At the top** for a forward push or **Late flare** for a safer landing. The chicken flies on its own. A tumble cuts the measured distance by 25%.

![Flight School ramp launch and wind forecast coaching screen](./design/flight-school.png)

The red flag marks the best jump so far. Compare the wind at the ramp with the forecast before calling the flap. The podium highlights the timing of your longest jump. Open **Scorecard & replays** to study any bird’s run-up, launch, flap and landing. Watching or skipping a jump preserves the result.

### Obstacle Course

Coach the chicken in lane 1 through hay hurdles, a barrel weave, mud flats, a balance beam and a hoop sprint. All four birds start each section together. The clock pauses for your call at every checkpoint. The lowest total time across all five stages wins.

The [coaching screen](./design/obstacle-course.png) shows each tactic’s skill, clean time, stumble risk and effect on stamina. Choose a later stage on the course strip to see the range of stamina you could have when you reach it. For example, a bird with strong Forage can take the stepping stones across the mud and save stamina for the final sprint.

![Obstacle Course five-stage stamina coaching screen](./design/obstacle-course.png)

* Start with 2 stamina out of 3. The safe route restores one, the middle tactic keeps your stamina and the aggressive route spends one.
* Skills use neutral conditions at entry. A clean split can vary by 0.2 seconds. A stumble adds 2 seconds.
* Open **Teams, splits & replays** to compare the four tactics and times at each checkpoint. Replaying a stage leaves the standings unchanged.

### Relay Race

Choose two different runners for lane 1. The lead runs the bends on legs 1 and 3 using Flair. The anchor runs the straights on legs 2 and 4 using Dash. Use **Swap** to try the opposite order. Skills are fixed at entry. Each pair carries its lead or deficit into the next leg, and the fastest total wins.

1. Set the opening pace. A faster start can give you a lead, but it makes the first handoff harder.
2. Coach three exchanges. **Stop & pass** takes longer and guarantees a clean handoff. **Match stride** and **Flying pass** save time at the risk of a drop. The passer’s Flair and the receiver’s Forage help keep the baton safe. A slip or drop costs 1.8 seconds.
3. Use your whistle on one moving pass to lower the drop risk by up to 24 percentage points. Toggle the whistle on the [coaching screen](./design/relay-race.png) to compare the odds before and after the signal. **Stop & pass** saves the whistle for later.

![Relay Race baton exchange and whistle coaching screen](./design/relay-race.png)

The chickens run and pass the baton on their own. Open **Pairs, splits & replays** to see where each team gained or lost time. The Olympic relay and the league’s Relay Shield have separate entries and rewards.

### Tug of War

Choose two different birds for the blue side. The chickens pull the ribbon to the left on their own. Win the semifinal to compete for gold. A semifinal loss sends you to the bronze match.

Each match starts with the ribbon in the center and 2 grip out of 3. Pull the ribbon three marks to the blue line or lead after five pulls. A tie goes to one deciding pull. The [coaching screen](./design/tug-of-war.png) shows the rival’s likely calls, your chance to win the next pull and how much grip each call will leave you. Take as long as you like to decide.

![Tug of War grip and call matchup coaching screen](./design/tug-of-war.png)

| Call | Skill | Grip | Counters |
|---|---|---|---|
| Brace | Anchor’s Forage | Restore 1 | Big heave |
| Steady pull | Both birds’ average Flair | Keep | Brace |
| Big heave | Lead’s Dash | Spend 2 | Steady pull |

A winning heave or a winning brace against a heave moves the ribbon two marks. Other wins move it one. For example, if the rival has just spent its last grip on a heave, it can only brace or pull steadily. Check the forecast before spending your own grip.

Open **Bracket & replays** to compare the four pairs, see the winners and review individual pulls. Your best tournament goes by place, then the sum of the two finishing margins. A three-mark semifinal win and a one-mark final loss give you silver with two net marks.

## Daily Cup

Open Daily Cup for three fixtures on a shared UTC calendar. Your career stays exactly where you left it. Copy the result code to share the same decisions with a friend. They can replay it in their own copy of the game. The code carries the date and plays. Your saved league stays on your device.

## What multiplayer means here

In a career, one human runs a local league against 63 simulated farms. Each has persistent chickens, a wallet, training and auction choices, rivals and match history. Every day resolves 32 fixtures. Changing computers or opening a different site creates a separate league. Coop Carnival supports one to four simultaneous players on one device. Pass & Play supports two people taking turns. There are no online opponents, server accounts or network leaderboards. Only your commands advance the season.

Saves use IndexedDB with a local storage fallback. A warning appears when only the current session can be used. A confirmed lineup, result or auction is saved before the screen changes. Unsubmitted choices can be changed and are discarded on refresh. Export before clearing site data, switching origins or moving from a preview to Pages.

### Storytelling, audio, onboarding and career modes

- **One set of sizes and colors** (`game/pennants.css`): every screen takes its text size from `--t0` to `--t5` and its colors and spacing from the same list. No text is under 16 px on a computer. **Larger text** in Settings raises them all by a fifth through `--type`. This file also holds the yard, top bar, race planning and auction layouts.
- **Shared finish** (`game/finish.css`): one style for tabs, notes, fields, switches, unavailable buttons and empty boards. A new panel gets the look by using the same class names.
- **Storytelling** (`game/story.js`, `game/story.css`): open **Nest → Family tree** or any bird’s **Family tree** button. [The Roost](./design/family-tree.png) (`game/roost.js`, `game/roost.css`, `game/roost-art.js`) shows the family at night in the coop: grandparents on the top perch, parents below, your bird by the lamp and its chicks in the straw. Whoever has retired is asleep. Press a relative to see its own family. `game/lamplit.js` and `game/lamplit-art.js` fit this room, the training doorpost and the starters' tent to the cards on the page. High-stakes fixtures display a pre-match marquee banner (Day-8 Tier Finals, former-owner reunions, grudges, or 3+ win streaks). **The Daily Cluck** is printed as a front page by `game/press.js`: a photograph of the two birds in the lead story, your league's results with each race a press away, and your next race. It tracks Alumni Watch and includes a **Season Almanac** (MVP, biggest upset, record auction sale, top breeder). Use **Save card** on a bird profile to export a 540×760 PNG Champion Trading Card.
- **How a mini game begins and ends** is in `game/bout.js`: the name in the wheat, the flock, and the final scores. The playable games and the coached events both use it. `C.score.stage(piece, seconds)` plays the music for a part, from any point in it.
- **Audio and race feedback** use `game/score.js` for music and location tracks (with `hasAmbience()` and smooth `duck()` dips on big moments), `game/soundscape.js` for procedural details and event cues (skipping duplicate procedural ambient beds when recorded MP3 ambience is active), and `game/ambience.js` for a purely cosmetic 4-season weather cycle (Spring blossoms, Summer fireflies, Autumn leaves, Winter snow). Race banners and the yard cheer respect reduced motion.
- **Ceremonies & rival identity** (`game/ceremony.js`, `game/ceremony.css`): the season’s ending (an egg held to the light, then your best bird’s shadow on the barn wall, drawn by `game/finale.js` and `game/finale-art.js`), the Golden Egg family’s photograph (`game/photo.js` and `game/photo-art.js`), the auction by lantern light (drawn by `game/sale.js` and `game/sale-art.js`), 6 distinct pixel-art rival archetype badges with grounded banter quotes, and Daily Cluck dynasty headlines.
- **Strategic planning** (`game/planner-ui.js`, `game/planner-ui.css`): 3-day look ahead in the calendar, pure What-If Breeding Simulator in the Nest (`0→1→2→0` drill cycle without spending coins), Clubhouse Hall of Records, and contextual attention pips.
- **Async social, oval replays & hotkeys** (`game/social.js`, `game/social.css`, `game/hotkeys.js`, `game/a11y.js`): checksummed `CLB1` Champion Codes with deterministic zero-stakes Exhibition Spar, `CLR1` single-match replay codes, live 3D isometric **Watch on the oval** playback for both spars and imported replays, shareable `#/?seed=&mode=` challenge links, desktop power hotkeys (`1–5` flock, `b` Farm book, `d` Desk, `?` legend, `h`/`w`/`c` live coaching gates), and modal focus trapping with polite `aria-live` status announcements.
- **Commentary, Chronicle & Crown AI** (`game/commentary.js`, `game/chronicle.js`, `game/planner.js`): deterministic trait-aware heat commentary (quirks, builds, moods, all 15 breed signatures, dual collisions, Counter/rival signals), style-specific auction outbid banter, **Export Dynasty Book** print-friendly offline HTML keepsake in the Clubhouse, and tier-scaled County/Crown rival signals (`C.aiSignal`: `Focus`, `Sprint`, `Counter`, `Signature`; Backyard/Market stay `0`).
- **Onboarding & recipe tracking** (`game/guide.js`, `game/guide.css`): collapsible, dismissible Season-1 Day 1–8 coach banner, one-time Season-3 and advanced-breed milestones, and a pinned breed target tracker in **Farm book → Types** that highlights needed drill skills during training and matching auction **Egg mates**.
- **First lessons** (`game/lessons.js`, `game/lessons.css`): `follow` and `step` decide what the rooster says from the career, and run without a browser. The rest of the file finds the thing he means, on the page, on the map or in a pop-up, then lights it and stands him where he covers least. His place in the lessons is kept with the settings, never in a career.
- **Career modes & customization** (`game/modes.js`, `game/modes.css`): choose among four starting presets when creating a new farm — **Founding Farm** (`standard`), **Struggling Coop** (`struggling`), **Breeder’s Ironman** (`ironman`, fixed-price Hatchery closed), and **Crown Survival** (`crown`). Pick an 8-color team scarf in farm rename, toggle **Fast graphics** in Settings to cap portrait render resolution at 128 px, view deterministic **Daily Cup** theme headers, and display a pinned Hall of Fame legend badge in the pasture.

## Play with a controller

Connect a controller and press any button. A gold frame shows where you are, and the pictures on the buttons match your controller: Xbox, PlayStation, Nintendo or Steam Deck. Move the mouse or press a key to go back.

| Button | What it does |
|---|---|
| D-pad or left stick | Move the frame |
| A | Press, or hold on a button that says so |
| B | Back or close |
| Menu, View | Menu or pause, and map |
| LB and RB | Change tab, or bird on the farm |
| LT and RT | Zoom the map, or turn a page |
| Right stick | Scroll, move the map or turn a bird |

Names, codes and numbers have their own on-screen keyboard. If the controller loses its connection, the race pauses. [controller.js](./game/controller.js) reads the buttons of the page itself, so a new screen needs no extra code as long as its choices are real buttons.

With only a keyboard, **Enter** presses the main button of a screen when nothing else is selected.

## Windows version

[desktop/](./desktop/README.md) wraps the packaged game as a Windows app. It opens full screen, works offline and keeps farms as files that Steam Cloud can copy. **Careers → Import a career** lists farms exported from the browser version. The [Steam page](./design/store/STEAM.md) has the store text, pictures, trailer, achievements and AI disclosure.

## Static hosting

Extract [the Pages ZIP](./Chicken-League-Pages.zip) into the publishing directory for GitHub Pages. Its root contains `index.html`, `.nojekyll`, `manifest.webmanifest`, `sw.js`, `game/` and the runtime subset of `assets/`. All paths are relative. The source also works directly from disk.

On HTTPS or localhost the packaged game caches the core files for offline play. The farm at noon is always stored, and the other hours are kept as you reach them. Use **Settings → More → Save the farm for offline play** while online to store every hour and all 99 sounds. Let the download finish before disconnecting. Close all open game tabs to activate an installed update. Each hosted path has its own versioned cache. Saves belong to the browser origin.

Rebuild the archive from the project root with `python design/build-pages.py`. The script produces a deterministic ZIP, adds the manifest and service worker registration only to the packaged HTML, versions assets and checks local paths. The [CI workflow](./.github/workflows/ci-pages.yml) checks syntax, rules, simulations, packaging, browser play and offline upgrades on pushes and pull requests to `main` and `master`. It does not publish the site.

The packager combines the deferred scripts in page order and preserves the stylesheet order. The sound bank loads on the first interaction. The [lossless terrain](./design/county-lossless.webp) ships only when it matches the recorded source and WebP hashes. A new terrain export automatically uses the current PNG, and the build prints a reminder to remake the lossless copy. Enable gzip or Brotli for HTML, CSS and JavaScript when configuring a static server.

## Procedural pixel art

The opening uses the same 3D chicken, building and trophy models as the game. On the [title screen](./design/title-preview.mp4), the name is sawn through the doors of a barn and the morning sun shines in through the letters. The film’s rooster, chick, hen and dragon wait inside with the Golden Egg. [opening-title.js](./game/opening-title.js) follows each pixel’s light back through the letters to find the beams, the haze and the bright shapes on the floor. It works between frames, a few milliseconds at a time. During the film it lights the barn while the last shots play. After a skip, the letters show first and the barn comes up around them. Reduced motion keeps the barn still and the doors shut. Both preview videos stay outside the release. Regenerate them and the title image with `node design/export-opening.cjs` using Playwright, Chromium and FFmpeg.

[League Square](./game/league-art.js) and the other [village models](./game/village.js) share the farm’s 3D primitives, camera, light, materials and chicken scale. [The county model](./game/county-model.js) combines all seven places, farmland, roads, bridges, river and shore in one 3D scene. The [camera](./game/county.js) draws the visible area of a 3360 × 2080 pixel terrain image. Live layers draw the flock, visitors, windmill, purchases, course obstacles and scoreboard. The browser can regenerate missing terrain from the model.

The [seven location previews](./design/landmark-closeups.png) show how the main landmarks stand out when you visit them. The camera leaves room above the clock tower and medal flags, with the visiting birds and signs below. Zoom out to the [county overview](./design/county-preview.png) and the seven models grow again around the same ground pivots. Select the Golden Egg on the Racetrack to open the race board.

[daylight.js](./game/daylight.js) holds the light of each hour: the direction and color of the sun, the lamps, the mist, the rain and the puddles. The farm at noon is `assets/county.png`. The other hours are drawn ahead as `assets/county-dawn.webp` and so on, together with their roofs and islets. After changing the scenery or the light, run `node design/export-hours.cjs` as well, or name the hours you need, such as `node design/export-hours.cjs dusk rain`. It needs FFmpeg. If a picture is missing, the farm falls back to noon. [venues.js](./game/venues.js) models the four race tracks, and the minigames take their sky, fields and light from it too.

The close-up models are part of `assets/county.png`. Each tile in `assets/landmarks.png` contains the differences for the overview, including cast shadows. Run `node design/export-county.cjs --landmarks` for a change limited to the overview. If the close-up scale changes, rebuild the full county.

[seaside.js](./game/seaside.js) paints the sea, beaches, boats, lighthouse and small islands. [county-life.js](./game/county-life.js) moves everything that travels across the map, using only the scene clock. The exporter also writes `assets/isles.png` for the distant islets and `assets/cover.png`, two masks taken from the depth buffer. They let travellers pass behind trees and bridge rails and keep waves off rocks and hulls. Reduced motion shows the still island.

[studio.js](./game/studio.js) makes birds, boats, waves, windmill sails, portraits and racecourses in two background workers, so the game keeps moving while they are drawn. The workers run the same art modules as the page and make the same pictures. Large painted sheets are decoded in the background and handed to the graphics card in strips. Reduced motion, manual test clocks and pages opened straight from disk draw everything on the page itself.

The racetrack and Rivals terrace use the same articulated chickens as the yard. The map keeps a still crowd for reduced motion. A 40-frame sheet adds the moving birds and their shadows, with the seats, railings and canopies included in the depth calculation.

After changing static scenery or spectator poses, run `node design/export-county.cjs` with Playwright and Chromium installed, then `python design/build-pages.py`. The exporter uses FFmpeg for lossless PNG compression when available. The terrain, landmarks, islets, masks, spectator sheet and matching scripts share a version in the archive.

[The yard](./design/yard-preview.png) and [race](./design/race-preview.png) are rendered locally. [pixels.js](./game/pixels.js) builds a jointed 3D bird from its inherited appearance, team scarf and pose. [sdf.js](./game/sdf.js) ray marches its signed distance fields in JavaScript, shades visible surfaces and outputs a pixel grid. The [profile viewer](./game/model-view.js) uses the same model as the yard, career races and Daily Cup. No model files, external art service or 3D engine are required. 

[Watch the camera sweep](./design/world-sweep.gif) to see the farm and racetrack from changing angles. [pasture.js](./game/pasture.js) and [landscape.js](./game/landscape.js) build the two 3D environments using [world.js](./game/world.js) and [models.js](./game/models.js). The [21 course props](./game/obstacles.js) share the same ray marcher. The world camera moves freely at a fixed isometric angle. Race playback frames the oval automatically. The browser caches the scenery and updates moving models separately. [yard.js](./game/yard.js) handles movement on a separate clock. The art has no effect on match rolls. The [minimap and yard tools](./game/items.js) use miniature 3D models. The [interface renderer](./game/interface.js) builds wood grain, parchment, brass edging, coins and dropdown arrows on a pixel grid. It runs separately from the career simulation. Profile backgrounds use a miniature paddock. The auction stalls, trophy shelf and nest use the same renderer as the minimap.

[Utility icons](./game/icons.js) and skill symbols use original pixel drawings. The game groups adjacent pixels into short horizontal runs and displays them as crisp SVG shapes. Team crests are composed separately in SVG. The loading and browser icon is a fixed pixel export of a rendered hen.

[Coop and Coop Text](./design/coop-font.py) turn original glyph grids into local WOFF2 fonts. The display face handles headings. Two weights of Coop Text cover labels, tables, descriptions, replay codes and inputs. Digits in the text face share a common width, and both weights use the same spacing. Names with characters outside the included set use the browser’s fallback font. To regenerate the fonts, run `python design/coop-font.py` with FontTools and Brotli installed.

To rebuild the optional [sprite review pack](./assets/npcs/league-chicken/), run `node design/export-flock.cjs` with Playwright and Chromium installed. The exporter uses the local character validator if available. Set `CTL_ART_VALIDATOR` to its Python script path to override the default. The game requires neither the exported frames nor the validator. Run `node design/export-turntable.cjs`, `node design/export-world.cjs` or `node design/export-race.cjs` with the same tools and FFmpeg on PATH to regenerate the chicken turntable, world camera sweep or race preview.

## Tests

**Light, after a change:** one to two minutes. It checks the rules, plays a first season, saves and restores it, and opens every screen. Add part of a test's name to include the tests for what you changed.

```sh
node tests/run.cjs
node tests/run.cjs light tug relay
```

**Full, before a release:** every test, on a copy of the project and a package built from it. The Windows version has its own test, because it needs a build first.

```sh
node tests/run.cjs full
```

[run.cjs](./tests/run.cjs) starts its own preview. On Windows it keeps the whole run within 8 processors (light) or 16 (full), so it takes longer when the PC is busy. Browsers draw on the graphics card, except in tests that compare pixels. A test that fails among others gets one more try by itself, and both results are shown.

### One test at a time

`node tests/run.cjs only tug` runs the tests with "tug" in their name, and `only tug-coach.cjs` just that one. Add `--engine=firefox` or `--engine=webkit` for another browser. For another window size, run a test yourself. The rules checks use Node.js. The browser checks require Playwright and its matching browsers as development tools. Pass the URL of a local static preview, including its project subpath, in place of the example URL.

```sh
node design/league-checks.mjs
node tests/traits.cjs
node tests/pull.cjs
node tests/coaching.cjs
node tests/championship.cjs
node tests/journey.cjs
node tests/scouting.cjs
node tests/circuit.cjs
node tests/duel.cjs
node tests/carnival.cjs
node tests/medals.cjs
node tests/homecoming.cjs
node tests/alumni-history.cjs
node tests/scorecard.cjs
node tests/league-motion.cjs
node tests/save-recovery.cjs
python -m zipfile -e Chicken-League-Pages.zip scratch/preview/project-chicken-game
node tests/offline-browser.cjs scratch/preview/project-chicken-game --smoke
# Measure cold starts against a gzip-enabled preview of the extracted build.
node tests/startup.cjs http://127.0.0.1:8563/project-chicken-game/ 3 --budget
node tests/turn-performance.cjs http://127.0.0.1:8563/project-chicken-game/ --budget
node tests/pull-browser.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/quick-browser.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 1366 900 motion
node tests/carnival-browser.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 390 844 calm
node tests/carnival-realtime.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/medals-browser.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 1366 900 motion
node tests/medals-realtime.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/olympic-handoff.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 1366 900
node tests/olympic-handoff.cjs http://127.0.0.1:8563/project-chicken-game/ webkit 390 844
node tests/postcards-browser.cjs http://127.0.0.1:8563/project-chicken-game/ webkit 390 844
node tests/circuit-browser.cjs http://127.0.0.1:8563/project-chicken-game/ webkit 390 844 calm full
node tests/scouting-browser.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 2560 1600
node tests/recovery-browser.cjs http://127.0.0.1:8563/project-chicken-game/ webkit 390
node tests/phone-sites.cjs http://127.0.0.1:8563/project-chicken-game/ webkit
node tests/scorecard-browser.cjs http://127.0.0.1:8563/project-chicken-game/ chromium
node tests/barn-race.cjs http://127.0.0.1:8563/project-chicken-game/ chromium
node tests/long-day.cjs http://127.0.0.1:8563/project-chicken-game/ chromium
node tests/loop.cjs 500
node tests/transactions.cjs
node tests/homestead.cjs
node tests/olympics.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 1366
node tests/olympics.cjs http://127.0.0.1:8563/project-chicken-game/ webkit 390
node tests/olympic-playback.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 1366
node tests/olympic-playback.cjs http://127.0.0.1:8563/project-chicken-game/ webkit 390
node tests/olympic-mix.cjs
node tests/olympic-audio.cjs http://127.0.0.1:8563/project-chicken-game/ chromium
node tests/worms.cjs
node tests/worm-coach.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 1366
node tests/worm-coach.cjs http://127.0.0.1:8563/project-chicken-game/ webkit 390 calm
node tests/flight.cjs
node tests/flight-coach.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 1366
node tests/flight-coach.cjs http://127.0.0.1:8563/project-chicken-game/ webkit 390 calm
node tests/obstacles.cjs
node tests/obstacle-coach.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 1366
node tests/obstacle-coach.cjs http://127.0.0.1:8563/project-chicken-game/ webkit 390 calm
node tests/relay-race.cjs
node tests/relay-coach.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 1366
node tests/relay-coach.cjs http://127.0.0.1:8563/project-chicken-game/ webkit 390 calm
node tests/tug-of-war.cjs
node tests/tug-coach.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 1366
node tests/tug-coach.cjs http://127.0.0.1:8563/project-chicken-game/ webkit 390 calm
node tests/investments.cjs
node tests/season-desk.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 390
node tests/compact.cjs http://127.0.0.1:8563/project-chicken-game/ chromium
node tests/matchday-polish.cjs http://127.0.0.1:8563/project-chicken-game/ chromium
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
node tests/review-regressions.cjs
node tests/record-keeping.cjs
node tests/later-seasons.cjs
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
node tests/lessons.cjs
node tests/lessons-browser.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/hud.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/county.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/map-roads.cjs
node tests/presses.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/grounds.cjs http://127.0.0.1:8563/project-chicken-game/ chromium
node tests/grounds.cjs http://127.0.0.1:8563/project-chicken-game/ webkit
node tests/grounds-sound.cjs http://127.0.0.1:8563/project-chicken-game/ chromium
node tests/grounds-sound.cjs http://127.0.0.1:8563/project-chicken-game/ webkit
node tests/locations.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/season-podium.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/sale.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/start-line.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/egg-rise.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/long-table.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/carried.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/mini-endings.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/mini-weight.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/trophy-cabinet.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/front-page.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/family-photo.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/nest-boxes.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/roost.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/lamplit.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/side-modes.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/small-screens.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/whole-league.cjs
node tests/controller.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/controller-tour.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/desktop.cjs
node tests/league.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/track.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/studio.cjs http://127.0.0.1:8563/project-chicken-game/ chromium
node tests/studio.cjs http://127.0.0.1:8563/project-chicken-game/ webkit
node tests/features.cjs http://127.0.0.1:8563/project-chicken-game/
node tests/repro.cjs http://127.0.0.1:8563/project-chicken-game/
```

See the [current balance report](./design/auction-balance.md), [design audit](./AUDIT.md) and [automated test results](./tests/RESULTS.md) for the balance run, implementation choices and remaining work.
