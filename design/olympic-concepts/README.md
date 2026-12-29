# Chicken Olympics concepts

Three ideas for the five Olympic events. **The Mown Field was picked and is now in the game**: see [before and after](../olympic-field-before-after.png). The pictures here are the drawings it was chosen from, and the text below describes the game as it was then. The other two are kept for reference.

Today every event plays in about a third of a pop-up window over a dimmed farm. The birds are small, and most of the window is cards of numbers.

![Today: Tug of War and Flight School](./today.png)

![All three side by side](./compare.png)

| | Idea | Why it could work | What to weigh |
| --- | --- | --- | --- |
| [1. The Mown Field](./1-the-mown-field.png) | You look down on one field of ripe wheat with the events cut into it. The birds are small and their long shadows compete. The wider a mown circle, the better your chance. | It carries on from Big Shadows and On the Line, and all five events can share one field. | You see the birds from above, so their faces are hard to read. |
| [2. Under the Turf](./2-under-the-turf.png) | The ground is cut open. The match is on top in daylight, and moles watch by lamplight below. Each call is a burrow, and a roomier burrow is a better chance. | The clearest at a glance, with the biggest faces. The choices get a place of their own, and the tall layout should suit phones. | The match itself is still seen side-on, as it is today. The moles are new characters to animate. |
| [3. From the Tractor Seat](./3-from-the-tractor-seat.png) | It is dusk, and every farm has parked round the field with its lamps on. You look over your own bonnet, and the dials are your calls. | The most dramatic light, and the odds read like real gauges. | You mostly see your own birds from behind, the dashboard takes up to a quarter of the screen, and each event needs its own view. |

**Recommendation: Under the Turf.** It is the easiest to read, it feels the most like a farm fair, and it is the best fit for the other three events.

## How the other events would look

These three are not drawn yet.

| | The Mown Field | Under the Turf | From the Tractor Seat |
| --- | --- | --- | --- |
| Worm Wars | Four small clearings round the golden worm | You see the worms move below before the birds do | Lamps pick out the worms in the dark |
| Obstacle Course | A winding path cut through the wheat | Moles dig the mud and prop up the beam | The birds jump toward your bonnet |
| Relay Race | One long loop with a gap at each handoff | A mole runs each leg below with a tiny baton | The lamps light one leg at a time |

## What the pictures show

- **Tug of War:** the first pull of a real practice semifinal. Mabel and Barnaby face Porridge and Toffee of Last Kernel Yard. The odds, the grip and the rivals' 60% chance of bracing are the game's own. The rivals brace, and a steady pull beats that by one mark.
- **Flight School:** the first jump after a sprint, with a 1 m/s tailwind. Flapping at the top aims for about 16 m with a 42% risk. Mabel is 9.6 m along.

The rivals' other likely calls, the event guides, and the pause and slow buttons are left out here. They would still need a place.

Only the wide layout is drawn. Phones held upright need their own.

## Draw them again

```
node source/page.cjs field.js OUT
node source/page.cjs turf.js OUT
node source/page.cjs tractor.js OUT
node source/boards.cjs OUT .
```

`OUT` is any empty folder. The scenes use the drawing kits in `race-day-concepts` and `season-finale-concepts`.
