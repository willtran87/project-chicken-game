# Farm desk balance report

This report covers the build before season investments and the Counter revision. See the [latest results](./season-balance.md) for the new comparisons.

The biggest change is the value of a third chicken. A trained pair won **47.14%** of opening races. Adding a fixed-price Classic raised that to **51.61%** and adding a special raised it to **52.44%**. Both routes left the farm with fewer coins for improvements. A reserve can move to pasture on fair night, freeing the perch for the next generation.

## League economy

The [league test](../tests/balance.cjs) ran 100 seeded counties for 100 seasons each, totaling 2,560,000 fixtures. The same seed list and planning rules were used for the comparisons. Each human seat followed the morning, whistle and breeding planners, skipped listings and tried the first affordable lot on day two. The other 63 seats used their own strategies. Activity measures use seasons 51–100. Wallet quantiles use the final balances. [Original measurements](../tests/before-homestead.json) and [new results](../tests/balance-results.json) contain the underlying counts.

| Metric | Before | After |
|---|---:|---:|
| Simulated racers coasting when they could whistle | 0.55% | 17.53% |
| Simulated starters banking at two wins | 45.74% | 34.20% |
| Owner listings sold | 34.07% | 83.95% |
| Farm seasons with at least one auction purchase | 24.71% | 59.51% |
| Farm seasons on loans alone for three or more consecutive seasons | 32.95% | 0.60% |
| Farm seasons needing feed relief | 0% | 0% |
| Median final coins | 644 | 504 |
| 90th percentile coins | 1,017 | 836 |
| Net change across 6,400 wallets | +1,787,151 | +1,157,420 |
| Average retirement age | 4.90 | 4.97 |
| Average share of a county’s titles held by its top farm | 3.54% | 3.46% |
| Mean final save in gzip bytes | 144,228 | 266,939 |
| Celestial Dragon hatches at rival farms | 0 | 877 |
| Eclipse Phoenix hatches at rival farms | 2 | 866 |
| Total hatches at rival farms | 78,319 | 166,589 |

The league cleared the design document’s thresholds for trade, relief and prolonged loan dependence. The 15% coaching threshold is a prompt for human playtests. The figure here describes simulated decisions only. Larger flocks still win more often. The win rates for two through five active birds were 45.78%, 52.31%, 54.13% and 55.17%. These compare different farms and do not isolate the effect of buying an extra bird.

Average titles per rival were 7.63 for breeders, 7.61 for tacticians, 6.92 for streak chasers, 6.22 for collectors, 4.78 for dealers and 3.92 for thrifty farms. Trade increased the amount of saved ancestry and transfer history. The larger compressed save merits monitoring in very long careers.

A separate [auction run](../tests/auction-results.json) used 28 counties over 40 seasons and compared 1,680 mature bidding windows. Markets with at least eight bids on one lot and none on another fell from 1,666 to 561. Empty lots fell from 53.84% to 16.86%. A 130-coin day-two cap won only 35 of 420 opening bids, up from 12. The fixed-price hatchery gives a reliable alternative for a player with 115 spendable coins.

## First season

The [opening test](../tests/opening.cjs) ran 38 strategies on the same 420 seeds, totaling 15,960 campaigns and 127,680 player fixtures. The results include day eight. Promotion uses the seven league days. The seed repeats across strategies, so the observations are paired. The scripts never read the rival’s hidden order or upcoming rolls. The [archived opening output](../tests/before-investments.json) includes paired uncertainty against the course-fit policy. Differences below roughly one percentage point deserve additional testing.

- **Course fit** chooses the starter with the best summed course skills, with allowances for Pep and streak. The usual whistle chooses the heat with the best average forecast over legal rival moves. The default banks at two wins.
- **Training** drills the idle founder on each of the first two days, teaching Mabel Dash and Barnaby Flair. The Forager policy teaches both birds Forage. Buy policies bid for the highest base Forage lot on day two, capped at 200 unless labeled 130. Both combines buying with training.
- **Work, eggs and care** add the corresponding shift and contract to training. With two starters the first two drills occupy the only reserve. Care sacrifices cash for recovery. Its 50.03% win rate exceeds the 47.14% training result, while gathering eggs leaves about 18 more coins at the next opener.
- **Calls** use the named signal whenever legal and the regular whistle otherwise. Sprint won 47.95%, Pace 47.26%, Focus 47.20% and Counter 45.74%. Counter is a prediction tool. This policy makes the same call whenever available, without waiting to see whether the rival already whistled. Comparing the special recruit with and without forced signatures showed only a 0.03 point difference. The available signature heat still matters for a specific race.
- **Recruit and special** buy the better base Forage bird from the two fixed-price sexes on day three. Signature adds the special call. Cup combines training, foraging and a bracket attempt with the most rested bird. Mixed adds the special recruit and signature calls to Cup. Ranch uses Forager drills, a Classic recruit, egg gathering and the Cup. Recovery switches Mixed to care.
- **Fair night** moves the third bird to pasture before testing the founders’ actual eligibility. The script hatches when possible, spending a stamp if available. Cash is measured before hatching. Next cash includes the egg and county dues. A dash means the policy was introduced with this update. Both win columns and the promotion and hatch columns are percentages.

| Policy | Old wins | Wins | Promoted | Cash | Hatched | Next cash |
|---|---:|---:|---:|---:|---:|---:|
| fit | 41.31 | 40.6 | 14.29 | 428 | 100 | 367.96 |
| Mabel | 32.82 | 32.53 | 4.76 | 404.18 | 100 | 344.18 |
| Barnaby | 32.44 | 32.59 | 4.52 | 403.98 | 100 | 343.98 |
| alternate | 40.6 | 40.36 | 11.43 | 426.61 | 100 | 366.59 |
| coast | 39.25 | 38.6 | 9.29 | 422.07 | 100 | 362.05 |
| first | 41.04 | 40.45 | 13.57 | 427.4 | 100 | 367.38 |
| last | 41.55 | 41.64 | 13.81 | 430.26 | 100 | 370.21 |
| risk | 41.46 | 40.89 | 15 | 422.83 | 100 | 362.75 |
| third | 41.25 | 40.8 | 14.76 | 424.92 | 100 | 364.88 |
| training | 47 | 47.14 | 19.52 | 407.29 | 100 | 347.29 |
| builder | 47.17 | 46.93 | 19.29 | 366.04 | 100 | 306.04 |
| buy130 | 41.55 | 41.16 | 14.76 | 416.96 | 100 | 356.93 |
| both130 | 47.17 | 47.35 | 20 | 395.26 | 100 | 335.26 |
| buy | 46.81 | 46.19 | 19.52 | 268.05 | 99.76 | 208.19 |
| both | 51.55 | 52.02 | 28.81 | 245.1 | 98.33 | 186.1 |
| forager | 48.66 | 48.51 | 20.71 | 410.42 | 100 | 350.41 |
| forager2 | 46.88 | 46.73 | 17.86 | 365.12 | 100 | 305.12 |
| rotateDash | 43.77 | 43.81 | 16.19 | 397.3 | 100 | 337.3 |
| show | 45.13 | 45.45 | 17.62 | 402.04 | 100 | 342.04 |
| rosette | 44.91 | 44.97 | 19.05 | 400.37 | 100 | 340.37 |
| foragebuy | 49.91 | 50.51 | 25 | 239.03 | 98.57 | 179.89 |
| foragefirst | 49.05 | 48.9 | 22.38 | 411.87 | 100 | 351.86 |
| foragelast | 48.75 | 48.78 | 23.33 | 411.22 | 100 | 351.22 |
| foragecoast | 43.25 | 42.53 | 12.38 | 394.29 | 100 | 334.29 |
| work | — | 47.14 | 19.52 | 446.35 | 100 | 386.26 |
| eggs | — | 47.14 | 19.52 | 447.64 | 100 | 387.55 |
| care | — | 50.03 | 25.24 | 429.21 | 100 | 369.21 |
| sprint | — | 47.95 | 20.95 | 408.74 | 100 | 348.74 |
| pace | — | 47.26 | 22.38 | 408.22 | 100 | 348.22 |
| focus | — | 47.2 | 19.05 | 407.55 | 100 | 347.55 |
| counter | — | 45.74 | 18.33 | 402.93 | 100 | 342.93 |
| recruit | — | 51.61 | 31.67 | 281.29 | 100 | 221.29 |
| special | — | 52.44 | 31.67 | 243.57 | 99.29 | 184 |
| signature | — | 52.47 | 31.9 | 243.66 | 99.29 | 184.09 |
| cup | — | 46.16 | 18.57 | 450.1 | 100 | 389.99 |
| mixed | — | 51.43 | 28.57 | 291.59 | 100 | 231.59 |
| ranch | — | 50.24 | 24.29 | 321.88 | 100 | 261.88 |
| recovery | — | 52.47 | 31.43 | 265.11 | 99.29 | 205.54 |

Mixed campaigns completed 84.29% of contracts, earned a breeding stamp in 69.05% of seasons, took the Cup in 12.14% and hatched in all 420 cases. Their 51.36 coins of extra income include the Cup and contract. The Cup paid extra coins while drawing Pep away from league fixtures. A three-round bracket with equally matched entrants would give each farm a 12.5% title chance.

## Established farms

The [career test](../tests/farm-strategies.cjs) ran four policies on 64 shared seeds for 20 seasons. [Archived farm results](../tests/before-investments.json) average seasons 11–20, or 640 farm seasons per policy. All follow the same league planner, use the hatchery for replacements, expand the coop when affordable, and make space for breeding. Each active policy also buys projects, uses its chosen shift and contract, attempts the Cup with a reserve, uses signature calls when possible and spends stamps and lab focus on eligible eggs. The comparison with the first row measures that whole package. Comparisons among the last three rows vary the farm job.

| Policy | Wins | Contracts completed | Cup titles | Eggs hatched | Extra coins per season | Mean closing wallet |
|---|---:|---:|---:|---:|---:|---:|
| League and breeding | 51.21% | — | — | 36.41% | 0 | 284.97 |
| Forage | 55.78% | 89.22% | 12.66% | 43.13% | 89.95 | 791.55 |
| Gather eggs | 56.00% | 85.16% | 12.34% | 44.53% | 86.29 | 769.68 |
| Care | 57.87% | 88.59% | 10.16% | 47.03% | 23.39 | 505.47 |

The earlier three-shift contracts completed every time in the mature tests. Requiring three matching heat wins brought completion down to 85–89%. Care now stands out for wins and foraging for income. All three active routes averaged nine installed projects by the mature period. Income routes paid roughly 69–74 coins in dues per season. Once construction ends, cash has fewer uses. Late-game spending choices, the low-budget auction experience and informed use of Counter are the next playtest priorities.

These simulations describe specific strategies. They cannot establish player enjoyment, retention or a best strategy. The Daily Cup remains an isolated shared-seed challenge. Its scores have no effect on the career economy.

## Reproduce the measurements

Run with Node from the repository root. The first two commands differ in sample size and retain the same market rules.

```sh
node tests/balance.cjs 100 100
node tests/balance.cjs 28 40
node tests/opening.cjs 420
node tests/farm-strategies.cjs 64 20
node tests/loop.cjs 500
node tests/homestead.cjs
```
