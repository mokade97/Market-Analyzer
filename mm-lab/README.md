# mm-lab — market-making laboratory (OKX USDT perps)

Runs on the VPS as `mm-lab.service` (`/opt/mm-lab`, config `/opt/mm-lab/mm.env`, log `mm.log`, fills `fills.csv`, report `mm.json` on http://<vps>:8787/mm.json).

- `MM_MODE=sim` (default): paper quotes filled against the live public book/tape with a **pessimistic queue model** (whole visible size at our level is ahead of us; queue resets on every price change). Two strategies side by side per symbol: ADAPTIVE (half-spread = max(base, k·σ), inventory-skewed reservation price, vol halt) and FIXED (constant spread baseline).
- `MM_MODE=demo`: real post-only limit orders on **OKX Demo Trading** (`x-simulated-trading: 1`), fills polled from the venue. Needs demo-trading API keys in `mm.env` (`OKX_KEY/OKX_SECRET/OKX_PASSPHRASE`), then `systemctl restart mm-lab`.
- Risk rails: inventory cap per side (`MM_INV_MAX_USD`), daily loss halt (`MM_DAY_LOSS_USD`), volatility halt (`MM_VOL_HALT_BPS`), `KILL` file in `/opt/mm-lab` cancels everything.
- PnL decomposition: `spreadPnl` (fill vs mid at fill), `fees`, `inventoryPnl` (the rest = adverse selection + drift), `adverse10sBps` (avg mid move against us 10 s after fills).
- Publishing: the lens-bot workflow curls `mm.json` into `public/mm.json` every run; the app's 🤖 → 🏪 tab reads it next to `bot.json` (or a direct URL set in the tab).

Ops: `systemctl status mm-lab` · `tail -f /opt/mm-lab/mm.log` · `touch /opt/mm-lab/KILL` (stop quoting) · `rm KILL && systemctl restart mm-lab`.
