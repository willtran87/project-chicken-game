# Auction concepts

**Built: 1, Last Lantern Lit.** It's now how every auction you take part in ends. [Before and after](../auction-before-after.png). The other two are kept for reference.

Three ideas for the moment an auction ends. It was a small cream pop-up with two lines of text. It had no bird or crowd, and it listed the buyer and price while the call was still "Going once…".

![All three side by side](./compare.png)

| | Idea | Why it could work | What to weigh |
| --- | --- | --- | --- |
| [1. Last Lantern Lit](./1-last-lantern-lit.png) | Every bidder brings a lantern. The price climbs, and each farm blows theirs out when it passes their limit. The last one lit wins. | It is how the auction really works, so you see who wanted the bird and why you paid what you did. It belongs with the First Light title and the lamp-lit season finale. | It is another dark scene. |
| [2. Tip the Plank](./2-tip-the-plank.png) | You and the closest rival pile grain on a seesaw with the bird in the middle. The last sack tips him to the winner. | The funniest and brightest, and the most like a contest. | Only two farms fit. It needs the most animation. |
| [3. Who Lifts the Lid](./3-who-lifts-the-lid.png) | You wait inside the crate with the bird. Eyes come to the gap, then somebody opens it. | The best surprise, and the most feeling when your own bird is sold. | You see the bird from behind, and the price has the least to do with the picture. |

**Recommendation: Last Lantern Lit.**

## What the pictures show

One real lot, played by the game's own rules: Baxter, a white rooster who opens at 100. Ten other farms bid between 120 and 150. If you go up to 255, you win him for 155, one step above the runner-up. If you stop at 135, Tin Horn Flyers take him for 150.

The three moments are the bidding, a win and being outbid. The lantern idea covers the rest like this:

- **You sell a bird.** Yours stands on the bale, and the last farm lit takes them home. The title gives the buyer and what you were paid.
- **Nobody bids.** The tent stays dark. Then you light a lantern, and your bird is back beside you.
- **Two lots in one day.** They play one after the other, your own bird first. Skip goes straight to the results.

The results screen already lists the top three bids for each bird. Lanterns also show when the lower bidders dropped out, but only after bidding has closed.

Ten farms fit around the ring, and six on a phone held upright. When more than that bid, the ones who went highest get the places. Farm names appear once four or fewer are left.

## Draw them again

```
node source/page.cjs lanterns.js OUT
node source/page.cjs seesaw.js OUT
node source/page.cjs crate.js OUT
node source/boards.cjs OUT .
```

`OUT` is any empty folder. The scenes use the drawing kits in `race-day-concepts` and `season-finale-concepts`.
