# Heritage breeding and late-game auctions

**Auction recruits became parents in 45% of mature seasons** in the strategy that bids for a missing partner and uses Heritage as a fallback. That strategy averaged 80.4% of seasons with a hatch, compared with 63.4% for the same farms skipping auctions. The fixed-price Hatchery remains competitive. The advantage of the auction is choosing a specific recipe or established racer and earning a Market Star.

## New decisions

- **Heritage.** A successful Heritage egg now makes the lab rest for the next two fairs. A season 3 Heritage hatch makes season 6 the next opportunity. The 70-coin surcharge, qualifying Hall parent and lifetime limit of one pairing per retiree remain. Choosing a retiree, switching to active parents or skipping does not start the wait. Old plans still work. Completed hatches in older saves are exempt from the new wait.
- **[Auction → Pairs](./auction-pairs.png).** Select a target egg to see compatible birds and the active mate that makes the recipe possible. The list excludes loans, birds too old to breed, parent–offspring pairs, siblings, half-siblings and the player's listing. Inherited traits and drills count. The bid form estimates space and cash at the proposed maximum. [Winning receipts](./market-egg-plan.png) let you save a pair for the fair.
- **[Market Star](./market-star.png).** Starting with season 3 purchases, win a league race with an auction recruit, then hatch an egg with that bird and an active partner. Save 20 coins and gain 5 prestige. The offer expires after the following fair or when the bird ages out. One award per purchase, one per egg. A day-eight recruit can race next season if still eligible. The benefit excludes direct Hatchery purchases and Heritage eggs.

## Results by farm job

The farm model ran **25 strategies × 64 shared county seeds × 20 seasons**, or 32,000 farm seasons. Each row measures seasons 11–20, giving 640 farm seasons and 5,120 league races. The same jobs, contracts, training, league planner, project rules and fair budgets apply to each comparison. All three invested controls finished construction. The [archived results](../tests/before-market-stars.json) supply the old Heritage rates.

| Farm job | Old Heritage, no bids | New Heritage, no bids | Bidding without Heritage | Bidding with Heritage | Cash at close with both | Race wins with both |
|---|---:|---:|---:|---:|---:|---:|
| Forage | 98.28% | 64.22% | 73.75% | 83.59% | 451.54 | 59.98% |
| Gather eggs | 97.81% | 63.75% | 74.69% | 84.53% | 431.96 | 58.75% |
| Care | 81.88% | 62.19% | 66.41% | 73.13% | 292.51 | 57.19% |

The first four numeric columns measure seasons with a hatch. With both options, Heritage accounted for a hatch in 19.38%, 19.22% and 10.47% of seasons respectively. The breeding limit gives active birds a larger role. No farm combining bids and Heritage finished above 750 coins or needed feed relief. The no-bid income controls retained about 533–539 coins. Skipping every optional purchase can still build up a large balance.

## What a bid contributed

| Farm job with Heritage | Seasons with a bid | Seasons with a win at auction | Mean price paid | Starts by recruits | Seasons with a recruit as parent | Market Star redeemed |
|---|---:|---:|---:|---:|---:|---:|
| Forage | 19.53% | 16.09% | 154.66 | 10.88% | 47.50% | 10.00% |
| Gather eggs | 18.28% | 15.31% | 155.71 | 11.15% | 46.56% | 8.91% |
| Care | 29.69% | 17.19% | 150.55 | 10.94% | 41.09% | 6.41% |

Across these 1,920 measured seasons, farms won **311 of 767 bids**. A purchase can contribute to multiple seasons. Starts measure the share of player league races started by a recruit. Parent and Market Star columns measure the share of all mature seasons. A recruit is a bird acquired through the tested partner-shopping strategy. Existing day-one replacements are excluded from these counts.

## Alternatives

The following results pool the three farm jobs equally. Each strategy has access to Heritage except the first. Discoveries count first hatches of a type in each career during the second half.

| Partner strategy | Seasons with a hatch | Race wins | Coins at close | New type discoveries |
|---|---:|---:|---:|---:|
| Auction without Heritage | 71.62% | 58.11% | 409 | 1,207 |
| Auction with Heritage | 80.42% | 58.64% | 392 | 1,233 |
| Hatchery Classic for 115 | 82.86% | 59.59% | 393 | 1,061 |
| Hatchery special for 155 | 81.36% | 58.89% | 384 | 1,255 |
| Auction with extra bids for new recipes | 80.78% | 58.50% | 390 | 1,226 |

Classic partners were the cheapest reliable way to fill a missing slot. Auction farms discovered more types than Classic buyers. Buying a rotating special did just as well overall as using auctions. The auction can supply trained racers and rarer types directly. Scouting a particular recipe is more useful than bidding on every available novelty. These samples do not establish a meaningful difference between closely ranked strategies.

**Watch Care farms.** They had less spare cash and won fewer bids per attempt. With both options, they finished 0.94% of seasons with only loan birds. They still maintained a 57.19% race win rate. Player testing should check how often the right partner is affordable when a specific rare recipe is the goal.

## Reproducible checks

The [farm strategy runner](../tests/farm-strategies.cjs) starts each career with normal funds. All active strategies use the same day-one replacement rule, including fixed-price special recruits for small flocks or loans. Starting in season 3, the partner strategies look for a missing active pair at each auction, with at most one additional purchase per season. Bids are capped at 175, normally appraisal plus 20, cover the reserve, and retain at least 120 spendable coins after feed. The Hatchery comparison uses the same budget and timing. The collector can also bid for a new recipe when holding at least 520 coins. No strategy reads sealed rival bids or future rolls.

The career tests include [seven base strategies](../tests/farm-strategies-results.json), [three individual investments](../tests/individual-investments.json), [nine partner policies](../tests/market-strategies-results.json) and [six scouting comparisons](../tests/scout-results.json). Repeating the nine partner policies returned identical results. The scripts use the normal racing planner, which does not deliberately chase the Market Star. The results describe simulated careers. Player behavior may differ.

The [league run](../tests/balance-results.json) covered 2,560,000 fixtures across 100 counties and 100 seasons. The ordinary league planner bids on day two and does not use Heritage. In seasons 51–100, 230,651 of 275,042 owner listings sold (83.86%, previously 83.95%). Listings included 1,308 Celestial Dragons and 1,426 Eclipse Phoenixes. Prolonged all-loan dependence was 0.57%, with no feed relief. The [second market run](../tests/auction-results.json) measured 81.58% owner sell-through across 1,680 mature auctions.

```sh
node tests/market-star.cjs
node tests/farm-strategies.cjs 64 20
node tests/farm-strategies.cjs 64 20 single
node tests/farm-strategies.cjs 64 20 market
node tests/farm-strategies.cjs 64 20 scout
node tests/balance.cjs 100 100
node tests/balance.cjs 28 40
node tests/auction-pairs.cjs http://127.0.0.1:8563/project-chicken-game/ chromium 390
```

See also the [previous investment and Counter report](./season-balance.md).
