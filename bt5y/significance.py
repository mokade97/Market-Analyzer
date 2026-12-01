#!/usr/bin/env python3
"""bt5y/significance.py — #366 backtest significance (TokIO / Bailey & López de Prado style), stdlib + numpy only.

Input : bt5y/mc_results.json  (20 random windows ("reps") × 20 symbols × 3 TFs; per run: engine avg_r, n, pf …)
Output: bt5y/SIGNIFICANCE.md  + stdout summary

What is computed (all at WINDOW level — we do not store per-trade series in mc_results):
 1. Variant matrix  M[rep, variant]  = avg R per trade of variant (sym|tf) in window rep.  N variants = 60.
 2. Deflated Sharpe Ratio (DSR) per variant: SR = mean/sd over windows; SR0 = expected max SR of N unskilled
    variants (Bailey & LdP 2014); DSR = Φ((SR−SR0)·√(T−1) / √(1 − γ3·SR + (γ4−1)/4·SR²)).  DSR ≥ 0.95 ⇒ edge survives
    the multiple-testing haircut.
 3. Probability of Backtest Overfitting (PBO) by CSCV (Bailey et al. 2017): windows → S blocks, all C(S,S/2) IS/OOS
    splits; pick the IS-best variant, read its OOS rank → logit; PBO = P(logit < 0).  PBO > 0.5 ⇒ selection is noise.
 4. Breakeven cost: the extra round-trip cost (in % of price) that drives pooled avg R to 0 for the top variants, using
    the engine's cost→R conversion (cost% / (SL ATR% ≈ 1.5·ATR/price)).  Needs the ATR% we log per TF; approximated by
    the median |R| in price terms from mc meta when absent.
 5. One-bar lookahead self-check: documented as a code assertion (entry uses k[i].c or k[i+1].o; signal at i uses bars
    ≤ i).  Re-verified by tests/run.js 'nextOpen' test; listed here for the checklist.
Number of trials (N) must include EVERYTHING tried, not just what is in the file — see bt5y/VARIANTS.md (#367).
"""
import json, math, itertools, statistics as st, sys, os
import numpy as np
ROOT = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(ROOT, 'mc_results.json')))
runs = D['runs']
EXTRA_TRIALS = int(os.environ.get('EXTRA_TRIALS', '0'))  # variants tried elsewhere (VARIANTS.md) but not in this file

# ---- 1. variant matrix -------------------------------------------------------------------------------------------
variants = sorted(set((r['sym'], r['tf']) for r in runs))
reps = sorted(set(r['rep'] for r in runs))
idx = {v: j for j, v in enumerate(variants)}
M = np.full((len(reps), len(variants)), np.nan)
Ncnt = np.zeros(len(variants))
for r in runs:
    e = r.get('engine') or {}
    if e.get('n', 0) >= 3 and e.get('avg_r') is not None:
        M[r['rep'], idx[(r['sym'], r['tf'])]] = e['avg_r']
        Ncnt[idx[(r['sym'], r['tf'])]] += e['n']
keep = np.sum(~np.isnan(M), axis=0) >= 8
M = M[:, keep]; variants = [v for v, k in zip(variants, keep) if k]; Ncnt = Ncnt[keep]
T, N = M.shape
Mf = np.where(np.isnan(M), np.nanmean(M, axis=0), M)  # fill rare gaps with the variant mean (conservative for CSCV)

# ---- 2. DSR ------------------------------------------------------------------------------------------------------
def Phi(x): return 0.5 * (1 + math.erf(x / math.sqrt(2)))
def Zinv(p):  # Acklam approximation, enough here
    a=[-3.969683028665376e+01,2.209460984245205e+02,-2.759285104469687e+02,1.383577518672690e+02,-3.066479806614716e+01,2.506628277459239e+00]
    b=[-5.447609879822406e+01,1.615858368580409e+02,-1.556989798598866e+02,6.680131188771972e+01,-1.328068155288572e+01]
    c=[-7.784894002430293e-03,-3.223964580411365e-01,-2.400758277161838e+00,-2.549732539343734e+00,4.374664141464968e+00,2.938163982698783e+00]
    d=[7.784695709041462e-03,3.224671290700398e-01,2.445134137142996e+00,3.754408661907416e+00]
    pl=0.02425
    if p<pl: q=math.sqrt(-2*math.log(p)); return (((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)
    if p>1-pl: q=math.sqrt(-2*math.log(1-p)); return -(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)
    q=p-0.5; r=q*q; return (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1)
EG = 0.5772156649
SR = np.nanmean(M, axis=0) / np.nanstd(M, axis=0, ddof=1)
Ntr = N + EXTRA_TRIALS
sr0 = math.sqrt(np.var(SR, ddof=1)) * ((1 - EG) * Zinv(1 - 1 / Ntr) + EG * Zinv(1 - 1 / (Ntr * math.e)))
rows = []
for j, v in enumerate(variants):
    x = M[:, j][~np.isnan(M[:, j])]; t = len(x)
    m, s = x.mean(), x.std(ddof=1); sr = m / s if s > 0 else 0
    g3 = float(((x - m) ** 3).mean() / s ** 3) if s > 0 else 0
    g4 = float(((x - m) ** 4).mean() / s ** 4) if s > 0 else 3
    den = math.sqrt(max(1e-9, 1 - g3 * sr + (g4 - 1) / 4 * sr * sr))
    dsr = Phi((sr - sr0) * math.sqrt(t - 1) / den)
    psr0 = Phi(sr * math.sqrt(t - 1) / den)  # vs SR*=0, no haircut
    rows.append(dict(sym=v[0], tf=v[1], windows=t, trades=int(Ncnt[j]), avgR=round(m, 3), sdR=round(s, 3), SR=round(sr, 3), PSR=round(psr0, 3), DSR=round(dsr, 3)))
rows.sort(key=lambda r: -r['DSR'])

# ---- 3. PBO (CSCV) ------------------------------------------------------------------------------------------------
S = 8 if T >= 16 else (T - T % 2)
blocks = np.array_split(np.arange(T), S)
logits = []; oos_best = []
for comb in itertools.combinations(range(S), S // 2):
    isx = np.concatenate([blocks[i] for i in comb]); oosx = np.concatenate([blocks[i] for i in range(S) if i not in comb])
    perf_is = Mf[isx].mean(axis=0); perf_oos = Mf[oosx].mean(axis=0)
    j = int(np.argmax(perf_is))
    rank = (perf_oos < perf_oos[j]).sum() / (N - 1)  # relative OOS rank of the IS winner (0..1)
    w = min(max(rank, 1e-6), 1 - 1e-6); logits.append(math.log(w / (1 - w))); oos_best.append(perf_oos[j])
logits = np.array(logits)
PBO = float((logits < 0).mean())
oos_mean = float(np.mean(oos_best))

# ---- 4. breakeven cost (approx.) -------------------------------------------------------------------------------
# engine costs: 0.3 % round trip already deducted; cost in R = cost% / R% where R% = 1.5·ATR/price. Typical ATR/price by TF (crypto, 2021–26): 1H ≈ 0.6 %, 4H ≈ 1.6 %, 1D ≈ 3.5 %.
ATRP = {'1H': 0.6, '4H': 1.6, '1D': 3.5}
be = []
for tf in ['1D', '4H', '1H']:
    sub = [r for r in rows if r['tf'] == tf]
    pooled = float(np.mean([r['avgR'] for r in sub])) if sub else float('nan')
    rpct = 1.5 * ATRP[tf]
    be.append(dict(tf=tf, pooledAvgR=round(pooled, 3), extraCostToZeroPct=round(max(0.0, pooled) * rpct, 3), costAlreadyPct=0.3))

# ---- report -----------------------------------------------------------------------------------------------------
top = rows[:10]
md = ["# bt5y significance (#366) — generated by bt5y/significance.py", "",
      f"Variants N = {N} (sym×TF) + EXTRA_TRIALS = {EXTRA_TRIALS} ⇒ trials used for the haircut = {Ntr}. Windows T = {T}. Expected max SR of unskilled variants SR0 = {sr0:.3f} (per-window units).", "",
      "## Deflated Sharpe — top 10 variants (window-level SR; DSR ≥ 0.95 survives multiple testing)", "",
      "| sym | tf | windows | trades | avgR | sdR | SR | PSR(0) | DSR |", "|---|---|---|---|---|---|---|---|---|"]
for r in top: md.append(f"| {r['sym']} | {r['tf']} | {r['windows']} | {r['trades']} | {r['avgR']} | {r['sdR']} | {r['SR']} | {r['PSR']} | **{r['DSR']}** |")
surv = [r for r in rows if r['DSR'] >= 0.95]
md += ["", f"Survivors (DSR ≥ 0.95): {', '.join(r['sym']+' '+r['tf'] for r in surv) or 'none'}", "",
       "## Probability of Backtest Overfitting (CSCV)", "",
       f"S = {S} blocks, {len(logits)} IS/OOS splits. **PBO = {PBO:.2f}** (share of splits where the IS-best variant ranks below the OOS median). Mean OOS avgR of the IS winner = {oos_mean:+.3f} R.",
       "Reading: PBO < 0.2 good, 0.2–0.5 weak, > 0.5 the selection is noise.", "",
       "## Breakeven cost (approx.)", "", "| tf | pooled avgR | extra round-trip cost that zeroes it | already deducted |", "|---|---|---|---|"]
for b in be: md.append(f"| {b['tf']} | {b['pooledAvgR']:+} | {b['extraCostToZeroPct']} % | {b['costAlreadyPct']} % |")
md += ["", "## Lookahead self-check", "", "- Signal at bar i uses bars ≤ i (scoreAt(k,S,i)); entry = k[i].c or, with nextOpen, k[i+1].o; SL/TP tested from bar i+1 on. Covered by tests/run.js (nextOpen) — re-run `node tests/run.js` after any engine change.",
       "- Resampling: OKX bars are exchange-closed candles; the last (open) candle is dropped (L = len−2).", "",
       "## Caveats", "", "- Window-level Sharpe (20 windows) is a coarse proxy for trade-level Sharpe; treat DSR as a ranking + sanity tool, not a p-value.",
       "- The 20 windows are random 2.5-year slices of 5 years and OVERLAP, so they are not independent: T is optimistic and PBO is optimistic too (the same regime sits in IS and OOS). A clean holdout (#367) is the real test.",
       "- N must include variants tried outside this file (parameter sweeps in the Studio, exits, filters). Keep bt5y/VARIANTS.md honest and pass EXTRA_TRIALS=<count>."]
open(os.path.join(ROOT, 'SIGNIFICANCE.md'), 'w').write('\n'.join(md) + '\n')
print('\n'.join(md[:14])); print(f"... PBO={PBO:.2f}  survivors={len(surv)}  -> {os.path.join(ROOT,'SIGNIFICANCE.md')}")
