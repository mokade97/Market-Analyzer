# bt5y/VARIANTS.md — register of every backtest variant tried (#367)

Rule: anything whose result influenced a parameter, filter, exit or symbol choice is a trial and counts towards N in
`significance.py` (`EXTRA_TRIALS=<rows below not already in mc_results.json>`). Append, never delete.

| date | where | variant family | count | note |
|---|---|---|---|---|
| 2026-11 | lens.backtest / mc.js | sym × TF grid (20 × 3), 20 windows | 60 | in mc_results.json (N) |
| 2026-11 | evidence149 | concept filters (cisd_trigger, sweep, crt T1/T2, fvg, ob) | ~12 | per-concept avg R tables, REPORT_partA |
| 2026-11 | Studio (manual) | SL 1.0/1.5/2.0×ATR × TP 1.5/2/3 × trail 0/2 | ~18 | #358 acceptance runs |
| 2026-12 | #362 | nextOpen 0/1 × slip 0/0.05 % | 4 | |
| 2026-12 | #368 | timeStop 0/10/20 × volStop 0/2/3 (planned) | 9 | not yet run — add results here |
| | | **EXTRA_TRIALS to pass** | **≈40** | 12+18+4+(9 when run) — rounded |

## Holdout (frozen)
- **2026-06-01 → 2026-11-30** (last 6 months of the 5-year data) is the holdout. Do NOT tune on it. Report it once per release in REPORT_partA as "holdout avgR / PF / n" next to the in-sample numbers.
- Symbol list = top-20 by OKX swap volume on 2026-11-30 (survivorship: delisted/renamed pairs during 2021–26 are not included → results are biased upward for small caps; majors unaffected).
- Data snapshot: bt5y/data/*.json, sha256 of the directory listed in fetch.log on each refresh.
