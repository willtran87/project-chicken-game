# Bigger wins and fuller races: concepts

Three ideas for winning a mini game, and two for putting more birds in a race. None of these is a new mini game. **Carried Home and The Whole League were picked and are now in the game**: see before and after for [the wins](../mini-game-wins-before-after.png) and [the race](../fuller-races-before-after.png). The pictures here are the drawings they were chosen from, and the text below describes the game as it was then. The others are kept for reference.

Today, winning gold gets you a small card with a thumbnail and a table. A league race is two birds on a track with room for a crowd.

![Today](./today.png)

## Winning a mini game

![All three side by side](./compare-wins.png)

| | Idea | Why it could work | What to weigh |
| --- | --- | --- | --- |
| [1. Struck in Gold](./1-struck-in-gold.png) | Your medal is struck at the forge. The metal glows white, and its colour as it cools tells you where you came. | You don't know the result until the metal cools, so there's something to wait for. Every medal has your own bird on it. It works for every mini game, not only the Olympics, and it suits the dark barn and warm light you've already picked. | It moves indoors, away from the field where you've just played. |
| [2. Cut into the Field](./2-cut-into-the-field.png) | The whole wheat field is cut into a picture of the winner. | It follows straight on from the Mown Field, and nothing else is this big. | It only fits the Olympics. Pale stubble shows less of a bird's colour and breed than the other two. |
| [3. Carried Home](./3-carried-home.png) | The birds you beat carry you home at sunset. Come second and you do the carrying. | It's the warmest and funniest, and it shows the birds you beat. | It's a third sunset, after the auction and the Long Table. The result is plain at once, so there's less to wait for. |

**Recommendation: Struck in Gold.** It's the only one that makes you wait for the result, and the only one that works for every mini game.

## More birds in a race

![Side by side](./compare-races.png)

| | Idea | Why it could work | What to weigh |
| --- | --- | --- | --- |
| [A. The Whole League](./4-the-whole-league.png) | All eight farms in your league run together. | They already race the same course on the same day, and the game already works out all four results. It only shows you yours. Rules, odds, saves and replays stay as they are. | You still win by beating one rival, so you could win your race and cross the line fifth. |
| [B. Four to a Race](./5-four-to-a-race.png) | Four farms race at once and every place scores points. | It's a real four-way race, and second place is worth fighting for. A seven-day season fits it exactly: every farm would meet every other farm three times. | It changes the main rules of the game. Odds, whistles, coaching, scouting, the standings and rival farms would all need reworking and rebalancing, and careers in progress would need to finish on the old rules. |

**Recommendation: The Whole League first.** It fixes the empty track without changing how anyone plays. Four to a Race would need the same drawing work, so it could still come later.

## What the pictures show

- The medal is a real result: Mabel's gold in Worm Rush, with 1,206 points to Tilly's 1,189, in the career `County-v4zq843an`.
- The race is a real league day from the sample career `Podium4`, season 3, day 5. All eight birds and the scores in A are the game's own, drawn on the real track. The other six birds were placed by hand.
- The points in B are made up, because those rules don't exist yet.

## To settle before building

- **Phones.** Eight birds fit on an upright phone, but the other three scores don't fit in one row yet.
- **Races with only two farms.** The Daily Cup, Pass & Play and Mabel's Return have no other races that day. They could stay as two birds, or guest birds could run alongside.
- **Losing.** Each win idea needs a version for silver, bronze and fourth.
- **Speed.** Eight running birds are more to draw than two, so this has to be measured on a phone-sized screen first.

## Draw them again

```
node source/page.cjs struck.js OUT
node source/page.cjs cut.js OUT
node source/page.cjs carried.js OUT
node source/boards.cjs OUT .
```

`OUT` is any folder for the single pictures. The race pictures come from `source/race.cjs`, run against a copy of the game with `source/race-prototype.patch` applied. `boards.cjs` also needs the race pictures and the two pictures of today's screens in `OUT`. Playwright has to be installed. `source` isn't part of the game or its build.
