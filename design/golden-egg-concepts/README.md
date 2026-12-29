# Road to the Golden Egg concepts

Three ideas for the screen that shows how far your farm has come. **Egg Rise was picked and is now in the game**: see [before and after](../golden-egg-before-after.png). The pictures here are the drawings it was chosen from, and the text below describes the game as it was then. The other two are kept for reference.

Today it's a pop-up with a small flat picture of a road, five buttons, a card and a list of more cards. The Golden Egg, the thing the whole game is about, is less than 30 pixels wide.

![Today, on a computer and a phone](./today.png)

![All three side by side](./compare.png)

| | Idea | Why it could work | What to weigh |
| --- | --- | --- | --- |
| [1. Egg Rise](./1-egg-rise.png) | The Golden Egg is the sun. Each step you finish opens a sunflower, lifts the egg and brings the light closer to you. | It reads at a glance, and it follows on from the First Light title. The sky changes with your career, so the screen looks different each time you move up. | It's the least funny of the three. The badges stay behind a button. |
| [2. Queen of the Roost](./2-queen-of-the-roost.png) | The reigning champion is asleep on the egg at the top of the henhouse ladder. The higher you climb, the more she worries and the more of the egg you see. | It has the most character, and it gives you a rival to beat. The 12 nest boxes show your badges. | It's another dark barn. She needs a new pose for every step. |
| [3. The County Quilt](./3-the-county-quilt.png) | Your whole career is one quilt. Finished patches are bright cloth, and the rest are plain with the picture chalked on. | The only one that shows all five steps, 12 badges and six extra goals together. It could replace all three tabs. | It has the most to take in, and a new farm's quilt is mostly plain. The small patches would be hard to tap on a phone. |

**Recommendation: Egg Rise.** It's the clearest, it makes the Golden Egg feel like the biggest thing in the county, and it fits the light and long shadows already in the title, the races and the finale.

## What the pictures show

- **A new farm** and **Season 3** use real numbers. The first is day 1 of a new farm. The second is the sample career `Podium4` on day 5 of season 3: first in Market B, with two steps, five badges and one extra goal done.
- **You win it** is an example, because no sample career has won the Golden Egg yet. Honey, season 9 and its badge counts are made up for the picture.
- The buttons, colours and type are the game's own.

## How the open questions were settled

- **Next steps.** The main suggestion is the card in the middle. The other two sit on either side of it, or below it on a phone.
- **Dropping back a league.** If you're sent down from Crown, its flower half closes and its label reads "Climb back".
- **Phones.** The egg is above, the flowers below it and the suggestions at the bottom.

## Draw them again

```
node source/page.cjs rise.js OUT
node source/page.cjs roost.js OUT
node source/page.cjs quilt.js OUT
node source/boards.cjs OUT .
```

`OUT` is any folder for the single pictures. Playwright has to be installed. `source` isn't part of the game or its build.
