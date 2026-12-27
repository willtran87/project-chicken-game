# Season investments and Counter

This report covers the original investment release. The [Heritage and auction update](./auction-balance.md) supersedes these breeding and auction figures.

**Foraging and egg-gathering farms kept about 450 coins at year-end when they used the new options.** With all nine projects built, the same strategies previously kept about 770–792 coins. The three working farms finished within 0.3 percentage points of each other in race wins when they invested. A farm can still choose to accumulate money.

These are simulated careers. The tests measure how the rules respond to specific choices. They cannot predict how often people will buy each option or how enjoyable it feels.

## What the coins buy

[Desk → Season](./season-investments.png) opens in season three. Entering the Relay Shield for 55 asks the player to rotate winners and cover all three skills. It rewards prestige, a breeding stamp and a farm trophy. The sports clinic trades 30 coins for a single timely recovery of 2 Pep each season. A Heritage egg costs 70 extra and can preserve a line after a parent retires. It uses the normal egg slot, requires a qualifying retiree and is paid for only on hatch. A retiree can contribute once. The [player guide](../README.md#season-investments) covers eligibility and timing.

## Mature farms

The [career simulation](../tests/farm-strategies.cjs) ran seven strategies across the same 64 counties for 20 seasons, totaling **8,960 farm seasons**. The table averages seasons 11–20, with 640 farm seasons per row and 5,120 player races per row. The non-spending controls reproduce the [previous career balances](../tests/before-investments.json). Both sides used the same daily work, contracts, league planner, construction, Cup play, training, recruiting and fair-night rules. The separate Rest control uses fewer activities and is included in the [full output](../tests/before-market-stars.json).

| Farm and strategy | Coins at close | Closes above 750 | Mean dues | New spending | Race wins | Seasons with a hatch |
|---|---:|---:|---:|---:|---:|---:|
| Forage | 791.55 | 66.41% | 73.63 | 0 | 55.78% | 43.13% |
| Forage with investments | 451.33 | 0.31% | 4.27 | 83.63 | 59.84% | 98.28% |
| Gather eggs | 769.68 | 62.81% | 69.00 | 0 | 56.00% | 44.53% |
| Gather eggs with investments | 446.65 | 0% | 3.50 | 84.80 | 59.92% | 97.81% |
| Care | 505.47 | 7.19% | 18.32 | 0 | 57.87% | 47.03% |
| Care with investments | 353.70 | 0% | 0.38 | 43.02 | 60.10% | 81.88% |

New spending is the entry fee, treatment and Heritage surcharge averaged over all measured seasons. It excludes normal egg costs. Coins at close include the effect of hatching, roster changes, income and county dues. No invested farm required feed relief during the measurement period.

The test entered the Relay Shield with at least 420 opening coins. In those seasons, it used the clinic at 0–2 Pep with at least 230 spendable coins. It tried a Heritage pairing only when the normal fair planner had no valid active pair, the lab was installed and at least 300 coins were spendable. These are test budgets. In play the regular feed reserve applies. Forage and egg farms won roughly 79% of the Shields they entered. Care farms entered less often and won roughly 72% of their attempts.

### What each purchase changed

An [additional 3,840 farm seasons](../tests/before-market-stars.json) isolated each choice on the same Forage seeds and budget rules. All rows use seasons 11–20.

| Available purchase | Coins at close | Race wins | Seasons with a hatch |
|---|---:|---:|---:|
| None | 791.55 | 55.78% | 43.13% |
| Relay Shield only | 653.73 | 55.78% | 43.13% |
| Sports clinic only | 719.80 | 56.29% | 43.13% |
| Heritage egg only | 607.72 | 60.31% | 97.81% |
| All three | 451.33 | 59.84% | 98.28% |

The Relay Shield consumed surplus and awarded trophies without changing the planner’s race win rate. The planner never deliberately switched its lineup to earn the Shield. Recovery produced a small change in win rate. A human coach could save treatment for a specific fixture.

**Heritage was the strongest purchase for this planner.** It enabled more fair-night hatches and accounts for most of the improvement in league results. A developed income farm could fill the annual egg slot almost every season. That makes preserving a favorite line easier and reduces the pressure to buy a partner at auction. The main question for playtesting is whether players still find it worthwhile to scout breeding stock. The test planner skips auction bidding and tries the hatchery for replacements, so it cannot establish that Heritage beats a good auction strategy.

## Calling Counter

The [live menu](./coach-counter.png) shows heat odds against both possible rival decisions. Counter gives +6 when the rival whistles in the same heat and +2 otherwise, up from +5 and +1. The regular whistle gives +3. When the rival can no longer whistle, the live menu disables Counter. A stored replay keeps its original boost.

The [opening run](../tests/opening-results.json) tested 40 policies on 420 shared seeds, totaling 16,800 seasons and 134,400 player races. On those seeds, routine Counter use rose from **45.74% to 47.26%** in race wins. Routine Whistle won 47.14%. The routine simulation chooses a heat in advance and makes no use of live information.

A [larger paired run](../tests/counter-results.json) used 2,100 shared seeds, eight races per opening and 16,800 player races per strategy. Each timed strategy holds through two heats where possible and only whistles if the score is tied. The Counter strategy substitutes Counter only when the rival has the Pep and an unused whistle. Both use public information.

| Opening strategy | Race wins | Promoted | Cash before fair |
|---|---:|---:|---:|
| Routine Whistle | 47.52% | 19.67% | 408.26 |
| Routine Counter | 47.63% | 18.90% | 408.48 |
| Timed Whistle | 49.42% | 21.57% | 413.66 |
| Timed Counter | 50.15% | 22.33% | 415.69 |

Timing accounted for most of the gain. **Counter added 124 net wins** over the timed Whistle control, an improvement of 0.738 percentage points. The approximate paired 95% interval is +0.53 to +0.95 points, using the difference in eight-race win rates within each seed. The 50.15% figure covers all races in the strategy, including races where the coach never used Counter.

## League and market checks

The [league control](../tests/before-market-stars.json) covered 100 counties over 100 seasons and 2,560,000 fixtures. The regular planner stays out of optional purchases and special calls. This test checks the surrounding economy. Over the second half, 83.95% of owner listings sold, 0.60% of farm seasons involved three consecutive all-loan years, and no feed relief was needed. The [second auction run](../tests/before-market-stars.json) covered another 28 counties over 40 seasons, including 1,680 mature auctions. Owner listings cleared at 82.66%.

## Screen space

In Chromium at 390 × 844, opening a fresh career produced the following dialog heights in CSS pixels. The [type grid](./type-grid.png) keeps all 15 chickens on one screen. Selecting a chicken opens its recipe and colors. Projects are grouped three at a time.

| View | Previous content height | New content height |
|---|---:|---:|
| Work | 1,477 | 559 |
| Hatchery | 1,759 | 680 |
| Types | 3,050 | 684 |
| Projects | 1,526 | 593 |
| Help | 2,314 | 585 |

At 320 × 640, the matchup can expand on demand, race choices and the next-day button remain visible, and the auction shows two lots at a time. Expanded details, lengthy profiles, small heights and larger text settings can still require scrolling. [Season desk checks](../tests/season-desk.cjs) and [short-screen checks](../tests/compact.cjs) exercise the actual browser controls.

## Reproduce

Run from the project directory with Node. Each command prints its results as JSON.

```sh
node tests/farm-strategies.cjs 64 20
node tests/farm-strategies.cjs 64 20 single
node tests/opening.cjs 420
node tests/opening.cjs 2100 lateCounter lateWhistle counter training
node tests/balance.cjs 100 100
node tests/balance.cjs 28 40
```
