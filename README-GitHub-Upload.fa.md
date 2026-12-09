# Market Analyzer v163 — GitHub update

- **Version label:** `v163`
- **Service-worker cache:** `fcalc-v163-2d8f8fec`
- **Archive type:** overlay of modified/new files, not a complete repository snapshot.
- **Highlights:** Session Volume Profile, local OHLCV-based VPAI and Lens/chat/image integration, approval-gated chart suggestions, Replay/chart/OBRE/Long-Short MTF updates, bot engine/skill refresh.
- **Validation:** build succeeded; **377 passed, 0 failed**; JS syntax and `git diff --check` passed.
- **Not manually verified:** full Replay run and share-link restore round-trip.

Extract at the repository root and preserve the archive paths. Delete only the stale paths listed in `DELETE-FROM-GITHUB.txt`; do not delete `research/`. Upload the changed and new files together, including `index.html` and `sw.js`.

VPAI is an OHLCV range-allocation estimate—not tick/footprint or exact TradingView data. Drawing suggestions remain preview-only until explicit user approval.
