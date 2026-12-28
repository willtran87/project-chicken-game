# Chicken League

**Game design document · Version 0.1 · December 2026**

**Platform** · Free browser game for GitHub Pages, playable on phone and desktop  
**Mode** · One human owner and 63 simulated owners in a persistent local league  
**Design status** · Proposed rules for prototyping. The arithmetic checks in §15 have run. The game and player tests are still ahead.

[Open the illustrated browser edition and match calculator](./chicken-league.html)

## 01 · The pitch

You sold Mabel to pay for a bigger coop. Two seasons later she walks into the Crown final wearing another farm’s colors. The race card still names you as her breeder.

Run a chicken farm in a county obsessed with competitive poultry. Pick the right bird for a three-event fixture, decide how long to ride a winning streak and trade champions to finance the next generation. Every chicken keeps its identity across sales. A rival can win the league with a bird you raised.

**The question behind the game is whether you would sell your best chicken to the person you most want to beat.** The price can buy a new perch and a season of training. The buyer remembers when you outbid them. Both of you can see the fixtures ahead.

| Design choice | Working specification |
|---|---|
| Audience | Players who like sports management, collectible animals, quick probability decisions and markets. No knowledge of sports or Discord required. |
| Rhythm | Aim for 45–90 seconds per normal matchday, 2–4 minutes for a busy market or fair and 12–18 minutes per season. Leave after any committed decision. |
| Central pleasure | See one bird go from a ridiculous name on a starter card to a recognizable champion with rivals, offspring and a sale history. |
| Main victory | Win the Crown Final with a chicken you bred. A save continues afterward. |
| Other goals | Win the wealth table, produce a champion for another farm, breed a rare plumage, complete the Hall of Fame, or take over a struggling coop in a new save. |
| Constraints | Static assets, local saves, zero accounts or paid currency. Contests are comic and nonlethal. No real-money value, artificial presence indicators or mandatory daily visits. |

### What the reference contributes

UnbelievaBoat gives a surviving bird better odds on its next attempt. Under the [published chicken rules](https://faq.unbelievaboat.com/games/chicken-fight/), the first two wins at default settings occur with probability 0.50 × 0.51 = 25.5%. That makes a two-win chicken special very early. Our [prior research](./RESEARCH.md) examines the math and player reports.

Here the owner risks a visible, unclaimed purse. Losing clears the streak. The chicken, its history and all banked rewards remain. The same character can cost you a title, hatch your best prospect and eventually sell for enough to rebuild the yard. That continuity gives the simulated community something to remember.

### Three decisions define the experience

1. **Who runs today?** The underdog fits the course. The favorite is tired. Tomorrow is a rivalry match.
2. **What is this streak worth?** Bank 18 coins now or risk the purse for a third win, 32 coins and a place in the paper.
3. **Who owns tomorrow’s champion?** Sell a star, train the understudy, or keep a breeding pair together until fair night.

Every feature needs to improve one of these decisions or make its consequences easier to see. Cut care chores, chat rooms, complex buildings and equipment tiers from the first release.

## 02 · The first ten minutes

Start on the yard with two fully playable chickens and 320 coins. The name field and crest can be changed later. The first screen says **“Your league lives on this device. The other 63 farms are simulated. Only you advance matchdays.”** Offer Play, Load and Import. A new save can use a random seed or a typed one.

| Approximate time | What happens | What the player learns |
|---|---|---|
| 0–1 min | Pick a farm name. Tap Mabel, a buff hen with a bright comb. Barnaby, a black rooster, steals the pencil. | These are characters. Renaming preserves every record. |
| 1–3 min | Inspect today’s three heats. Select either bird. Reveal the other entrant and compare Coast with a single whistle. | The course, opponent and energy matter. The first match is fair and can be lost. |
| 3–5 min | Watch three short beats or skip to the scorecard. Collect the fixture purse and see feed deducted. Open the result of a rival in the next stall. | The entire county has played. The ledger explains every coin. |
| 5–7 min | On day two, rest the first entrant or run it again. A ribbon illustrates the next streak threshold. | A streak belongs to the chicken. Bench days preserve it. |
| 7–9 min | At the first market, inspect three suggested birds, compare a simulated buyer’s priorities and optionally set a maximum bid. | Saving cash and walking away are valid. The receipt reveals the losing bid. |
| 9–10 min | See the first issue of the county paper that mentions this farm. Pin a competitor and preview fair-night pairings. | A short-term rival and a longer-term ambition are visible. |

**If the opening goes badly**, show a free projected lineup for tomorrow and the day’s best upset elsewhere. If the player has yet to see a streak, use a real two-win chicken from the standings to explain banking. If none exists, show a labeled example. No forced win, surprise gift or hidden odds adjustment.

### A sample week at Pennyroyal Farm

This is an illustrative path through legal outcomes. It does not prescribe a particular random seed.

- **Day 1.** Mabel wins a dash at the bean stalls. Barnaby drills Forage for 20 coins. A local report names Nell Button, a collector, as the other surprise winner.
- **Day 2.** Barnaby races while Mabel rests. You buy Pip for 95 at auction. Pip will cost nine more coins per fixture from tomorrow.
- **Day 3.** Mabel’s second win puts 18 coins on her card. Tomorrow’s Cider Cup suits her. She has enough energy to return, though she may have to coast.
- **Day 4.** You press. Mabel wins her third match and earns a front-page mention. You notice that Mabel fits Nell’s public wish list.
- **Day 5.** You field Pip, bank Mabel’s streak for 32 and list her for 100. Nell bids 160 against a runner-up at 135 and wins for 140. Your receipt shows a 14-coin sale fee and 126 proceeds. You already paid five to list her.
- **Day 6.** The paper follows Mabel’s first start for Nell, who is in the opposite division of your tier. One click opens the full race record. A training choice for Pip now feels urgent.
- **Day 7.** Both farms finish first in their divisions. Tomorrow’s fixture is a tier final. The game highlights the former-owner matchup if Nell fields Mabel.
- **Day 8.** Pip meets Mabel under the lanterns. Win or lose, both clubs move up. If Pip is a hen and eligible, you can pair her with Barnaby before the season closes. The cabinet keeps the story of this final.

## 03 · League structure and time

### The county

There are four tiers. Each contains two divisions, A and B, of eight owners each. The starting human team occupies a random seat in Backyard. All other seats are marked **SIM**. This structure gives 64 active owners, seven distinct divisional rivals per season and a best-case climb to Crown in three promotions.

| Tier | Name | Grounds | Prestige multiplier |
|---|---|---|---:|
| 1 | Crown | Lantern-lit grandstand and a silver corn trophy | 4 |
| 2 | County | Painted rails, bunting and a noisy brass section | 3 |
| 3 | Market | Cider stalls, crate tunnels and bunting | 2 |
| 4 | Backyard | Laundry lines, tin pans and one very serious judge | 1 |

**World creation.** Assign 64 persistent farm IDs, seeded names, crests, starting colors and two unrelated starter birds per owner. All open with 320 coins, three perches and zero career points. The human starts with the sample pair in §05. Other pairs use the same base stat budget, age mix and one of each sex. Distribute initial tiers by seeded draw with the player in Backyard. This is a founding season. A tier gives prestige stakes and scenery, with no secret talent multiplier. Over time results sort the field.

For immediate life, populate the first paper with genuine fixture previews, starting lineups to watch and public auction wish lists. Avoid invented past championships. Later seasons can draw from real history.

### Eight matchdays

- **Days 1–7.** Freeze each division’s seat order for the season. Keep seat 0 fixed, pair opposite ends, then rotate the other seven positions one step per day. Every team meets every neighbor exactly once. Thirty-two fixtures resolve per day across the county.
- **Standings.** Rank by wins, then total heat wins. For a block still tied, count fixture wins within that original tied block once, then use a public preseason draw. Explain the decisive criterion on the table. All three heats count even when the fixture is won after two.
- **Day 8, the fair.** At each tier, A1 plays B1 for the tier trophy, A2 plays B2 and so on down to A8 versus B8. Everyone has a fixture. The 32 fair matches pay ordinary purses and count for streaks and career records. The regular table stays locked.
- **Promotion.** The top two in each division move up one tier and the bottom two move down one, except at the outer boundaries. An A team moves to A and B to B. Apply all moves simultaneously, then redraw seats within each division. Teams never move twice in a season. The fair decides trophies, so a losing finalist can still be promoted.
- **Calendar.** Each division sees all six course cards in shuffled order, then one drawn repeat on day seven. Every fair fixture uses County Medley. Publish the complete schedule on day one. A day means a decision turn, with no real-time deadline.

A season produces **224 regular fixtures, 32 fair fixtures and 768 heat results**. The earliest possible Crown title is season four. Reaching the main goal also requires a homebred entrant.

### The order of one turn

| Phase | Human action | County action and commit boundary |
|---|---|---|
| Morning | Read the card. Bank any eligible streaks, choose an entrant and optionally drill one other bird. | All owners plan from the same public morning state. Validate costs together. Lock all 64 selections and persist the reveal. |
| Lineup reveal | Both entrants are visible. Choose Coast or a heat for the whistle. | Simulated tactics use the revealed pair and public history. They cannot see the human’s new whistle. Save the resolution before playback. |
| Results | Watch, skip, or review. | Resolve heats, purses, streaks, energy, feed, records and relationships for all owners. Publish the scorecard once. |
| Market on days 2, 5, 8 | Optionally expand or release a bird, then list or pass. View all lots. Choose a maximum bid or pass. | Commit preparations and listings before revealing lots. Freeze bids from that public catalogue, then clear all sales. |
| Fair night on day 8 | Choose a mating or pass, select voluntary retirees, confirm the season summary. | Settle placements, titles and all surviving streaks **before** the fair market. After the market, pair, retire, hatch, replenish, assess dues and move teams. |
| Close | Open the paper or return to the yard. | Compact history at season boundaries. Advance the calendar exactly once. No background timer can enter a phase. |

A player can save at any stable phase. Days 1, 3, 4, 6 and 7 skip directly from Results to Close. Day 8 runs Results, placements and auto-bank, Market, then Fair night. Returning to an already revealed lineup cannot unlock training or a different entrant. During market inspection a draft bid stays editable until confirmation.

## 04 · A match you can read

Each fixture is a best-of-three contest between one chicken from each farm. The third heat always runs for standings. Chickens compete over food, agility and showmanship. Nobody gets hurt. The spectacle is short enough to watch repeatedly.

### Course cards

The cards use D for Dash, F for Forage and a star (★) for Flair. The repeated letter on specialist courses makes a specialist valuable. A whistle targets one numbered heat, even when two heats test the same skill.

| Course | Heats | Ground | Three visual beats |
|---|---|---|---|
| Bean Stall Sprint | D · F · D | Dry | Dodge a cart, find a bean, sprint through a paper bag |
| Worm Derby | F · D · F | Mud | Spot a rubber worm, cross a plank, sort a knot of decoys |
| Puddle Parade | ★ · D · ★ | Mud | Strike a pose, skirt a puddle, bow without splashing the judge |
| Cider Cup | D · ★ · D | Dry | Vault a crate, balance an apple, race a rolling barrel |
| Seed Detectives | F · ★ · F | Dry | Pick the marked seed, bluff the scarecrow, solve the final feeder |
| Lantern Revue | ★ · F · ★ | Mud | Raise a curtain, locate the spotlight switch, finish on a hay bale |
| County Medley | D · F · ★ | Neutral | Sprint, find the gold kernel, pose for the annual photo |

Across the six unique regular courses, each skill appears exactly six times. Fair night tests every skill. A quirk depends on the terrain printed on the card. No surprise weather roll changes the published conditions.

### Preparation and Pep

Every bird has 0–4 Pep. An entrant **coasts** for two Pep or **whistles** for three. Whistling adds six to one heat’s skill. If that heat is lost, the bird spends one extra Pep from chasing the whistle into the crowd. Clamp at zero. A bird needs three Pep at reveal to whistle. At zero or one, a bird may still coast with a one-point skill penalty in every heat. This prevents a forced forfeit.

A resting bird recovers two Pep, up to four. A bird doing a drill gets no Pep back. These are exclusive jobs. No matter how much money an owner has, it cannot field and drill the same bird on the same day.

### Probabilities and resolution

1. Calculate each heat’s effective skill as base + drill points + applicable quirk − tired penalty + whistle bonus. Only one whistle is allowed per side per fixture. On a repeat-skill course, concentrate the whistle on a leg where a boost has room below the 90% ceiling, or try to secure a strong heat to avoid the extra Pep loss.
2. Give an active streak a small momentum bonus, one percentage point per win capped at three. Use the streak **after** the morning banking decision.
3. Compute A’s chance in whole percentage points. B’s chance is its complement.

```text
pA = clamp(10, 50 + 5 × (effectiveA − effectiveB)
               + min(streakA, 3) − min(streakB, 3), 90)
A wins if its independent, seeded integer from 1 through 100 is at most pA.
For heat probabilities a, b and c expressed as fractions,
P(A wins the fixture) = ab + ac + bc − 2abc.
```

Resolve in stable fixture order with one shared roll per heat, oriented toward the fixture’s first seat. Scores cannot tie. The 10–90% bounds preserve upsets. Winning the first heat never retroactively changes the other chances.

**Show uncertainty honestly.** Before reveal, display each possible opposing chicken as a comparison. After reveal, use the minimum and maximum match chance across the opponent’s legal tactics for the selected move. A tired opponent with only Coast creates a single value. Once both moves lock, give the exact three percentages and match chance. The animation consumes recorded results and cannot reroll them. The scorecard shows rolls, bonuses, and energy spent.

**Two rule sets.** Races recorded before 28 December 2026 used a whistle worth three and limits of 15–85%. Each record carries its rule set, so an old race always replays with its own odds. The worked final below and the breeding example use the first set and the first starters, 6/5/4 and 4/5/6.

**Founders.** Mabel now races at 8/5/3 and Barnaby at 3/5/8. Their inherited skills are 7/5/3 and 3/5/7, which keeps every bird at 15 points. The extra point is a talent of their own that chicks don’t inherit.

### Worked final

Mabel enters County Medley with 6 Dash, 5 Forage, 4 Flair, four Pep and two wins. Plum has 4, 6, 5, four Pep and no streak. Both are fresh. Neither quirk applies on neutral ground. Mabel’s owner whistles on Flair. Plum’s owner whistles on Dash.

| Heat | Effective skills | Mabel’s chance | Recorded roll | Winner |
|---|---:|---:|---:|---|
| Dash | 6 vs 7 | 47% | 34 | Mabel |
| Forage | 5 vs 6 | 47% | 73 | Plum |
| Flair | 7 vs 5 | 62% | 59 | Mabel |

Mabel’s exact pre-roll fixture chance was **52.9784%**. Before seeing Plum’s order, her owner could see **52.98–60.59%** rounded, depending on Plum’s move. Mabel wins 2–1 and ends on one Pep. Plum loses the whistled heat and ends at zero. Mabel’s purse rises from 18 to 32, automatically deposited after this final. These are example rolls, independent of the sample season in §02.

### Streak choices

| Consecutive appearances won | Unclaimed coins | Prestige on banking, before tier multiplier | Next choice |
|---:|---:|---:|---|
| 0 | 0 | 0 | Start a run |
| 1 | 0 | 0 | Carry one momentum point |
| 2 | 18 | 1 | Bank or pursue a newspaper mention |
| 3 | 32 | 2 | Bank or risk the first featured run |
| 4 | 56 | 4 | Bank or chase the gold medal |
| 5 | 96 | 9 | Auto-bank and stamp a permanent gold mark |

**Press** by entering a streak holder. A loss wipes only that bird’s open purse and resets its streak. **Protect** by benching it until a better course. **Bank** at morning lock or before listing. Receive the single current row once, clear the streak and give up its momentum. The bird keeps its best run. At the end of fair fixtures bank every open streak, including benched birds, then clear one-win runs for zero. A five-win auto-bank cannot pay again.

At two wins, the immediate coin comparison is 18 now versus 32 on the next success. A win chance of **56.25%** breaks even for that single further attempt. A player may still risk the 18 for a headline, extra prestige or a decisive fixture. Existing wallet funds never enter the wager.

## 05 · The chickens

Every chicken has an permanent bird ID and a mutable display name. The ID links its breeder, current owner, dated transfers, titles and parents. Two birds named Pickle remain distinguishable by their registration numbers. Keep the bird’s original portrait markings when its crest changes.

| Starter | Sex and age | Dash / Forage / Flair | Quirk | Why it matters |
|---|---|---|---|---|
| Mabel · B017 | Hen, age 2 | 6 / 5 / 4 | Mudlark | Early sprints and wet ground. A breeding candidate with a shorter remaining career. |
| Barnaby · B018 | Rooster, age 1 | 4 / 5 / 6 | Sunbather | Show courses and dry ground. May enter matches immediately. |
| Pip · sample purchase | Hen, age 2 | 4 / 7 / 4 | Rooter | Fills the Forage gap. Her fee and availability depend on the actual catalogue. |

Starter IDs above illustrate a save. Each owner begins with one age-2 hen, one age-1 rooster, no drills, four Pep and one free perch. Neither sex has a contest advantage. Other untrained birds have whole base stats from 2 to 8 totaling 15. A bird may gain three drill points across its **whole career**, at most two on any one skill. This limits a trained bird to 18 total, with a single-skill maximum of 10 before temporary effects.

### Six launch quirks

Quirks affect the named skill only on the stated ground. A bird has exactly one. Neutral ground always gives zero. Both sides can read the adjustment before lineup lock.

| Quirk | Skill | Mud | Dry | Idle behavior |
|---|---|---:|---:|---|
| Mudlark | Dash | +1 | −1 | Stamps both feet in the water bowl |
| Roadrunner | Dash | −1 | +1 | Races the shadow of the fence |
| Rooter | Forage | +1 | −1 | Presents the owner with an old button |
| Crumb Counter | Forage | −1 | +1 | Lines up kernels before eating |
| Splash Queen | Flair | +1 | −1 | Practices bows in a puddle |
| Sunbather | Flair | −1 | +1 | Finds the only shaft of light in the barn |

### Care, training and retirement

- **Drill** one non-entrant per farm per day, for 20 coins. Choose an uncapped skill and gain its point immediately at lineup lock. The preview explains the lost rest. No food timers or illness when the browser is closed.
- **Age** is measured in seasons. Ages 1–5 can compete. Ages 1–4 may breed at fair night. A chicken can retire voluntarily after its age-3 or age-4 season, or must retire at the end of age 5. Age increases once in the rollover for survivors. Everyone begins the next season at four Pep.
- **Retire** to the Hall of Fame. Keep the career card, family links, best finish, greatest upset and an illustrated final bow. Retiring frees a perch and earns no cash. A legendary bird may be pinned to the yard sign. There is no permanent competitive bonus.
- **Rehome** an unwanted bird at a market for zero coins if at least two current chickens remain. Bank outstanding streaks first. Mark the history as rehomed and keep the lineage record. No offscreen death or buyback loop.

## 06 · Breeding and inheritance

The player is designing the next roster. Breeding creates new combinations of strengths and visual markings. It cannot compound generations of drill points.

**One egg per farm per fair night.** Choose an owned non-loan hen and rooster aged 1–4 after the final market. Reject parent–child pairings or any shared parent. Check immediate parent IDs even if the parent is retired. Reserve one perch against the **post-retirement** roster. An approved pair costs 60 coins. Confirm pairing and retirement decisions together so a retiring age-4 bird can have one last offspring. If an egg would not fit, offer a voluntary retirement where legal or skip. An egg hatches as an age-1 entrant for the next opener.

| Feature | Fictional inheritance rule |
|---|---|
| Body shape | Select either parent’s untrained triple with equal probability. Choose uniformly among ordered transfers of one point from a stat above 2 to a **different** stat below 8. Move that point. |
| Quirk | 45% hen’s quirk, 45% rooster’s quirk and 10% uniform draw from the six. A random draw may repeat a parent. |
| Sex | Equal chance, independent of skill and appearance. No reroll on refresh. |
| Plumage | Each parent gives one of two pigment tokens uniformly. Two mist tokens express lavender. Otherwise use one parent’s visible non-lavender base color, kept separately from the overlay. |
| Pattern | Independent pair of pattern tokens. At least one stripe gives barred feathers. Zero gives solid. |
| Other features | Inherit one parent’s comb shape and the other’s tail. A lavender barred chick gets a collector stamp. It has no strength bonus. |

**Example.** The pair Mabel and Barnaby have no shared parent. Mabel supplies the 6/5/4 shape. The draw moves one point from Dash to Forage, producing 5/6/4. Both carry exactly one mist token. Mabel carries one stripe and Barnaby has none. Lavender is 25%, barred is 50%, and their combination is 12.5%. Barnaby’s training does not enter this calculation. The hatch card shows a chick peeking out of its eggshell.

The nest preview shows both family branches, all possible skill triples with combined probabilities, visible token odds, the 60-coin cost, next season’s occupied perches and any recovery birds needed. Founders have no parent IDs. Seed each starter with one mist token plus one plain token, the hen with one stripe and one solid token and the rooster with two solid tokens. Other newly generated hatchery birds draw each token independently with a 25% mist chance and 30% stripe chance.

**Family recognition.** When a homebred bird wins a tier final under another owner, grant the breeder a one-time *Raised Here* stamp for that bird and link both cabinets to the same fixture. This has no coin or win-rate effect. If the player sells a champion, their reason to keep following it survives the sale.

## 07 · The farm economy

There is one spendable currency, **coins**, always a nonnegative whole number. Prestige, medals and titles are records. They cannot be spent, bought or transferred. Every ledger entry carries a fixture, bird, lot or season ID. A player can audit the path from opening to closing balance for any day in the current season.

### Prices and flow

| Item | Coins | When and why |
|---|---:|---|
| Opening wallet | +320 | Once for every founding owner |
| Fixture purse | +30 for appearing, +24 more for winning | All eight days, every tier. A two-bird team can cover its operating bill on a loss. |
| Coop and feed | −12 per farm, −9 per resident bird | Each fixture, using the pre-market roster. Two birds cost 30, three cost 39, four cost 48 and five cost 57. |
| Drill | −20 | One optional non-entrant drill each matchday |
| Banked streak | +0 to +96 | One row of the table in §04 |
| Division finish | +40 / 30 / 20 / 18 / 16 / 12 / 10 / 8 | Ranks 1–8 from the seven regular days. Deposit after the day-eight fixture. |
| Extra perches | −150 for the fourth, then −240 for the fifth | Permanent. At most one expansion per market. No added cost while the new perch is empty. |
| Egg | −60 | Once at fair night |
| Auction | −5 to list, 10% of sale price withheld | Buyer pays clearing price. Seller receives the remainder. Round fee upward. |
| Yard cosmetics | −35, −90 or −200 | Painted sign, windsock, trophy stand. One of each design per farm. No impact on ability. |
| County dues | −20% of cash above 500, rounded down | Once after fair-night spending. Display the projected charge before confirmation. |

**Spendable cash** equals wallet minus active bid holds minus two days of operating costs for the projected roster. Use the larger roster if a sale is uncertain. A drill, decoration, list fee, expansion, pairing or bid cannot take spendable cash below zero. Mandatory costs can draw down this reserve. Apply the fixture purse before feed. Count the active streak as potential value only. Release a bid hold by removing the reservation, never by crediting the wallet.

### Two cash examples

**A cautious farm.** Start with 320 and two birds. Go 4–4 including the fair, place fourth and bank one two-win streak. Receive 336 from fixtures, 18 for place and 18 for the streak. Pay 240 upkeep, 40 for two drills and 60 to breed. End on **352**, now feeding three birds. One legal win order is W–L–W–L–L–W–W–L with alternating birds and a bank after day three.

**A buyer’s week.** Start with 320, train once and win day one. The wallet is 324. Lose day two, cover the 30 bill and buy Pip for 95. The balance becomes 229. Win on days three, four and five with the larger roster and reach 274. Bank Mabel’s three wins for 32, list her for five and collect 126. The closing balance on day five is **427**. That includes a new specialist but gives up Mabel’s future starts.

### Solvency and roster supply

Any shortfall on a compulsory feed bill is covered by a named county relief entry for exactly the shortfall. The balance ends at zero. It cannot be spent or counted as income on a leaderboard. Explain the cost of the extra bird and surface free rehoming at the next market. Two birds and a new fixture always give a way forward. No owner can borrow against a future sale.

After ageing and hatching, if fewer than two birds remain, fill the gap with untrained **cooperative loans** at 5/5/5. Loan birds use the same energy, competition, age and feed rules. They cannot be sold, bred or counted as assets. When a permanent recruit arrives, return one loan immediately if at least two birds will remain. A loan can be replaced even at capacity. Treat a loan return as freeing a perch in the egg forecast. If a loan can be returned upon hatch, a full coop may reserve that perch for the chick. A streak on a departing loan banks under the ordinary rule. Choose returns by oldest loan first, then bird ID. An owner without a usable pair can recruit by auction. Never generate a free saleable replacement.

### Competitive goals

- **Division table** measures this season’s results. **Trophy cabinet** records tier titles. A fair placement win outside first place earns a printed place ribbon.
- **Dynasty prestige** grants the tier multiplier per fixture won, plus banked streak prestige times that multiplier, plus ten times the multiplier for winning a tier title. Credit the tier played, before movement. It unlocks crest styles at 25, 75 and 150 and gives no stat advantage.
- **Wealth** equals cash plus the current reference values of owned non-loan birds plus half the coin cost of purchased perches. Exclude cosmetics, unclaimed purses and pending proceeds. Freeze rankings after settlement. A high sale price cannot increase the reference value.
- **The Golden Egg** goes to the first Crown Final victory with a chicken bred by the same farm. The credits page shows its entire family and every farm it represented. Offer Continue or a new slot. Separately track first sale, first promotion, first upset against a three-win streak, five-win gold medal and *Raised Here*.
- Break cosmetic table ties by shared rank. A sale transfers the competitor and future winnings. Prior trophies, coins and prestige stay with the owner who earned them.

## 08 · A market with actual buyers

Three windows open after fixtures on **days 2, 5 and 8**. There is no countdown and no need for simultaneous real people. Separate selling from bidding so every participant sees the same catalogue.

### Reference value and supply

```text
V = 90 + 10 × (5 − age) + 15 × lifetime drill points
    + 5 × min(best streak, 5) + 20 if lavender barred
```

Apply the final 20 only to the collector combination. Value is a reference, never a guaranteed cash-out. An owner can post one owned bird aged 1–4 per window, keeping at least two current entrants. Pep does not affect eligibility. Loans and birds purchased this season cannot be listed. Any open run on the listing banks **even if unsold**. Show that warning before collecting the five-coin fee. Preserve Pep, age, drills and visual identity on transfer.

Reserve prices are multiples of five from 50% of V rounded up to 125% of V rounded down. If fewer than 12 owners list, the hatchery fills the catalogue to 12. Supply alternates sexes, uses ages 1–2 and basic undrilled shapes, and starts at 75% of V rounded up to five. Unsold hatchery lots leave circulation. Owners can ignore suggestions and browse the entire catalogue. Suggested lots are ranked by roster fit, price and breeding need.

### Settlement contract

1. Prepare a yard expansion, rehome or buy decor before listing. Mark changes final on confirmation. Freeze all listings from the resulting state. Day-eight age and eligibility warnings must describe the next season.
2. Each owner submits **one sealed maximum** on one other lot or passes. A seller may also bid. Never assume its own sale will clear. Validate a free perch or replaceable loan, the full maximum in multiples of five, the reserve and the two-day buffer. Exclude own lots. Apply identical constraints to the 63 rivals.
3. Record every intention before revealing a bid. Discard invalid bids with reasons. Break equal maximums with a seeded per-lot draw among the tied owners, independent of submission order. One valid bidder pays reserve. With two or more, pay the lower of the winner’s maximum and the second-highest valid maximum plus five.
4. Settle all sales together. Charge buyers once. For an owner sale transfer the price minus the rounded-up 10% fee to the seller. The listing fee was already charged. For a hatchery sale remove the full price as a sink. Release holds, transfer the birds and close the catalogue. A new owner can field the bird on the next matchday and can use an eligible fair purchase for breeding that night.
5. Reveal the top three valid caps, winner, price, reason for each simulated bid and fees. Unsuccessful bidders owe zero. A pass leaves no hold. The newspaper may report a record price only from a settled sale.

**Mabel’s bill of sale.** Reserve 100. Nell offers 160, Moss offers 135 and Basil offers 120. Nell pays 140, so 20 of her hold is unused. The owner receives 126 after the 14-coin fee, or 121 net of listing. The combined wallets fall by exactly 19. Mabel keeps the mark of the farm that bred her. A duplicate settlement carrying this lot ID must be rejected.

## 09 · Simulated multiplayer

### The promise to the player

Every farm on the board has a real wallet in this save, a roster, a schedule and a limited view of its neighbors. One human can pause the whole league. Rivals can beat one another, develop recognizable preferences, make bad trades and run out of money. The owner sheet always says **Simulated owner**, with a short SIM label in compact views. No typing indicators, invented human messages, fake online counts or false time pressure.

A spectator can follow any other farm. Opening its result jumps to the underlying heat records. Clicking an auction winner reveals the actual new roster. A named rivalry matters because it changes future behavior within the same action rules.

### Owner personalities

Give the 63 rivals one primary style each. The numbers below are proposed starting values. Risk is 0–100. Bid factor is a percentage of reference value before individual needs. The last behavior resolves close choices. A profile is visible even to an owner who has never met this rival.

| Style and count | Named example | Risk | Bid factor | Observable preference |
|---|---|---:|---:|---|
| 12 tacticians | Moss / Turnip Athletic | 40 | 95 | Save a course specialist for tomorrow and protect narrow table leads. |
| 11 streak chasers | Kit / Red Comb Club | 85 | 105 | Push streaks, enter headline fixtures and accept fatigue. |
| 10 breeders | June / Bellweather | 45 | 100 | Keep an eligible pair and spare perch through fair night. |
| 10 dealers | Basil / Five Barrows | 55 | 85 | List surplus trained birds and wait for discounts. |
| 10 collectors | Nell Button / Velvet Spur | 50 | 105 | Seek new markings and birds with a public history. |
| 10 thrifty owners | Finch / Spare Change | 20 | 80 | Prefer a two-bird rotation, bank early and conserve cash. |

At creation, assign one named example to each style and draw the remaining names without replacement. Each farm gets a small seeded variation of up to five risk points, a favorite skill and a preferred color. The style alters choices, never odds. Roster balance and price matter more than flavor.

### Planning rules for the first implementation

**One engine.** The player supplies commands. Rival planners supply the same command types through a read-only public projection and their own private plan. All commands pass the same validators. Keep rival plans inaccessible to other planners. Exclude uncommitted human choices, hidden caps, future random rolls and interface state from the projection.

| Choice | Baseline policy |
|---|---|
| Bank | Compare a bird’s estimated next-start win probability with the current pot divided by the next pot. Add `(50 − risk) / 500` to the threshold. Add 0.06 if the wallet is below three days’ costs. Bank below threshold. A bird scheduled to sit can hold the run. |
| Select | Estimate match probability for every candidate using published course and current stats against all opposing birds coasting. Weight opponents equally. Predict tomorrow’s best fresh matchup the same way. |
| Rank candidates | Start with today’s estimated win percentage. Add 4 for an active streak if risk ≥65. Subtract 6 for using tomorrow’s unique best entrant if it leads the next option by ≥8 points and playing now would leave it with fewer than three Pep. Add 3 for the style’s favorite skill on a doubled course. Use seeded noise of −2 to +2 once per candidate. |
| Drill | On regular days only, train the best legal reserve toward an upcoming repeated skill if post-drill cash covers three days’ costs plus planned egg money. Attempt on days 1 and 4, and day 6 for tacticians. Limit all players to one drill per day. |
| Whistle | After both entrants lock, compare Coast and every legal heat against an equal mix of rival tactics. Subtract four percentage points from whistle options if tomorrow needs this bird, plus two if the whistled heat has a loss chance above 50%. Choose the highest result. An aggressive owner discounts these penalties by half. |
| Sell | If at least three birds remain before sale, consider the lowest projected contributor for the next two courses. List when cash is below three days’ feed or the bird trails both best fits by ≥8 percentage points. Dealers also list when a replacement would leave their best pair intact. Reserve 90% of V, rounded up to five. |
| Buy | Choose the best positive surplus over reserve from legal lots. Skip if the farm would lose its planned breeding budget. Raise the bid by a bounded amount for need or rivalry, never for knowledge of other bids. |
| Fair night | Prefer an eligible, unrelated pair that covers missing skills. Breeders favor a new pattern on a close call. Expand if needed and affordable at market preparation. Otherwise pass. Retire the oldest surplus age-4 bird if needed for an egg. |

To avoid circular choices, compare banking and entry using morning coasting estimates from the same snapshot. Recompute candidates once after planned banks. If the chosen bird changes, honor any announced banks. Use a keyed tie draw. A missing future course removes the future term. A last-place farm facing 0 coins still follows the ordinary rules.

**Bid example and policy.** Take V times bid factor. Add 20 for a missing breeding sex or 15 for a needed specialist, whichever is larger. Collectors add 15 for a new marking. Add 5 for a rivalry with the **published seller** if that bird previously beat the buyer. Add a seeded −5, 0 or +5 valuation variation. Round down to a multiple of five and cap at the available budget after reserves. Passing is always possible. Never change a cap after observing a human bid. Reason tags such as “Needs Forage” are generated from the actual contribution terms.

### Memory, grudges and the paper

Store at most 12 notable memories per farm. A memory contains event ID, other owner, bird, day, cause and intensity. Maintain a directed rivalry score from 0 to 100 per opponent. Lose a fair final to someone and add 25. Have a streak of three or more broken and add 25. Finish runner-up on a sold lot and add 10 toward the winning bidder. At season rollover reduce each existing score by ten to a floor of zero, then add fair-day events. A score of 30 marks a rival. At 60, pin their next fixture as a grudge match and let the planner preserve its best counter for that course with an extra four-point tomorrow penalty. These scores never enter heat odds.

**What a grudge changes.** Nell finishes second in a sale you win (+10). You then break her three-win run (+25). Her score of 35 marks you as a rival. At rollover it falls to 25, then a fair final loss to you adds 25. At 50 she remembers the rivalry, but the stronger counter-planning rule is still ten points away. Opening the owner sheet shows those events.

**The Daily Cluck** is a local newspaper built from committed events. Rank title wins at 90, former-owner reunions at 80, a broken three-win run at 60, outbid events at 40 and ordinary scores at 10. Add 30 for player involvement and 15 for a pinned club. Pick one lead, up to three briefs and one market line. Suppress repeated event IDs and cap a single farm at two mentions. At least one brief should concern two simulated farms when eligible. Quiet days can run short.

> **MABEL REMEMBERS THE SHORTCUT**  
> Nell Button’s hen edged her former farm 2–1 at the fair. Pennyroyal sold her three days ago for 140 coins. See the bill of sale or watch the last heat.

Publish this template only if the current owner, former owner, match result, time interval and amount match the ledger. This illustrates an alternate result from the worked heat example. Reversing the score needs a different headline. All owner names come from text fields, and a simulation badge sits beside the relevant crest.

### Away time and light social play

- **Return after four hours.** Show up to three unread items from the saved paper, a current scouting tip and an optional cosmetic vignette. Pick from a bounded 0–24 hour bucket. If the clock moves backward, use zero. If nothing happened, recap the last matchup. No invented trades, missed fixtures, training, hunger, income or rating losses. At most one recap per return.
- **Daily Cup, after the core release.** A UTC date and ruleset version define a shared, isolated three-fixture challenge with the same rental birds, opponents and courses. Start on four Pep and use ordinary recovery. Score wins, then heat wins, then total remaining Pep. Allow retries, mark personal bests locally and freeze the date at entry. No career rewards.
- **Share a result.** Copy a short plain-text card with date, ruleset, record and the sequence of selected birds and tactics. A compatible client can replay that sequence from the same fixed seed. Mark it as a shared result. Treat supplied codes as untrusted, cap them at 512 characters, accept only known action tokens and recompute outcomes. Reject incompatible versions explicitly. No global leaderboard or claim of verified competition.

## 10 · Screens and interaction

The yard is the home screen. Show the next useful decision beside a chicken. The first session should work without opening settings, the rulebook or a leaderboard.

| Area | Always visible | Primary interaction | Useful empty state |
|---|---|---|---|
| Yard | Season, day, tier, wallet, next bill, next opponent, roster perches | Compare birds, bank, drill, lock lineup | A cooperative bird explains how it can be replaced. |
| Match | Three heat icons, ground, both birds, Pep, current purse | Choose Coast or a whistle, confirm and watch | Before reveal, show the relevant scouting card. Afterward, the latest replay. |
| League | Standings, promotion line, upcoming rivals, daily paper | Pin an owner, inspect a fixture, switch division | Day one shows the draw and the opening preview. |
| Market | Next window, spendable cash, free perches, listing status | Prepare, list, bid, inspect receipt | Closed windows show recent sales, next date and a watch list. |
| Nest | Parents, relationship check, egg cost, free perch forecast | Preview, confirm at fair night, review the family | Explain which parent, perch or funding is missing. |
| Clubhouse | Crest, honors, Hall, financial history, save status | Rename, export, import, adjust preferences | A blank plaque names the closest achievable milestone. |

### Matchday wireframe

```text
PENNYROYAL FARM                 Season 2   Day 8 / 8         284 coins
County Medley                   Tier final                   Neutral
───────────────────────────────────────────────────────────────────
YOUR HEN                         vs        VELVET SPUR  [SIM]
Mabel   B017   Pep 4/4                     Plum   B122   Pep 4/4
2 wins    18 on the line                   No run

               ① Dash           ② Forage         ③ Flair
Mabel             6                 5               4 + 3
Plum              4                 6               5
               [Whistle]       [Whistle]        [Selected]

[ Coast ]       Win forecast 52.98–60.59%         [Confirm Flair]
A missed whistle uses one more Pep. Your other birds are resting.
```

Before lock, show the change from the current wallet to the lowest possible closing amount. Reveal the difference between the guaranteed fixture purse and the unbanked streak purse. On the final screen, the headline reads **“Mabel won 2–1. Your 32-coin run is safe.”** Expand Why to replay each calculation. Use a single Continue button to advance to the next relevant phase.

### Layout and accessibility

- **Phone, 320–479 CSS pixels.** Keep the wallet, day and next action visible. Stack paired birds into compact comparison rows. Use a bottom bar for Yard, Match, League, Market and More. Nest and Clubhouse are in More with contextual links from the yard. Cards expand inline. A table can scroll horizontally within its region, with the team column pinned.
- **Tablet, 480–1023.** Two-column roster when space permits. Keep comparison numbers aligned. Collapse the newspaper to its lead story.
- **Desktop, 1024 and wider.** Six destinations on a rail, one working area and a narrow column for the next fixture or paper. Limit content width to 1440. Center the arena in its own container. No essential content relies on hovering.
- **Controls.** Use semantic buttons and headings, visible focus, labeled group selections, comfortable 44-pixel touch targets and keyboard equivalents. Never bind Advance to a global key while editing names or bids. Pressing Escape cancels a draft. Restore focus to the opener. Lock a confirm button during writes.
- **Readability.** Target 4.5 to 1 text contrast, 200% text zoom and no color-only rankings. A star, label and number distinguish promotion positions. Announce one concise live result, with optional detailed logs. Give every portrait a text identity. Respect reduced motion. No action requires reaction speed or audio.

### States that need specific copy

| Situation | Example message |
|---|---|
| Held bid | “160 reserved. You can spend 72 more. Unused coins return when this sale closes.” |
| Full coop | “Three perches, three residents. Expand before the next auction or replace a loan bird.” |
| Losing a streak | “Mabel dropped an 18-coin run. She’s home with one Pep. Your banked awards are safe.” |
| Old browser tab | “Another tab advanced this league. Reload the newer save before choosing a lineup.” |
| No persistent storage | “This session can’t save here. Export your farm before closing the tab.” |
| Return | “You left before the fair. Nell is still waiting at the starting line.” |

## 11 · Art direction, motion and sound

**The county fair has its own sports desk.** Printed schedules, team scarves, scuffed timber and prize rosettes frame a bright side-view arena. Use broad silhouettes, dark shapes and a restrained texture layer. The bird is the largest moving subject. The owner crest tells the audience which farm is competing, even after a sale.

| Element | Direction |
|---|---|
| Palette | Newsprint #F7F1E2, feed-sack navy #183346, barn red #AA392A, pasture #386548, ribbon gold #EDB84A. Use gold as fill with dark text. |
| Typography | Bold sports-page serif headlines, readable system sans for instructions and tabular numerals for bids, ratings and scores. Supply local fallbacks. |
| Portrait construction | Separate feet, body, tail, markings, comb, face and removable team scarf. Save parts by ID. A new owner changes the scarf. The plumage, gait and band remain recognizable. |
| Contest sets | One reusable dirt track with foreground props, one audience strip, course-specific interactables and four tiers of dressing. Day eight switches to hanging lanterns. |
| Comedy | A missed cue sends the bird after the wrong judge. For a narrow win the camera finds a single feather over the line. After losing, both birds peck at the scoreboard. |

### Timing and feedback

A typical replay runs 9–12 seconds. Give the matchup one second, each heat roughly two seconds, a short reaction between heats and two seconds for the final stamp. Prepare the state before the first frame. Movement uses planted feet, a forward body lean on acceleration, short airborne arcs over props and a settling tail on landing. Hits and falls have no injury imagery. Define a close heat for presentation as a roll within two percentage points of the threshold. The camera never conceals the cue, score or finish line.

Give the owner 1×, 2×, instant results and replay. Under reduced motion replace pans, bouncing and confetti with three illustrated stills and clear stamps. Muting silences every cue. Short original footsteps, seed rattles, a gavel, a crowd gasp and three cluck families carry the mix. Start sound only on user interaction. Let owners separately lower crowd, chickens and interface cues. The title, six destinations and active races each have a distinct looping theme and ambience. Every decision remains legible when muted.

Each of the 15 special breeds has a distinct sound that plays once per activating heat. Use the recorded ability triggers for replays, separate simultaneous attacks slightly, and keep Classic birds on ordinary footfalls. A visible moving bird occasionally plays a shorter, softer version on a trail contact. Space these sounds across the flock. The Chickens slider controls both, and the Ambience switch also gates automatic farm sounds. Recreate the farm trails along each lane in every heat, with a quiet footfall for each special runner. Keep the larger ability effect and bonus marker conditional. On Fair Night, each special egg has its own emblem, reveal choreography and hatch sound. Skipping or replaying the two-second reveal never changes the hatch result. Owners can preview all three effects from the Farm book.

**Content budget for v1.** Seven course cards, three shared heat behaviors, six quirks, six owner styles, four tier backdrops, eight interchangeable farm crests with palette swaps, four base plumages, two pattern states, a lavender overlay, three combs, three tails and six poses. Prepare at least 64 unique farm and owner name pairs, 160 bird names, 24 fact-checked headline templates and 12 replay gags. Avoid repeated gags over the last three fixtures. User-edited names render as text.

## 12 · Static browser architecture

### Hosting boundary

[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) publishes static HTML, CSS and JavaScript. A project site normally sits under an owner and repository path. The proposed client ships a single entry page, relative asset URLs and hash navigation such as `#/market`. Browser code owns the league. No database server, Discord token, cloud AI, remote profile, matchmaking request or live payment is required.

Use a small TypeScript client with a pure rules module, a semantic DOM interface and SVG or canvas for the arena. Package the game as static assets. The development build may use Node. Playing must require only a browser. The [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) are a reason to keep art local, lightweight and free of transaction services. The current deliverable is a design and rules study. Publication is a separate release action.

| Module | Owns | Must never do |
|---|---|---|
| Rules | Authorization of legal moves, scoring, payouts, age, rollovers | Read wall-clock time, UI state or unseeded randomness |
| Planner | Public observations, private goals, simulated decisions | Access another owner’s sealed intention or future outcome |
| Season engine | Phase transitions, draws, batch settlement, event IDs | Pay from a replay or let render order affect a result |
| Presentation | Screens, photographs, particle cues, accessible summaries | Mutate a wallet or roster directly |
| Storage | Atomic writes, backups, import validation and migration | Replace a valid save with unvalidated input |
| Content | All course definitions, names, visual parts and ruleset data | Inject executable content from a save or shared code |

Keep the pure core independent of the UI. Start on the main thread with measured timings. Move CPU-heavy opponent or history work to a [dedicated Web Worker](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers) if the turn budget is exceeded. The fallback processes the identical commands and emits the same result. No continuous simulation loop is needed.

### Data contract

| Record | Minimum fields |
|---|---|
| Save envelope | format, schemaVersion, rulesVersion, contentVersion, worldSeed, slotId, revision, savedAtUTC, currentPhase, season, day |
| Owner | permanent id, human or SIM controller, name, crest, tier, division, coins, holds, prestige, slots, rosterIds, style, favorite, memories, directed rivalry scores |
| Bird | bandId, displayName, sex, birth season, age, original breederId, ownerId, parentIds, base triple, drill triple, quirk, Pep, pigments, pattern, comb, tail, status, transfer season, run, best run, career counts |
| Fixture | id, course, seats, declared birds, tactics, frozen skill breakdowns, three chances and rolls, winner, ledger references |
| Lot | id, window, seller or hatchery, bird ID, reserve, frozen eligible bids, tie draw, settlement status, price and fees |
| Event | unique id, logical day, phase, kind, owner and bird references, immutable payload, public visibility, source record |
| Ledger row | id, owner, signed integer delta, category, reference, resulting balance. Holds are tracked separately. |
| Archive | compact seasonal tables, former champions, family nodes, historical sale prices, career stamps, pinned stories and snapshot labels |

Use a separate namespace per project and save slot. Store one record per chicken plus compact parent and transfer links. The owner references the chicken ID. Enforce that active ownership and roster membership agree. Use immutable display snapshots for news at the time of an event, with a link to the current name. Never reuse bird IDs.

### Repeatable simulation

Use a pinned integer pseudorandom generator for game events, for example Mulberry32 with unsigned 32-bit operations and a versioned deterministic seed mixer. Derive each draw from a stable tuple of world seed, rules version, season, day, domain, entity ID and draw index. Distinguish schedule, generation, planning, heat, tie, hatch and cosmetic draws. Sort numeric IDs before iterating. Specify unbiased integer mapping and fixture orientation in test vectors. No UI action, screen animation or name change consumes a competition draw. Record completed rolls in the fixture.

```text
commit(slot, expectedRevision, phaseCommand)
  read current committed state and validate phase, seat and revision
  build every owner’s allowed observations from the same snapshot
  generate simulated commands without the human’s pending command
  validate each intention and reserve required funds or capacity
  compute next state and ordered events on a copy
  assert balance, roster, league and one-time settlement invariants
  in one read-write transaction, read the slot revision again
    reject a stale revision
    rotate a backup, store the next state and event references
    advance revision exactly once and close the old phase
  wait for successful transaction completion
  render the saved result or resume the next choice
```

The application can generate the next state outside the database transaction. Only the last revision check and writes belong inside it. Persist a locked lineup and sealed market separately from later decisions. Each payout has a unique ID such as `S03-D05-F012-owner17-purse`. A duplicate command matching an already settled record returns its receipt or a stale-state warning. It cannot mint another purse.

## 13 · Saves, privacy and deployment

### Survive a closed tab

Use [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) for transactional local saves. Offer three career slots with two rolling snapshots each. Save on phase commits, before showing results. Keep optional UI preferences separate. Show a saved check and revision only when storage confirms the transaction.

- **Interrupted write.** Before commit, the old phase is still playable. After commit, reload shows the exact saved reveal or receipt with a Skip button. Never depend on a tab-close handler. If a write fails, pause the new choice, keep the previous good state and offer retry or export.
- **Two tabs.** Use a per-slot [Web Lock](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API) where available. Secondary tabs default to read-only. The atomic revision check also protects browsers without the lock. On conflict, refresh the newer state and discard the stale draft with a visible explanation.
- **Export.** Download a versioned JSON file containing the current save, including its phase and commitments. Offer an optional reminder after a trophy or every fifth season. The export is a user-owned backup. No online account recovers a cleared browser.
- **Import.** Initial input limit 8 MiB. Decode plain JSON only. Validate version, safe integer ranges, field lengths, array limits, ID uniqueness, parent order, roster links, ledger totals, phase legality and bid coverage. Reject future formats. Migrate an older file on a copy, retain a backup and present a preview before choosing an empty slot or confirming replacement. Never execute markup, external URLs or code from a save.
- **Storage pressure.** Browser data is [origin-scoped and normally best-effort](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria). Ask for persistence where available without blocking play. If denied or storage is unavailable, clearly label session-only play and enable download. A repository path alone does not isolate same-origin projects.
- **Bounded history.** Keep full ordinary fixtures for the last two seasons and up to 20 pinned replays. Keep compact championship rows, owner totals, retired career summaries and lineage links. Retain the human’s starred stories. Prune unreferenced low-interest NPC detail first. Preserve the identities behind active parents, titles, player-owned alumni and pins. Benchmark before choosing compression. If a save approaches the import cap, warn and offer archival export before it would become unrestorable.

One league belongs to the current browser profile. A player can move it by exporting and importing. Two copies then diverge. All simulation labels and personal-record disclosures remain visible in imported worlds. Names need no email address and never leave the device unless the player exports or shares them. Ship without trackers. Use local diagnostics and consented playtest exports for tuning.

### Release checklist

1. Build into a clean static output directory containing `index.html`, versioned local assets, game data and scripts. Keep saves, development reports and private configuration outside the build. Use relative imports and URLs that work under `/<repository>/`.
2. Preview from a nested HTTP path. Check a hard refresh on every hash route, mobile orientation, browser back, asset case sensitivity and a second launch with an old save. No root-level server rewrite or server secret should be needed.
3. Publish the static output through a configured Pages source or Actions workflow only when deployment is requested. Smoke-test the actual project URL on a fresh profile and an upgrading profile. Keep the prior build artifact for rollback and never downgrade a newer save in place.
4. After first load the open client should resolve all career actions without network calls. Optional offline **relaunch** is a separate feature requiring versioned cache management. If added, scope a [service worker](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers) to this project and activate updates only at a safe save boundary. Losing connectivity must not advance a phase.

### Proposed performance limits

| Check | Target on a midrange phone | Measure |
|---|---|---|
| First playable yard | Under 3 seconds on a controlled 10 Mbps link | Cold launch through the starter selection |
| Startup bundle | Under 2 MiB transferred before first input | Count entry page, code, visible art and data |
| County resolution | Under 100 ms at the 95th percentile, excluding storage and playback | 1,000 turns with 64 owners and full rosters |
| Commit | Under 250 ms at the 95th percentile | Include revision check, backup and IndexedDB completion |
| Save growth | Under 4 MiB current export after 100 seasons | Include pins, archive and active lots. Also test 250 seasons. |
| Animation | Target 60 frames per second, usable at 30 | Profile the densest fair scene. Reduce particles before movement quality. |

These are engineering targets. The calculations in this document do not measure browser performance of a finished game.

## 14 · What to build and when to stop

The full design is a direction for v1. Build the smallest version that can prove the emotional premise first. No art pipeline or league size can rescue an uninteresting sale.

| Stage | Deliverable | Exit test |
|---|---|---|
| A · Paper trial | Two starter cards, one course card, one rival, a streak marker and a bill of sale. Play a return fixture with the buyer. | A player can explain what they sacrificed in the sale and remembers the bird at the rematch. |
| B · Headless season | Pure engine for 64 owners, heat chances, standings, stamina, auto-bank, player and rival commands, ledger, fixture archive, save round trip. | Same seed and legal inputs reproduce the same records. No invalid roster, duplicate award or missing fixture across 100 automated seasons. |
| C · Playable slice | One eight-team division, seven turns, three courses, two named starters, three rival styles, one day-two auction and one rematch scenario. Include local save, instant results and a compact paper. | Eight of twelve new testers finish the season unaided. At least half can name their buyer or a rival and describe one event involving them. |
| D · Full league | Switch on all eight divisions, cross-division fair, promotion, six styles, all markets, breeding, retirement, cabinet and recovery rules. | Ten-season campaigns complete without a manual repair. A homebred bird can win Crown, retire and remain traceable to both parents. |
| E · Release candidate | Final art and audio, import/export, keyboard and phone flows, bounded history, migration fixtures, performance checks and Pages preview. | Pass the cross-browser, persistence and balancing gates. Fresh and existing profiles can start and resume under a project subpath. |
| Later | Daily Cup, replay codes, alternate starts, new events, expanded family art and optional offline relaunch. | Add only after testing the core career. No scope depends on a multiplayer service. |

**Intentional slice exception.** Stage C uses a small curated schedule to make a same-season reunion likely. Pick an explicit test scenario with an interested buyer still on the schedule and let the sale fail if bids miss reserve. Reuse the same rule functions as the full league. The production world never adjusts buyers, odds or fixtures to force a story.

### Product decisions to validate

| Concern | Test | What to change first |
|---|---|---|
| A single star plays every day | Compare star-only, rotation, thrift and specialist policies on matched seed sets. Flag a policy that beats every alternative by more than five win-rate points across three independent batches. | Adjust Pep recovery or course distribution before increasing random variance. |
| Whistling feels automatic | Count Coast on turns where both orders are legal and ask why the player chose it. If fewer than 15% coast, the rest tradeoff may be invisible. | Show tomorrow’s projected Pep and relevant matchup next to the whistle. |
| Everyone banks immediately | Measure bank and continuation separately for two-win decisions with a start available. If one exceeds 85% in a substantial sample, compare owner objectives. | Test the third purse and headline value independently. |
| Owner behavior seems fake | Hide the names on two profiles and ask players which is a collector or a dealer, then have them inspect a specific purchase. | Improve motive labels and memory links. Avoid additional decorative chatter. |
| Markets seize up | Track owner listings, funded bidders, price versus V, transfer frequency and age of unsold birds. Separate hatchery stock. | Adjust starter supply, listing friction and cash reserve one at a time. |
| A losing farm feels trapped | Start with zero coins and two loan birds. Test a season with only losses, then one with ordinary results. | Keep fixtures free to enter and show a low-cost rebuild plan. |
| Too many transitions | Compare time in menus with time spent choosing. Flag a player needing over five minutes for a normal day after onboarding. | Merge summaries and offer Skip to next decision with an exact preview. |

## 15 · Evidence and verification

### What has already been checked

[Run the accompanying model checks](./design/league-checks.mjs) with `node design/league-checks.mjs` from the project root. The script uses Node’s built-in assertion library. It exercises isolated equations and examples and does not implement the full game.

| Check | Observed result |
|---|---|
| Calendar and moves | 224 distinct divisional pairings, 32 fair pairings, every owner once per day. A sample promotion and relegation preserves eight groups of eight. |
| Worked match | Exactly 529,784 of the 1,000,000 equally likely roll triples give Mabel two or three heats. The independent count agrees with the formula. |
| Bid settlement | 2,601 pairs of maximum bids checked at a reserve of 90, plus solo, tied, below-reserve and worked-sale cases. Payment, fee and returned hold balance. |
| Offspring shapes | All 37 legal base triples and 180 legal ordered one-point moves preserve a total of 15 and the individual bounds. |
| Streak economics | Enumerated all 256 win/loss sequences for two strictly alternating starters in an eight-fixture season under independent 50% outcomes. Results follow. |

### What a streak is worth

This controlled comparison uses a three-bird roster with two birds alternating and the third resting. Across the model, each appearance is a fair coin toss. This deliberately holds matchup skill, fatigue and momentum constant to isolate the purse design. Use an illustrative average placement reward of 19.25 across the eight ranks. Include feed, fixture income and fair auto-banking. Exclude training, purchases, breeding, relief and dues.

| Bank on reaching | Mean streak income | Mean change in coins |
|---|---:|---:|
| Two wins | 20.25 | +63.50 |
| Three wins | 16.50 | +59.75 |
| Four wins | 15.50 | +58.75 |
| Five wins | 15.50 | +58.75 |

Four and five match because neither alternating bird can appear more than four times and the fair banks surviving runs. A five-run badge requires breaking a strict alternating rotation. The three-bird club banking at two can pay for an egg with little room for drills. A fourth resident adds 72 in operating cost over the eight days, turning that illustrative +63.50 into **−8.50** before optional spending. A larger stable needs a reason to exist. This is the most important economy question for the next simulation.

### Acceptance suite for the actual game

1. **Reproducibility.** Store canonical action logs for 20 seasons on fixed seeds. Compare gameplay records across Chromium, Firefox and WebKit. Ignore timestamps and cosmetic preferences. Changing replay speed, browsing records and renaming a bird cannot change match draws.
2. **Equal rules.** Run the same bot policy through a human command path and a simulated seat from the same snapshot. Check legal moves, prices and outcomes. Change only the human maximum bid, then verify all rival maximums stay identical. Change a human whistle and verify the opponent’s commitment stays fixed.
3. **Calendar.** Test three-way standings ties, the top and bottom boundaries and the first season after simultaneous movements. Check exactly one fixture per owner each day and one new tier champion each fair.
4. **Assets.** Every active chicken has one owner. Every wallet change reconciles to the ledger. Owner trades destroy only fees. A failed sale leaves the bird with its owner. A capped roster cannot buy on the assumption of a later sale. Loan replacements and a retired parent’s last egg cannot overfill a coop.
5. **Persistence.** Terminate the tab before and after lineup, auction and fair commits. Restore the exact phase without re-awarding a purse. Race two tabs. Test a malformed import, a newer schema, a full disk, denied storage and a failed migration. Never overwrite a good slot on failure.
6. **Away time.** Advance the device clock by thirty days, move it backward and hide the tab mid-match. Time alone must cause no change in money, Pep, standings, age, auction outcome or gameplay draws. Only the recap and independent Daily Cup date may differ.
7. **Long-run balance.** Simulate at least 100 seeded counties for 100 seasons. Report median and upper-decile money, relief frequency, paying market participants, career lengths, title concentration, favorite strategy, total coin creation minus removal and compressed history size. Investigate if more than 5% of farms need relief in a mature season, fewer than 30% of owner listings clear or over half of owners remain on two loan birds for three consecutive seasons.
8. **Usability.** Test touch, keyboard, reduced motion, muted playback and 200% text. Confirm a new player can find the risk, next feed bill, SIM disclosure and export action. Check narrow phones, desktop and high-resolution screens.

The thresholds are design hypotheses. No claim of retention, market equilibrium or real-player preference follows from the arithmetic.

## 16 · Direction for the first playtest

Put Mabel’s card on the table with an unclaimed 18 coins and a rival’s published wish list. The farm has three birds and enough cash to cover the operating reserve. Show how a good sale could pay for a fourth perch at the next window. The interested rival is still on the fixture list. Keep their bid hidden. Then wait.

The most useful question after the return match is **“Who did you want to win?”** If the player is torn between beating Nell and seeing their old hen succeed, the league has earned its next season.

### Research and design method

Seven specialist sessions ran through Antigravity CLI 1.6.4 with `gemini-4-neon-xhigh` and `--effort xhigh`. The roles covered competition, simulated rivals, economy, chicken development, player experience, persistence and critical review. Their proposals were reconciled into the single ruleset above. The document uses a four-tier structure, a user-advanced calendar, local-only state and fictional coins as design choices. Public hosting and browser claims link to the relevant documentation. Prices, characters, event formats and test targets are original proposed content.

The handoff includes the Markdown source, a browser reading edition and the executable arithmetic checks. It does not include a running league, live multiplayer, a published site or player test results.

