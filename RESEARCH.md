# One more fence

## What UnbelievaBoat’s chicken game can teach us

**Game research and concept brief · December 2026**

A chicken gets better at winning every time it survives. That is the hook. The more capable the chicken becomes, the more its owner has to lose. The surprising part is how rarely the player gets to experience that tension. Under the documented defaults, **74.5% of new chickens fail before their second win**.

**Prototype One More Fence first.** A chicken steals vegetables from a prize garden. Each fence is a chance to go home with the loot or risk it for a bigger haul. If she gets caught, the hole she tore in the fence stays open for someone else. The next player can see who made it and exactly how much it helps. A bad run can become the first half of a good story.

[Explore the odds and test the fence decisions in the companion calculator](./chicken-lab.html)

### What to make, depending on the audience

| Working title | The decision a player will talk about | Format | Main uncertainty |
|---|---|---|---|
| **One More Fence** | Do I take 10 carrots home, or trust the hole Mabel left? | Solo or asynchronous, 15–40 seconds | Does the handoff matter after the joke wears off? |
| **The Last Dozen** | Does everyone else think the hotel is the best customer too? | Secret orders, 3–8 players | Will quiet groups have enough rivals? |
| **Quit While You’re a Hen** | Retire the star and teach her trick, or let her attempt one last stunt? | Solo career and asynchronous rivalry, 3–6 minutes | Can a loss feel fair when a career ends? |
| **Night Shift at Henhouse 9** | Do I warm my rare egg or spend our last fuel getting a teammate home? | Co-op, 2–4 players, 8–12 minutes | Can one player dictate every move? |
| **The Incredible Reappearing Hen** | Put the real star on stage or dye a double and hope the inspector misses her limp? | Single-player management comedy, 20–30 minutes | Will the audience learn to spot a fake? |
| **Secondhand Hens** | Is that blue ribbon evidence of talent or just a lucky bird? | Negotiation game, 4–6 players, 10 minutes | Will anyone buy once the worst birds hit the market? |

These are original proposals and working titles. The timings are targets for prototypes. I assumed fictional currency, free entry and no cash-out. Discord is a useful starting audience, and the longer concepts could stand alone.

## 1 · How the reference game works

[UnbelievaBoat](https://unbelievaboat.com/) lets Discord communities run their own economy. Members build a cash balance through chat, jobs and other activities. They can bank funds, buy items or roles, and compare balances on a leaderboard. A chicken sits at the intersection of three systems. The shop sells it, the inventory remembers it and the game puts earned cash at risk.

| Step | Documented behavior | What the player decides |
|---|---|---|
| Set up | A server manager creates a store item with “chicken” in the name and sets its price. Chickens go into inventory and cannot be used like consumables, resold or sold back. [Store guide](https://faq.unbelievaboat.com/dashboard/store/) | Is entry affordable in this server’s economy? |
| Acquire | Use `/item buy chicken` or `!buy chicken`. The fight command can select a chicken item if several types are owned. The guide gives them the same initial strength. [Chicken guide](https://faq.unbelievaboat.com/games/chicken-fight/) | Which bird will represent me? A premium name alone gives no documented odds advantage. |
| Play | Use `/cockfight <bet> [item]` or `!chicken-fight <bet>`. The wager comes from cash. The games guide permits a number, `half` or `all`. [Betting rules](https://faq.unbelievaboat.com/games/overview/) | How much cash should I expose? There is no opponent-selection step in the documented chicken flow. |
| Win | The player gains the wager amount, keeps the chicken and increases its win chance by one percentage point, up to the cap. [Chicken guide](https://faq.unbelievaboat.com/games/chicken-fight/) | Risk this improved bird again or leave it in inventory? |
| Lose | The player loses that wager and the chicken dies. A replacement begins at the starting chance. Winnings already collected survive. [Game settings](https://faq.unbelievaboat.com/dashboard/games/) | Is another bird worth buying? |

**Defaults are local settings.** A fresh bird starts at 50% and tops out at 70%. The default minimum bet is 100 cash with no configured maximum. The default allowance is four plays per game every five minutes. Managers can adjust chance bounds, bet limits and cooldowns. The shop sets the bird price separately. For scale, the [configuration guide](https://faq.unbelievaboat.com/getting-started/configuring/) lists a default work payout of 20–250 on an hourly cooldown and chat income of 5–15 on a one-minute cooldown. A minimum wager can represent several ordinary chat rewards.

**Example ledger.** Assume 500 cash, a store price of 25 and three bets of 100. Buying leaves 475. Two wins take the player to 575 and then 675, with the next chance at 52%. A loss leaves 575 and no bird. The net for that bird is +75. The cost of the next chicken belongs to the next run.

### Three different animal systems

| Feature | What carries forward | Social format |
|---|---|---|
| [Chicken fighting](https://faq.unbelievaboat.com/games/chicken-fight/) | Increasing probability on a surviving bird | A member stakes cash on a result. The guide describes no head-to-head matchmaking. |
| [Animal racing](https://faq.unbelievaboat.com/games/animal-racing/) | Nickname, age, health, energy and experience over a finite life | Same-species entries can race together, with computer runners filling a six-animal field. |
| [Pets](https://faq.unbelievaboat.com/pets/overview/) and [pet races](https://faq.unbelievaboat.com/pets/racing/) | Named, trainable companions with levels and income perks | One pet races five house runners. Other members may back individual runners. |

That makes “give the chicken a name and let friends watch a race” a weak point of difference. A stronger idea changes what **one person’s result lets the next person do**.

## 2 · How long the fantasy lasts

The following are exact model calculations rounded for display. They describe a newly purchased chicken played until its first loss. They are independent of the stake size and price. Each outcome is assumed to use the stated conditional probability for the current streak.

| Wins reached on one bird | Chance of getting this far | Approximate frequency | Chance on the next play |
|---:|---:|---:|---:|
| 1 | 50% | 1 in 2 | 51% |
| 2 | 25.50% | 1 in 4 | 52% |
| 3 | 13.26% | 1 in 8 | 53% |
| 4 | 7.0278% | 1 in 14 | 54% |
| 5 | 3.7950% | 1 in 26 | 55% |
| 10 | 0.2280% | 1 in 439 | 60% |
| 15 | 0.02086% | 1 in 4,794 | 65% |
| 20 | 0.002813% | 1 in 35,547 | 70% |

**Getting to 70% takes 20 consecutive wins.** The twentieth win uses 69% odds. The twenty-first play would be the first at 70%. A chicken can keep winning at the cap. For a design team, the practical milestone is the second win. Even the five-win milestone is too rare to carry a basic tutorial.

**A win pays twice.** It immediately pays cash and it improves the next opportunity. With a stake of 100, that next play’s expected change goes from zero at 50% to +2 at 51%, before the cost of losing the bird. The improvement has economic value even if the original wager was tiny. If later stake sizes can rise, admins cannot predict overall currency flow from the starting chance alone.

### The shop can reverse the result

Assume a fixed stake, sufficient cash to finish each bird, one purchase per life, even-money net wins and no fees, bonuses or balance caps. Each completed life has exactly one losing bet. The default model yields **1.04487 wins and 2.04487 plays per bird** on average.

| Starting chance | Cap | Five wins | Mean net per bird at 100 per play, before purchase | After a 25 purchase |
|---:|---:|---:|---:|---:|
| 45% | 70% | 2.29% | −15.22 | −40.22 |
| 50% | 70% | 3.80% | +4.49 | −20.51 |
| 55% | 70% | 6.01% | +29.23 | +4.23 |
| 60% | 70% | 9.15% | +61.14 | +36.14 |

At default chances, a shop price of about **4.49% of the fixed stake** breaks even on average. At a price of 25 and stake of 100, the model removes about 20.51 per bird. At the same price and a stake of 1,000 it adds about 19.87. This is a balance sensitivity test, with plenty of room for individual losses. At both stakes, only 25.5% of birds finish with a strictly positive net because that takes two wins. A positive average can coexist with a large majority of losing runs.

**Which setting matters most?** At a stake of 100, lowering the cap from 70% to 60% cuts average winnings before purchase from 4.487 to 4.462 per bird, a difference of just 0.025. Raising the starting chance by a single point from 50% to 51% with a 70% cap nearly doubles that same average to 8.974. Adjust the opening odds or the shop price to change ordinary play. Save the rarest streak for a record.

### Reproducing the figures

Let `s` and `c` be the start and cap as decimals. After `k` wins, set `p[k] = min(s + 0.01 × k, c)`. Let `S[0] = 1` and `S[k+1] = S[k] × p[k]`. Then `S[k]` is the probability of reaching at least k wins. For example, `S[2] = 0.50 × 0.51 = 0.255`.

The mean win count is the sum of `S[k]` for k ≥ 1. With the default cap, sum through `S[20]` and add the remaining geometric tail `S[20] × 0.70 / 0.30`. Mean cash change per completed life is `stake × (mean wins − 1) − price`. Divide that by expected plays to get the long-run net per play. For a changing wager `b[k]`, the equivalent expected net per bird is the sum over k ≥ 0 of `S[k] × b[k] × (2p[k] − 1)`, less the price, assuming the sum converges. Cash constraints and voluntary stops change the model.

## 3 · What players actually said

These are isolated public examples. They show questions worth testing. They cannot establish how common a behavior is, how representative a server is or why people return.

| Public evidence | Design response to test |
|---|---|
| A [2023 setup question](https://www.reddit.com/r/UnbelievaBoat/comments/13nwum3/) asks how to obtain the chicken and begin. The answer depends on creating the store entry. | Give each player an immediately playable bird. Leave store customization for later. |
| Two friends tried to calculate the odds of a [perfect chicken](https://www.reddit.com/r/UnbelievaBoat/comments/12y98tp/). Their premise misses the default cap. | Show the cap, current streak and rarity of a personal best together. A five-win bird already deserves a story. |
| A [2020 probability discussion](https://www.reddit.com/r/UnbelievaBoat/comments/fpty0s/) explicitly distinguishes the starting bet, improved odds and cost of the chicken. A [2021 video description](https://www.youtube.com/watch?v=xOjYC_wXMns) pitches a strategy around the leaderboard. | Put lifetime cost, cash won and the current amount at risk on the same receipt. No claim here that a betting system guarantees a profit. |
| A [2025 commenter](https://www.reddit.com/r/UnbelievaBoat/comments/1o2peoy/) recalled six chickens dying in succession during a wider losing streak. | Make the cause of a loss visible. Six independent first-play losses at 50% have probability 1/64 for a **specified** block. The commenter’s actual server settings and sequence are unknown. |

The most useful tension is between curiosity and distrust. The same random process can inspire two friends to do the math and another player to wonder whether the rules changed. Show the inputs before the choice, the outcome afterward and what survives the setback.

## 4 · What adjacent games already do

The middle column summarizes the linked products. The right column is a design inference.

| Reference | Relevant mechanic | What to borrow or avoid |
|---|---|---|
| [Diamant · IELLO](https://iellogames.com/jeux/diamant/) | An explorer can return to camp to secure treasure or continue into danger. | Make the safe alternative concrete. A basket containing 10 carrots is easier to understand than a running multiplier. |
| [Deep Sea Adventure · Oink Games](https://oinkgames.com/en/games/analog/deep-sea-adventure/) | Divers share oxygen. Carrying treasure hastens depletion. | Let one player’s greed change the next player’s situation. Use a positive handoff in asynchronous play to reduce blame. |
| [Dank Memer · Pet Basics](https://dankmemer.lol/tutorials/pet-basics) | A daily report describes pet activity. Neglect can cost levels and lead to sickness. | Remember what the bird did. Let a returning player enjoy the story without a care chore. |
| [Super Auto Pets · Team Wood Games](https://store.steampowered.com/app/1714040/Super_Auto_Pets/) | Arena offers asynchronous competition with a bounded win goal and limited hearts. | A rival’s saved score can create stakes when nobody else is online. |
| [Monster Rancher · Koei Tecmo manual](https://www.koeitecmoamerica.com/manual/mrdx/mr1/en/2100.html) | The lab combines two frozen monsters and displays possible results with probabilities. | Preview a legacy choice. Keep inherited traits as trade-offs so a veteran family cannot buy permanent superiority. |
| [Egg, Inc. · Auxbrain](https://apps.apple.com/us/app/egg-inc/id993492744) | Farm expansion connects chickens, housing, transport and research. | A new chicken economy could focus on demand. Ask which diner wants eggs when everyone can produce them. |
| [Panic Heist · Steam listing](https://store.steampowered.com/app/4551300/) | Its premise already features a crew of chicken thieves in a physics-based museum raid. | The distinctive idea in One More Fence is the footprint of a **previous** player’s failure. Chicken theft by itself is familiar. |

## 5 · First prototype — One More Fence

**The pitch.** A red hen named Mabel is halfway out of the county fair vegetable garden with ten prize carrots. She has one foot on a rotten rail. Nobody is online. She jumps, a dog barks and an hour later a stranger squeezes through a Mabel-shaped hole.

**Start in the middle of the decision.** A run opens with six carrots in the basket, a bird with a name and a picture of three fences. A player can always take the current basket home. Clearing a fence replaces the basket total with the next number. A miss sends the chicken home empty, with a new entry in her scrapbook. Everything previously banked and the chicken herself are safe.

| Fence | Bank now | Basket on success | Clear chance | Mean if you jump and immediately bank | With a gap at this fence |
|---|---:|---:|---:|---:|---:|
| White picket | 6 | 10 | 80% | 8.0 | 9.0 at 90% |
| Wire mesh | 10 | 16 | 60% | 9.6 | 11.2 at 70% |
| Judge’s gate | 16 | 34 | 45% | 15.3 | 18.7 at 55% |

**The handoff.** A miss leaves one named opening at that fence for the next different player who tries it. It adds ten percentage points to that attempt. Only one opening can exist per fence. It cannot stack, be sold or help its creator. A miss replaces it with the new bird’s opening. Unused openings disappear when the garden changes the next day. Banked runs leave the openings ahead untouched. In a solo playtest a scripted neighbor can leave one clearly marked practice gap.

**What a player sees**

> **Pickle · Wire mesh · 10 carrots in the basket**  
> Mabel knocked two boards loose. Your chance went from 60% to 70%.  
> **Go home with 10**　 **Jump for 16**  
> A miss drops the basket. Pickle comes home either way.

If Pickle banks the 16, the shared garden log reads, *“Pickle brought home 16 through Mabel’s hole. The judge is counting fence boards.”* Mabel gets a scrapbook credit. The economy issues the 16 once. This gives the first player recognition without paying friends to lose on purpose.

### Why the numbers matter

Without a gap, a player maximizing average carrots should clear the first fence and go home with 10. At the second fence, 60% of 16 is only 9.6. **Mabel changes the decision.** With her help it becomes 11.2. Even a gap one fence farther ahead can matter. With an opening only at the judge’s gate, the last jump is worth 18.7, making the preceding jump worth 0.60 × 18.7 = 11.22. A player can read the whole route and plan ahead.

Every fixed board can eventually be solved. For the first test, rotate a visible last prize between 28, 34 and 40 and compare behavior with and without an opening. At 40, even the ordinary last jump is worth 18. The board should invite a second look. Keep the odds visible and never change them mid-run. Reserve a shown opening for that run so two players cannot both consume it. Release it on exit or timeout.

**An economy with a ceiling.** Let the first three runs per day pay carrots, then allow free practice without payouts or shared openings. The largest proposed board pays at most 120 per player daily. On the standard board without gaps, playing for the highest average pays 8 per run, or 24 in three. Try a 20-carrot kerchief and an 80-carrot hand-painted coop sign. Both are cosmetic. Keep a lifetime scrapbook, a weekly list of successful assists and a personal best. Watch the median time to the first cosmetic and the percentage of stock bought by the most active players before adding more items.

**Failure cases.** A popular server might reward people who wait for prepared routes. A quiet one might never see a handoff. Run solo and four-person tests separately. Put the best stories in one editable garden log to keep chat readable. Give everyone the same unfenced starting choice and let players hide their name in public credits.

## 6 · Five other games worth testing

### The Last Dozen

**A breakfast market where the best customer is the one everyone forgot.** Each farm gets one crate of twelve eggs per morning. Three restaurants announce their budgets. Players secretly choose one destination. Halfway through the order window, one restaurant reveals how many crates are headed there. Each player may reroute once. At the bell, suppliers at each restaurant split its budget equally, rounding down. Empty venues keep their budgets and loose change expires. The richest farm after five mornings wins.

Six farms create a total budget of 180 breakfast tickets, split 90 at the hotel, 60 at the diner and 30 at the cart. If four chase the hotel, each earns 22. A lone cart supplier earns 30 and the lone diner supplier takes 60. The hotel could have been the best choice if everyone had fled it. The result screen draws delivery routes over a sleepy town map.

**Economy and test.** Scale the total budget to 30 tickets per participating farm. Give everyone identical production each morning. Tickets are the match score and cannot buy more crates. Try a round with a live count and one without it. If nobody changes orders or argues over the leak, the middle phase is dead weight. Best choice if the group enjoys reading one another more than rolling dice.

### Quit While You’re a Hen

**A traveling stunt show where retirement is a move.** Every chicken has five bookings. Choose a safe, bold or outrageous trick each night. An ordinary miss scores zero and uses a booking. After the fourth performance, retire and teach a chick one signature move, or play the sold-out finale. A botched finale forfeits the teaching opportunity. The career score and poster survive.

Your star has 125 applause and the local record is 165. The safe finale pays 25 at 80%, so it cannot take the record. A flaming hoop pays 60 at 45%. Retirement instead passes down *Spring Legs*, which adds ten percentage points on aerial tricks and costs ten on ground tricks. A chick can carry only one trait. The weekly program is visible before selection.

**Economy and test.** Spend tour receipts on costumes, props and poster frames. Let new birds compete against saved shows on the same program with the same scoring rules. Compare whether players retire when five points behind versus fifty behind. If inheritance always wins, give the finale an exclusive poster and measure again.

### Night Shift at Henhouse 9

**A tiny winter rescue game played by lantern light.** A blackout hits the hatchery. Each player knows a different part of the weather forecast. The group has six turns to hatch three communal eggs and get everyone indoors. Each turn, secretly pick one job, then reveal together. Stoke adds two fuel. Incubate spends one fuel to advance an egg. Escort spends two to bring a stranded hen inside. Resolve jobs in that order. Unfunded jobs fail. A turn ends with a one-fuel heating bill. An unpaid bill costs one point of warmth on the coldest egg.

On the last turn, four players have two fuel, one hen outside and one communal egg a step from hatching. You can stoke the furnace or incubate a rare personal egg. If a teammate stokes, you can afford both eggs and the escort. If nobody stokes, someone stays outside. Two stokers guarantee enough fuel but leave only two workers to finish the rescue. A fully hatched egg is safe from the heating bill.

**Economy and test.** Rare shell patterns go into a shared collection only on a team victory. Start communal eggs two steps from hatching, with one hen outside and six fuel. A forecast can warn that a coming turn will double the heating bill or block an escort route. Test whether players volunteer their forecast clues and whether the quietest person makes a choice that changes the result. Simplify the jobs if one voice starts playing everyone’s turn.

### The Incredible Reappearing Hen

**A management comedy about maintaining the illusion that one chicken has performed every night for 30 years.** Run a seven-night county fair. Sell tickets, service props and decide who steps into the spotlight. Audiences remember the celebrity’s comb, plumage and walk. The real star tires. A rested double can keep the show going, but each visible mismatch raises suspicion. Every night the newspaper prints a clue that the next inspector will check.

On night four, the star is exhausted. She has a 45% chance to nail the high wire. A rested understudy has 80%, but her white tail would raise suspicion from 70 to 105 and close the show at 100. Spend 12 of tonight’s 40 potential ticket coins on dye, reducing the increase to 10, or rewrite the act as a silhouette show for 20 guaranteed coins. Then the double gets a standing ovation and demands top billing.

**Economy and test.** Pay a fixed tent rental each night. Unspent coins fund tomorrow’s disguise and prop choices. Test with three paper portraits and a newspaper clipping. If players learn to identify doubles and start protecting a favorite understudy, the premise has legs. If every choice is arithmetic, make an inspector remember one specific tell across nights. This is the strongest standalone pitch.

### Secondhand Hens

**A used-car lot for prize poultry.** Every farmer privately learns their bird’s talent. The public sees only show results. A chicken may compete once per owner and cannot return to an earlier owner. To get another performance out of a promising bird, sell it. Every seller can offer a warranty that refunds half the agreed price if the next show flops. The market reserves the refund before listing.

A hen has one ribbon. She could be a novice with a 30% chance of winning the next 60-token prize or a natural with a 70% chance. Ignoring resale, those outcomes are worth 18 and 42 on average. A seller asks 32 and offers a 16-token refund on failure. The novice would then return 29.2 on average and the natural 46.8. Is the seller confident, bluffing or just trying to pay barn rent?

**Economy and test.** Start each player with equal purchasing power, cap the number of shows and publish all traits at the end. Sales move tokens between farmers. Show prizes come from a finite fair budget. Try the warranty rule after an initial market without it. Watch the number of completed sales and whether returning buyers trust the same sellers. If trade collapses, test a shared inspection voucher before adding more bird types.

## 7 · What to test first

**First session.** Put the three-fence route in front of eight pairs. Each person plays four short decisions, with board order alternated across pairs. Include a clean route, a gap on the current fence, one farther ahead and a high final prize. Then let one player’s actual miss create the next player’s opening. Record what people choose before asking them to explain. These are proposed checks for an early prototype, without statistical claims.

| Question | Early signal worth pursuing | If it fails |
|---|---|---|
| Is the risk clear? | At least 13 of 16 can say what a miss costs before their second turn. | Show the basket physically falling and the hen walking home. Shorten the prompt. |
| Do players notice the opening? | At least 8 of 16 change their wire-mesh decision between 60% and 70% on otherwise identical boards. | Display the two possible totals more prominently. Ask whether they were pursuing a record. |
| Does the named handoff add something? | At least four pairs spontaneously mention, thank or tease the bird that helped. Compare a named opening with an anonymous one. | Try an illustrated replay. If only the odds matter, switch to a solo route puzzle. |
| Can it last? | After the four decisions, at least half voluntarily try a new garden without another prize. | Vary the route structure once. If choice remains flat, move to the stunt-show pitch. |

**Smallest build.** One bird portrait, three fences in one view, two buttons, a visible basket, one result log and an optional named opening. A browser mockup is enough. A later Discord test could use [application commands and message buttons](https://docs.discord.com/developers/interactions/overview). Keep the prototype’s carrots in a separate ledger. [UnbelievaBoat’s API](https://api-docs.unbelievaboat.com/reference/reference) exposes economy and inventory data if a separate integration becomes desirable. Its [terms](https://unbelievaboat.com/terms/) keep the economy virtual and prohibit macros and self-bots. The test needs no connection to a live server.

**Research scope.** Six independent Antigravity CLI sessions ran with `gemini-4-neon-xhigh` and `--effort xhigh` across mechanics, player reports, comparable games, economics, concept development and design criticism. The research agents worked from search summaries. I checked claims against the linked pages and recalculated the probabilities separately. The main official rules page was updated October 30, 2026 and the game settings page November 15, 2026. Older player posts illustrate experiences. Current first-party documentation takes priority for rules.

**Still unknown.** No live Discord account, private server settings, bot source code or player telemetry were used. The public guides do not settle how multiple identical copies track strength, exactly how switching item types affects a streak, or extreme custom caps. Server-specific prices, actual betting patterns, return rates and the popularity of each feature remain unknown. Neither the proposed concepts nor the test thresholds have been validated with players.

