# League standings concepts

Three ideas for how the league table looks in League Square. It's the same table with the same rules, and none of this is a new game to play. These are drawings only, and nothing here is in the game yet.

Today it's a panel of small text beside the square. It tells you everything, but you don't see any of the eight birds you're up against, and "Ranked by" repeats under every farm.

![Today, on a computer and a phone](./today.png)

![All three side by side](./compare.png)

| | Idea | Why it could work | What to weigh |
| --- | --- | --- | --- |
| [1. The Long Table](./1-the-long-table.png) | The league table is a real table. The whole league sits down to supper in order, with a pie on your plate for every win. | It's the funniest, and it's the only one with room for the prize money too. The top two get grand chairs and the bottom two can barely see over the edge. | It's another evening scene, like the auction. The pies are small, so you still read the numbers for exact scores. |
| [2. Make Hay](./2-make-hay.png) | Every win puts another bale under your bird. | You see the gaps between farms at once, and your stack grows all season. It's also the brightest. | Farms with the same number of wins look level, so you need the heats to tell them apart. It's the least surprising idea. |
| [3. Two Seats on the Wagon](./3-two-seats-on-the-wagon.png) | The wagon to County has two seats. The middle four walk behind, and the bottom two are stuck in a puddle by the Backyard sign. | It makes going up and going down the clearest. | The picture doesn't show how many wins anyone has. Crown has nowhere higher to go and Backyard has nowhere lower, so each needs its own version. |

**Recommendation: The Long Table.** It fits the most facts and has the most character, and a league table that's really a table suits this game.

## What the pictures show

- Both days are real, from the sample career `Podium4` in season 3: day 5, and after the last race on day 7. Names, places, wins, losses, heats and prizes are all the game's own.
- Each farm is shown by the first bird in its flock, in its own colours.

## To settle before building one

- **Phones.** Eight farms won't fit across an upright phone. The Long Table would run up the screen instead, with one farm to a row. That hasn't been drawn yet.
- **The other lists.** Richest farms and Most prestige rank all 64 farms, so they would stay as plain lists.
- **Ties.** "Ranked by" isn't in the pictures. It could show when you pick a farm.

## Draw them again

```
node source/page.cjs table.js OUT
node source/page.cjs hay.js OUT
node source/page.cjs wagon.js OUT
node source/boards.cjs OUT .
```

`OUT` is any folder for the single pictures. Playwright has to be installed. `source` isn't part of the game or its build.
