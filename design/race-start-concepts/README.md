# Race start concepts

Three ideas for the moment just before a race. **On the Line was picked and is now in the game**: see [before and after](../race-start-before-after.png). The pictures here are the drawings it was built from.

Before, you planned over a dimmed map, with your bird as a thumbnail on a white card. Then the screen cut to two huge birds somewhere you hadn't seen yet.

![Today: planning, then the first frame of the race](./today.png)

![All three side by side](./compare.png)

| | Idea | Why it could work | What to weigh |
| --- | --- | --- | --- |
| [1. On the Line](./1-on-the-line.png) | You plan at the start line. Each heat is a sheet on the washing line with both birds' shadows on it. The bigger shadow has the higher score, and the hem shows your odds. | There is no cut. The birds stand where the race begins, and their shadows are the ones that race. | Washing belongs to the Backyard league. The other three tracks need their own cloth, such as shop awnings or stadium banners. |
| [2. Three Doors](./2-three-doors.png) | You wait inside the dark barn. Each heat has a pair of doors, and the wider they stand open, the better your chance. | The odds are the easiest to read here. It matches the First Light title and would suit all four tracks. | It is another dark barn, you see the birds from behind, and the place still changes when the race starts. |
| [3. The Corncob Cup](./3-the-corncob-cup.png) | Mabel and Kipper face off over a toy track on a hay bale. Corncobs in their scarves show who is ahead. | The funniest, with the biggest faces. | The odds are the hardest to read. It needs the most new drawing, and the place still changes. |

**Recommendation: On the Line.** It is the only one that removes the cut, and it leads straight into Big Shadows.

## What the pictures show

One real race, played by the game's own rules: Mabel against Kipper in the Cider Cup, on day 1. She leads both Dash heats 7 to 4 and trails in Flair, 3 to 7. Whistling in heat 2 makes that 9 to 7, and the race goes from "Even race" to "Good shot".

The buttons, words and numbers match today's planning screen, and the heat labels keep the pennant style. In all three you tap the heat itself to whistle, instead of a button on each card.

Only the wide layout is drawn. A phone held upright needs its own, and idea 1 would be the tightest fit because three sheets share the width.

## Draw them again

```
node source/page.cjs line.js OUT
node source/page.cjs doors.js OUT
node source/page.cjs cob.js OUT
node source/boards.cjs OUT .
```

`OUT` is any empty folder. The scenes use the drawing kits in `race-day-concepts` and `season-finale-concepts`.
