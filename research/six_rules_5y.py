#!/usr/bin/env python3
"""Reproducible research-only backtest of the six rules in Evan Mori's X post.

Downloads public Binance USD-M Futures 4h kline and funding-rate archives into
PROJECT/.cache/six_rules_5y (not included in workspace snapshots), resamples
UTC 1D bars from 4h, and writes a Markdown report plus summary/trade CSVs.
No exchange credentials, account actions, or live orders are used.
"""
from __future__ import annotations

import argparse
import bisect
import csv
import datetime as dt
import hashlib
import io
import json
import math
import os
import sys
import time
import urllib.error
import urllib.request
import zipfile
from collections import deque
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from statistics import median
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "research"
CACHE = ROOT / ".cache" / "six_rules_5y"
BASE = "https://data.binance.vision/data/futures/um/monthly"
UTC = dt.timezone.utc
HOUR_MS = 3_600_000
DAY_MS = 24 * HOUR_MS
BAR4_MS = 4 * HOUR_MS

# Five full UTC years ending at the 2026-09-20 boundary. The final included
# daily candle is 2026-09-19; the next 4h bar's OPEN is used only for end exits.
START = dt.datetime(2021, 9, 20, tzinfo=UTC)
END = dt.datetime(2026, 9, 20, tzinfo=UTC)
WARMUP_START = dt.datetime(2021, 3, 1, tzinfo=UTC)
START_MS = int(START.timestamp() * 1000)
END_MS = int(END.timestamp() * 1000)
WARMUP_MS = int(WARMUP_START.timestamp() * 1000)

# CMC historical snapshot for 2026-09-20. Select the five highest-ranked
# non-stablecoin assets from the top-10 bucket and the five highest-ranked
# eligible assets in ranks 11-50 with a 5y Binance USD-M perpetual history.
UNIVERSE = [
    {"symbol": "BTCUSDT", "ticker": "BTC", "group": "large", "rank": 1},
    {"symbol": "ETHUSDT", "ticker": "ETH", "group": "large", "rank": 2},
    {"symbol": "BNBUSDT", "ticker": "BNB", "group": "large", "rank": 4},
    {"symbol": "XRPUSDT", "ticker": "XRP", "group": "large", "rank": 5},
    {"symbol": "SOLUSDT", "ticker": "SOL", "group": "large", "rank": 7},
    {"symbol": "DOGEUSDT", "ticker": "DOGE", "group": "mid", "rank": 11},
    {"symbol": "XMRUSDT", "ticker": "XMR", "group": "mid", "rank": 12},
    {"symbol": "LINKUSDT", "ticker": "LINK", "group": "mid", "rank": 13},
    {"symbol": "ADAUSDT", "ticker": "ADA", "group": "mid", "rank": 14},
    {"symbol": "XLMUSDT", "ticker": "XLM", "group": "mid", "rank": 16},
]

# Audited monthly-archive 4h holes for selected symbols. Only these exact ranges
# are eligible for supplementation, and only from Binance daily 1h archives
# whose published SHA-256 .CHECKSUM verifies. If the observed gaps differ, stop.
def _utc_ms(y: int, m: int, d: int) -> int:
    return int(dt.datetime(y, m, d, tzinfo=UTC).timestamp() * 1000)

KNOWN_GAP_SPANS = {
    "XRPUSDT": [(_utc_ms(2022, 2, 26), _utc_ms(2022, 3, 1)), (_utc_ms(2022, 4, 1), _utc_ms(2022, 4, 3))],
    "SOLUSDT": [(_utc_ms(2022, 2, 26), _utc_ms(2022, 3, 1)), (_utc_ms(2022, 4, 1), _utc_ms(2022, 4, 3))],
    "XLMUSDT": [(_utc_ms(2022, 2, 26), _utc_ms(2022, 3, 1)), (_utc_ms(2022, 4, 1), _utc_ms(2022, 4, 3))],
}

FEE_RT_PCT = 0.13
STOP_PCT = 0.05
RULES = [
    ("sma_cross", "SMA 20/50 crossover"),
    ("rsi_reversion", "RSI reversion 35/60"),
    ("rsi_dip", "RSI dip limit -1%"),
    ("trend_pullback", "Trend pullback -1%"),
    ("breakout", "20d breakout / 10d exit"),
    ("trend_stop", "Trend + 5% trailing stop"),
]
RULE_FA = {
    "sma_cross": "کراس SMA ۲۰/۵۰ روزه",
    "rsi_reversion": "بازگشت RSI، آستانهٔ ۳۵/۶۰",
    "rsi_dip": "افت RSI و سفارش Limit یک‌درصدی",
    "trend_pullback": "پولبک یک‌درصدی در روند",
    "breakout": "شکست سقف ۲۰روزه / خروج کف ۱۰روزه",
    "trend_stop": "روند با trailing stop پنج‌درصدی",
}


def as_ms(x: int) -> int:
    """Normalize Binance archive timestamps to milliseconds (some archives use µs)."""
    return x // 1000 if x > 100_000_000_000_000 else x


def iter_months(start: dt.datetime, end: dt.datetime) -> list[str]:
    y, m = start.year, start.month
    out: list[str] = []
    while (y, m) <= (end.year, end.month):
        out.append(f"{y:04d}-{m:02d}")
        m += 1
        if m == 13:
            y += 1
            m = 1
    return out


def archive_path(kind: str, symbol: str, month: str, interval: str = "4h") -> Path:
    if kind == "kline":
        return CACHE / "klines" / interval / symbol / f"{month}.zip"
    if kind == "funding":
        return CACHE / "funding" / symbol / f"{month}.zip"
    raise ValueError(kind)


def archive_url(kind: str, symbol: str, month: str, interval: str = "4h") -> str:
    if kind == "kline":
        return f"{BASE}/klines/{symbol}/{interval}/{symbol}-{interval}-{month}.zip"
    if kind == "funding":
        return f"{BASE}/fundingRate/{symbol}/{symbol}-fundingRate-{month}.zip"
    raise ValueError(kind)


def download_one(kind: str, symbol: str, month: str, interval: str = "4h") -> tuple[str, str, str]:
    path = archive_path(kind, symbol, month, interval)
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists() and path.stat().st_size > 100:
        try:
            with zipfile.ZipFile(path) as zf:
                if zf.testzip() is None:
                    return kind, symbol, month
        except Exception:
            pass
        path.unlink(missing_ok=True)

    url = archive_url(kind, symbol, month, interval)
    last_error: Exception | None = None
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "MarketAnalyzerResearch/1.0"})
            with urllib.request.urlopen(req, timeout=40) as response:
                data = response.read()
            with zipfile.ZipFile(io.BytesIO(data)) as zf:
                bad = zf.testzip()
                if bad is not None:
                    raise zipfile.BadZipFile(f"CRC error in {bad}")
            tmp = path.with_suffix(".tmp")
            tmp.write_bytes(data)
            tmp.replace(path)
            return kind, symbol, month
        except urllib.error.HTTPError as e:
            if e.code == 404:
                raise RuntimeError(f"Archive not found (404): {url}") from e
            last_error = e
        except Exception as e:
            last_error = e
        time.sleep(0.4 * (attempt + 1))
    raise RuntimeError(f"Failed after retries: {url}: {last_error}")


def download_all(months: list[str], workers: int = 10) -> None:
    tasks = [(kind, item["symbol"], month, "4h")
             for item in UNIVERSE for month in months
             for kind in ("kline", "funding")]
    errors: list[str] = []
    total = len(tasks)
    done = 0
    print(f"Downloading/checking {total} Binance Vision archives ({workers} workers)…", flush=True)
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = {pool.submit(download_one, *task): task for task in tasks}
        for future in as_completed(futures):
            task = futures[future]
            done += 1
            try:
                future.result()
            except Exception as e:
                errors.append(f"{task}: {e}")
            if done % 100 == 0 or done == total:
                print(f"  {done}/{total} archives checked", flush=True)
    if errors:
        detail = "\n".join(errors[:30])
        raise RuntimeError(f"{len(errors)} archive download(s) failed:\n{detail}")


def iter_zip_rows(path: Path):
    with zipfile.ZipFile(path) as zf:
        names = [n for n in zf.namelist() if n.lower().endswith(".csv")]
        if not names:
            raise RuntimeError(f"No CSV member in {path}")
        # Binance monthly archives contain one data CSV; BOM/header variations are handled.
        with zf.open(names[0]) as raw:
            text = io.TextIOWrapper(raw, encoding="utf-8-sig", newline="")
            yield from csv.reader(text)


def _fetch_bytes(url: str) -> bytes:
    last_error: Exception | None = None
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "MarketAnalyzerResearch/1.0"})
            with urllib.request.urlopen(req, timeout=40) as response:
                return response.read()
        except Exception as e:
            last_error = e
            time.sleep(0.4 * (attempt + 1))
    raise RuntimeError(f"Could not download {url}: {last_error}")


def _daily_1h_supplement(symbol: str, day_ms: int, by_time: dict[int, dict[str, float]]) -> dict[str, Any]:
    day = dt.datetime.fromtimestamp(day_ms / 1000, UTC).strftime("%Y-%m-%d")
    filename = f"{symbol}-1h-{day}.zip"
    base_url = f"https://data.binance.vision/data/futures/um/daily/klines/{symbol}/1h/{filename}"
    folder = CACHE / "supplemented_1h" / symbol
    folder.mkdir(parents=True, exist_ok=True)
    zip_path = folder / filename
    sum_path = folder / (filename + ".CHECKSUM")

    if not zip_path.exists() or not sum_path.exists():
        zbytes = _fetch_bytes(base_url)
        cbytes = _fetch_bytes(base_url + ".CHECKSUM")
        zip_path.write_bytes(zbytes)
        sum_path.write_bytes(cbytes)
    else:
        zbytes, cbytes = zip_path.read_bytes(), sum_path.read_bytes()

    checksum_text = cbytes.decode("utf-8", errors="replace").strip()
    expected_sha = checksum_text.split()[0].lower() if checksum_text else ""
    actual_sha = hashlib.sha256(zbytes).hexdigest()
    if len(expected_sha) != 64 or actual_sha != expected_sha:
        # Re-fetch once rather than ever accepting a stale/corrupt supplement.
        zip_path.unlink(missing_ok=True)
        sum_path.unlink(missing_ok=True)
        zbytes = _fetch_bytes(base_url)
        cbytes = _fetch_bytes(base_url + ".CHECKSUM")
        checksum_text = cbytes.decode("utf-8", errors="replace").strip()
        expected_sha = checksum_text.split()[0].lower() if checksum_text else ""
        actual_sha = hashlib.sha256(zbytes).hexdigest()
        if len(expected_sha) != 64 or actual_sha != expected_sha:
            raise RuntimeError(f"Checksum mismatch for official supplement {base_url}")
        zip_path.write_bytes(zbytes)
        sum_path.write_bytes(cbytes)

    with zipfile.ZipFile(io.BytesIO(zbytes)) as zf:
        bad = zf.testzip()
        if bad is not None:
            raise RuntimeError(f"CRC error in supplement {filename}: {bad}")
        names = [n for n in zf.namelist() if n.lower().endswith(".csv")]
        if not names:
            raise RuntimeError(f"No CSV in supplement {filename}")
        text = zf.read(names[0]).decode("utf-8-sig")
    hourly: dict[int, dict[str, float]] = {}
    for row in csv.reader(io.StringIO(text)):
        if len(row) < 6:
            continue
        try:
            t = as_ms(int(float(row[0])))
            hourly[t] = {"t": t, "o": float(row[1]), "h": float(row[2]),
                         "l": float(row[3]), "c": float(row[4]), "v": float(row[5])}
        except (ValueError, IndexError):
            continue
    expected_hours = [day_ms + i * HOUR_MS for i in range(24)]
    if sorted(hourly) != expected_hours:
        raise RuntimeError(f"Supplement {filename} is incomplete: {len(hourly)}/24 hourly bars")

    for offset in range(0, 24, 4):
        group = [hourly[day_ms + (offset + j) * HOUR_MS] for j in range(4)]
        t4 = day_ms + offset * HOUR_MS
        if t4 in by_time:
            raise RuntimeError(f"Refusing to overwrite existing 4h bar {symbol} {ms_to_iso(t4)}")
        by_time[t4] = {"t": t4, "o": group[0]["o"], "h": max(x["h"] for x in group),
                       "l": min(x["l"] for x in group), "c": group[-1]["c"],
                       "v": sum(x["v"] for x in group)}
    return {"day_utc": day, "hourly_rows": 24, "reconstructed_4h_bars": 6,
            "zip_sha256": actual_sha, "checksum_verified": True}


def _known_gap_times(symbol: str) -> set[int]:
    return {t for start, end in KNOWN_GAP_SPANS.get(symbol, []) for t in range(start, end, BAR4_MS)}


def read_4h_and_funding(months: list[str]) -> tuple[dict[str, list[dict[str, float]]], dict[str, list[tuple[int, float]]], dict[str, dict[str, Any]]]:
    all_bars: dict[str, list[dict[str, float]]] = {}
    all_funding: dict[str, list[tuple[int, float]]] = {}
    quality: dict[str, dict[str, Any]] = {}
    data_hash = hashlib.sha256()

    for asset in UNIVERSE:
        sym = asset["symbol"]
        by_time: dict[int, dict[str, float]] = {}
        funding_by_time: dict[int, float] = {}
        hashes: list[str] = []
        for month in months:
            kp = archive_path("kline", sym, month, "4h")
            fp = archive_path("funding", sym, month)
            for p in (kp, fp):
                data_hash.update(p.name.encode())
                digest = hashlib.sha256(p.read_bytes()).hexdigest()
                hashes.append(digest)
                data_hash.update(digest.encode())

            for row in iter_zip_rows(kp):
                if len(row) < 6:
                    continue
                try:
                    t = as_ms(int(float(row[0])))
                    if not (WARMUP_MS <= t < END_MS + BAR4_MS):
                        continue
                    by_time[t] = {
                        "t": t,
                        "o": float(row[1]), "h": float(row[2]),
                        "l": float(row[3]), "c": float(row[4]),
                        "v": float(row[5]),
                    }
                except (ValueError, IndexError):
                    continue  # CSV header

            for row in iter_zip_rows(fp):
                if len(row) < 3:
                    continue
                try:
                    t = as_ms(int(float(row[0])))
                    rate = float(row[-1])
                    if START_MS <= t < END_MS:
                        funding_by_time[t] = rate
                except (ValueError, IndexError):
                    continue  # CSV header

        # Audit the complete warm-up + evaluation interval. Binance's monthly
        # archives have a known hole in four selected symbols; recover only
        # those exact audited spans from daily 1h archives with verified hashes.
        actual_missing = {t for t in range(WARMUP_MS, END_MS, BAR4_MS) if t not in by_time}
        expected_missing = _known_gap_times(sym)
        supplement_info: list[dict[str, Any]] = []
        if actual_missing:
            if actual_missing != expected_missing:
                preview = [ms_to_iso(t) for t in sorted(actual_missing)[:5]]
                raise RuntimeError(
                    f"Unexpected 4h archive gap for {sym}: {len(actual_missing)} bars; first={preview}; "
                    "refusing to interpolate or silently patch."
                )
            gap_days = sorted({(t // DAY_MS) * DAY_MS for t in actual_missing})
            for day_ms in gap_days:
                supplement_info.append(_daily_1h_supplement(sym, day_ms, by_time))
                info = supplement_info[-1]
                data_hash.update(f"{sym}/{info['day_utc']}/{info['zip_sha256']}".encode())
                hashes.append(info["zip_sha256"])

        remaining_missing = [t for t in range(WARMUP_MS, END_MS, BAR4_MS) if t not in by_time]
        if remaining_missing:
            raise RuntimeError(f"Supplement left {len(remaining_missing)} missing 4h bars for {sym}")

        bars = [by_time[t] for t in sorted(by_time)]
        funds = sorted(funding_by_time.items())
        if not bars:
            raise RuntimeError(f"No 4h bars loaded for {sym}")
        all_bars[sym] = bars
        all_funding[sym] = funds

        eval_times = [b["t"] for b in bars if START_MS <= b["t"] < END_MS]
        expected = (END_MS - START_MS) // BAR4_MS
        if len(eval_times) != expected:
            raise RuntimeError(f"Incomplete 4h evaluation history for {sym}: {len(eval_times)}/{expected} bars")
        quality[sym] = {
            "4h_eval_bars": len(eval_times),
            "expected_4h_eval_bars": expected,
            "missing_4h_eval_bars_after_supplement": 0,
            "supplemented_4h_bars": sum(x["reconstructed_4h_bars"] for x in supplement_info),
            "daily_1h_supplements": supplement_info,
            "funding_events": len(funds),
            "archive_fingerprint_sha256": hashlib.sha256("".join(hashes).encode()).hexdigest(),
        }
        print(f"Loaded {sym}: {len(eval_times)} 4h evaluation bars, {len(funds)} funding events, "
              f"supplemented {quality[sym]['supplemented_4h_bars']}", flush=True)

    quality["all_sources_sha256"] = data_hash.hexdigest()
    return all_bars, all_funding, quality


def ms_to_iso(ms: int) -> str:
    return dt.datetime.fromtimestamp(ms / 1000, UTC).strftime("%Y-%m-%dT%H:%MZ")


def resample_daily(bars4: list[dict[str, float]], symbol: str) -> list[dict[str, float]]:
    grouped: dict[int, list[dict[str, float]]] = {}
    for b in bars4:
        if b["t"] >= END_MS:
            continue
        day = (b["t"] // DAY_MS) * DAY_MS
        grouped.setdefault(day, []).append(b)
    out = []
    for day in sorted(grouped):
        rows = sorted(grouped[day], key=lambda x: x["t"])
        expected_ts = [day + j * BAR4_MS for j in range(6)]
        if len(rows) != 6 or [x["t"] for x in rows] != expected_ts:
            # Partial/incomplete days are never silently treated as daily bars.
            continue
        out.append({
            "t": day,
            "o": rows[0]["o"],
            "h": max(x["h"] for x in rows),
            "l": min(x["l"] for x in rows),
            "c": rows[-1]["c"],
            "v": sum(x["v"] for x in rows),
        })
    expected_eval_days = (END_MS - START_MS) // DAY_MS
    eval_days = sum(1 for b in out if START_MS <= b["t"] < END_MS)
    if eval_days != expected_eval_days:
        raise RuntimeError(f"Daily resample incomplete for {symbol}: {eval_days}/{expected_eval_days} full days")
    return out


def validate_daily_resample(symbol: str, daily_bars: list[dict[str, float]], month: str = "2025-01") -> dict[str, Any]:
    """Compare a sample month of resampled bars with Binance's 1d archive."""
    path = archive_path("kline", symbol, month, "1d")
    if not path.exists() or path.stat().st_size < 100:
        download_one("kline", symbol, month, "1d")
    direct: dict[int, dict[str, float]] = {}
    for row in iter_zip_rows(path):
        if len(row) < 6:
            continue
        try:
            t = as_ms(int(float(row[0])))
            direct[t] = {"o": float(row[1]), "h": float(row[2]), "l": float(row[3]), "c": float(row[4]), "v": float(row[5])}
        except (ValueError, IndexError):
            continue
    lo = int(dt.datetime.strptime(month, "%Y-%m").replace(tzinfo=UTC).timestamp() * 1000)
    year, mon = map(int, month.split("-"))
    hi = int((dt.datetime(year + (mon == 12), 1 if mon == 12 else mon + 1, 1, tzinfo=UTC)).timestamp() * 1000)
    resampled = {b["t"]: b for b in daily_bars if lo <= b["t"] < hi}
    common = sorted(set(direct) & set(resampled))
    if len(common) < 25:
        raise RuntimeError(f"Daily resample validation has only {len(common)} common days for {symbol}")
    fields = ("o", "h", "l", "c", "v")
    max_rel = 0.0
    for t in common:
        for k in fields:
            a, b = direct[t][k], resampled[t][k]
            rel = abs(a - b) / max(abs(a), abs(b), 1e-12)
            max_rel = max(max_rel, rel)
            if rel > 1e-8:
                raise RuntimeError(f"1D resample mismatch for {symbol} {ms_to_iso(t)} {k}: {a} vs {b}")
    return {"month": month, "days_compared": len(common), "max_relative_error": max_rel, "status": "PASS"}


def sma(values: list[float], n: int) -> list[float | None]:
    out: list[float | None] = [None] * len(values)
    running = 0.0
    for i, x in enumerate(values):
        running += x
        if i >= n:
            running -= values[i - n]
        if i >= n - 1:
            out[i] = running / n
    return out


def rsi_wilder(values: list[float], period: int = 14) -> list[float | None]:
    out: list[float | None] = [None] * len(values)
    if len(values) <= period:
        return out
    gains = 0.0
    losses = 0.0
    avg_gain = avg_loss = None
    for i in range(1, len(values)):
        change = values[i] - values[i - 1]
        gain, loss = max(change, 0.0), max(-change, 0.0)
        if i <= period:
            gains += gain
            losses += loss
            if i == period:
                avg_gain, avg_loss = gains / period, losses / period
        else:
            assert avg_gain is not None and avg_loss is not None
            avg_gain = (avg_gain * (period - 1) + gain) / period
            avg_loss = (avg_loss * (period - 1) + loss) / period
        if avg_gain is not None and avg_loss is not None:
            if avg_loss == 0:
                out[i] = 100.0 if avg_gain > 0 else 50.0
            else:
                rs = avg_gain / avg_loss
                out[i] = 100.0 - 100.0 / (1.0 + rs)
    return out


def prior_extreme(values: list[float], n: int, mode: str) -> list[float | None]:
    """Rolling max/min of the n bars strictly BEFORE each index."""
    out: list[float | None] = [None] * len(values)
    q: deque[int] = deque()
    for i, value in enumerate(values):
        cutoff = i - n
        while q and q[0] < cutoff:
            q.popleft()
        if i >= n and q:
            out[i] = values[q[0]]
        if mode == "max":
            while q and values[q[-1]] <= value:
                q.pop()
        else:
            while q and values[q[-1]] >= value:
                q.pop()
        q.append(i)
    return out


def indicators(bars: list[dict[str, float]], tf: str) -> dict[str, list[Any]]:
    factor = 6 if tf == "4H" else 1
    c = [b["c"] for b in bars]
    h = [b["h"] for b in bars]
    l = [b["l"] for b in bars]
    ma20 = sma(c, 20 * factor)
    ma50 = sma(c, 50 * factor)
    ma200 = sma(c, 200 * factor)
    return {
        "close": c,
        "high": h,
        "low": l,
        "rsi14": rsi_wilder(c, 14),
        "sma20": ma20,
        "sma50": ma50,
        "sma200": ma200,
        "high20": prior_extreme(h, 20 * factor, "max"),
        "low20": prior_extreme(l, 20 * factor, "min"),
        "high10": prior_extreme(h, 10 * factor, "max"),
        "low10": prior_extreme(l, 10 * factor, "min"),
    }


def market_signal(rule: str, i: int, bars: list[dict[str, float]], ind: dict[str, list[Any]], tf: str) -> dict[str, Any] | None:
    if i < 1:
        return None
    c, prev_c = ind["close"][i], ind["close"][i - 1]
    r, rp = ind["rsi14"][i], ind["rsi14"][i - 1]

    if rule == "sma_cross":
        f, s = ind["sma20"], ind["sma50"]
        if f[i] is None or s[i] is None or f[i - 1] is None or s[i - 1] is None:
            return None
        if f[i - 1] <= s[i - 1] and f[i] > s[i]:
            return {"side": 1, "kind": "market", "reason": "SMA20 cross up"}
        if f[i - 1] >= s[i - 1] and f[i] < s[i]:
            return {"side": -1, "kind": "market", "reason": "SMA20 cross down"}

    elif rule == "rsi_reversion":
        if r is None or rp is None:
            return None
        if rp >= 35 and r < 35:
            return {"side": 1, "kind": "market", "reason": "RSI crossed below 35"}
        if rp <= 65 and r > 65:
            return {"side": -1, "kind": "market", "reason": "RSI crossed above mirrored 65"}

    elif rule == "rsi_dip":
        if r is None or rp is None:
            return None
        if rp >= 50 and r < 50:
            return {"side": 1, "kind": "limit", "price": c * 0.99, "reason": "RSI weakness; buy limit -1%"}
        if rp <= 50 and r > 50:
            return {"side": -1, "kind": "limit", "price": c * 1.01, "reason": "RSI strength; sell limit +1%"}

    elif rule == "trend_pullback":
        ma = ind["sma200"]
        if ma[i] is None or ma[i - 1] is None:
            return None
        up = c > ma[i] and ma[i] > ma[i - 1]
        down = c < ma[i] and ma[i] < ma[i - 1]
        if up:
            return {"side": 1, "kind": "limit", "price": c * 0.99, "reason": "Uptrend pullback limit -1%"}
        if down:
            return {"side": -1, "kind": "limit", "price": c * 1.01, "reason": "Downtrend pullback limit +1%"}

    elif rule == "breakout":
        hi20, lo20 = ind["high20"], ind["low20"]
        if hi20[i] is None or lo20[i] is None or hi20[i - 1] is None or lo20[i - 1] is None:
            return None
        if c > hi20[i] and prev_c <= hi20[i - 1]:
            return {"side": 1, "kind": "market", "reason": "Close crossed above prior 20d high"}
        if c < lo20[i] and prev_c >= lo20[i - 1]:
            return {"side": -1, "kind": "market", "reason": "Close crossed below prior 20d low"}

    elif rule == "trend_stop":
        ma = ind["sma200"]
        if ma[i] is None or ma[i - 1] is None:
            return None
        up = c > ma[i] and ma[i] > ma[i - 1]
        down = c < ma[i] and ma[i] < ma[i - 1]
        # While flat, enter whenever the trend regime is active; re-entry is
        # allowed after a stop if the regime remains active.
        if up:
            return {"side": 1, "kind": "market", "reason": "Flat in rising-SMA200 uptrend"}
        if down:
            return {"side": -1, "kind": "market", "reason": "Flat in falling-SMA200 downtrend"}

    return None


def close_exit(rule: str, side: int, i: int, ind: dict[str, list[Any]]) -> str | None:
    if rule == "sma_cross":
        f, s = ind["sma20"], ind["sma50"]
        if f[i] is None or s[i] is None:
            return None
        if side == 1 and f[i] < s[i]:
            return "Opposite SMA cross"
        if side == -1 and f[i] > s[i]:
            return "Opposite SMA cross"
    elif rule in ("rsi_reversion", "rsi_dip"):
        r = ind["rsi14"][i]
        if r is None:
            return None
        if side == 1 and r > 60:
            return "RSI above 60"
        if side == -1 and r < 40:
            return "RSI below mirrored 40"
    elif rule == "trend_pullback":
        c, ma = ind["close"][i], ind["sma200"][i]
        if ma is None:
            return None
        if side == 1 and c < ma:
            return "Close below SMA200"
        if side == -1 and c > ma:
            return "Close above SMA200"
    elif rule == "breakout":
        c = ind["close"][i]
        if side == 1 and ind["low10"][i] is not None and c < ind["low10"][i]:
            return "Close below prior 10d low"
        if side == -1 and ind["high10"][i] is not None and c > ind["high10"][i]:
            return "Close above prior 10d high"
    # trend_stop exits only by the 5% trailing stop, checked against intrabar OHLC.
    return None


def prior_4h_close(ts: int, bars4: list[dict[str, float]], times4: list[int]) -> float:
    # Use the last 4h candle that ended no later than this settlement timestamp.
    i = bisect.bisect_left(times4, ts) - 1
    if i < 0:
        return bars4[0]["c"]
    return bars4[i]["c"]


def funding_cost_pct(side: int, entry_price: float, entry_ts: int, exit_ts: int,
                     funds: list[tuple[int, float]], fund_times: list[int],
                     bars4: list[dict[str, float]], times4: list[int]) -> tuple[float, int]:
    lo = bisect.bisect_left(fund_times, entry_ts)
    hi = bisect.bisect_left(fund_times, exit_ts)
    cost = 0.0
    count = 0
    for ts, rate in funds[lo:hi]:
        mark_estimate = prior_4h_close(ts, bars4, times4)
        # Positive rate is paid by longs and received by shorts.
        cost += side * rate * mark_estimate / entry_price
        count += 1
    return cost * 100.0, count


def close_position(pos: dict[str, Any], exit_price: float, exit_ts: int, reason: str,
                   bars4: list[dict[str, float]], times4: list[int],
                   funds: list[tuple[int, float]], fund_times: list[int],
                   ticker: str, rule: str, tf: str) -> dict[str, Any]:
    fcost, fn = funding_cost_pct(pos["side"], pos["entry"], pos["entry_ts"], exit_ts,
                                 funds, fund_times, bars4, times4)
    gross = pos["side"] * (exit_price / pos["entry"] - 1.0) * 100.0
    net = gross - FEE_RT_PCT - fcost
    bar_ms = DAY_MS if tf == "1D" else BAR4_MS
    return {
        "rule": rule, "rule_name": dict(RULES)[rule], "ticker": ticker, "timeframe": tf,
        "side": "LONG" if pos["side"] == 1 else "SHORT",
        "entry_time_utc": ms_to_iso(pos["entry_ts"]),
        "exit_time_utc": ms_to_iso(exit_ts),
        "entry_price": pos["entry"], "exit_price": exit_price,
        "entry_reason": pos["entry_reason"], "exit_reason": reason,
        "bars_held": max(0, (exit_ts - pos["entry_ts"]) // bar_ms),
        "gross_pct": gross, "fee_slip_pct": FEE_RT_PCT,
        "funding_cost_pct": fcost, "funding_events": fn, "net_pct": net,
    }


def backtest(rule: str, ticker: str, tf: str, bars: list[dict[str, float]],
             bars4: list[dict[str, float]], funds: list[tuple[int, float]]) -> list[dict[str, Any]]:
    ind = indicators(bars, tf)
    times = [b["t"] for b in bars]
    start_idx = bisect.bisect_left(times, START_MS)
    end_idx = bisect.bisect_left(times, END_MS)
    if start_idx >= len(bars) or bars[start_idx]["t"] != START_MS:
        raise RuntimeError(f"{ticker} {tf}: no exact start bar at {ms_to_iso(START_MS)}")
    if end_idx - start_idx < 100:
        raise RuntimeError(f"{ticker} {tf}: too few evaluation bars")

    # Ensure the 200-day trend warm-up exists before the test begins.
    if ind["sma200"][start_idx - 1] is None:
        raise RuntimeError(f"{ticker} {tf}: insufficient SMA200 warm-up before test start")

    times4 = [b["t"] for b in bars4]
    fund_times = [x[0] for x in funds]
    boundary_idx = bisect.bisect_left(times4, END_MS)
    boundary_open = bars4[boundary_idx]["o"] if boundary_idx < len(bars4) and bars4[boundary_idx]["t"] == END_MS else bars[end_idx - 1]["c"]

    trades: list[dict[str, Any]] = []
    pos: dict[str, Any] | None = None
    pending_entry: dict[str, Any] | None = None
    pending_exit: str | None = None
    flip_rules = {"sma_cross", "rsi_reversion", "trend_pullback", "breakout"}

    for i in range(start_idx, end_idx):
        b = bars[i]
        order = pending_entry
        exit_reason = pending_exit
        pending_entry = None
        pending_exit = None

        # Signals from the previous close execute at this candle's open.
        if exit_reason and pos is not None:
            trades.append(close_position(pos, b["o"], b["t"], exit_reason, bars4, times4,
                                         funds, fund_times, ticker, rule, tf))
            pos = None

        # Market orders execute at next bar open. Limit orders are active for this
        # candle only and are filled on touch, with favorable opening gaps honored.
        if order is not None and pos is None:
            if order["kind"] == "market":
                entry_px = b["o"]
                pos = {"side": order["side"], "entry": entry_px, "entry_ts": b["t"],
                       "entry_reason": order["reason"], "water": entry_px}
            elif order["side"] == 1 and b["l"] <= order["price"]:
                entry_px = min(b["o"], order["price"])
                pos = {"side": 1, "entry": entry_px, "entry_ts": b["t"],
                       "entry_reason": order["reason"], "water": entry_px}
            elif order["side"] == -1 and b["h"] >= order["price"]:
                entry_px = max(b["o"], order["price"])
                pos = {"side": -1, "entry": entry_px, "entry_ts": b["t"],
                       "entry_reason": order["reason"], "water": entry_px}

        # The 5% strategy uses a close-updated trailing stop. The previous
        # high/low-water mark is active through this bar; new extremes tighten
        # the stop starting with the next bar, avoiding intrabar look-ahead.
        if pos is not None and rule == "trend_stop":
            if pos["side"] == 1:
                stop = pos["water"] * (1.0 - STOP_PCT)
                if b["o"] <= stop:
                    stop_fill, stop_exit_ts = b["o"], b["t"]
                elif b["l"] <= stop:
                    stop_fill, stop_exit_ts = stop, b["t"] + 1_000
                else:
                    stop_fill, stop_exit_ts = None, None
            else:
                stop = pos["water"] * (1.0 + STOP_PCT)
                if b["o"] >= stop:
                    stop_fill, stop_exit_ts = b["o"], b["t"]
                elif b["h"] >= stop:
                    stop_fill, stop_exit_ts = stop, b["t"] + 1_000
                else:
                    stop_fill, stop_exit_ts = None, None
            if stop_fill is not None:
                trades.append(close_position(pos, stop_fill, stop_exit_ts, "5% trailing stop",
                                             bars4, times4, funds, fund_times, ticker, rule, tf))
                pos = None
            else:
                pos["water"] = max(pos["water"], b["h"]) if pos["side"] == 1 else min(pos["water"], b["l"])

        sig = market_signal(rule, i, bars, ind, tf)
        if pos is not None:
            why = close_exit(rule, pos["side"], i, ind)
            if why:
                pending_exit = why
                if rule in flip_rules and sig is not None and sig["side"] == -pos["side"]:
                    pending_entry = sig
        elif sig is not None:
            pending_entry = sig

    # Liquidate at the 5-year boundary using only the next bar's OPEN (or the
    # final completed close if the archive lacks that boundary bar). Do not open
    # a new position from signals produced on the last in-window close.
    if pos is not None:
        boundary_reason = pending_exit or "Five-year window end"
        trades.append(close_position(pos, boundary_open, END_MS, boundary_reason,
                                     bars4, times4, funds, fund_times, ticker, rule, tf))
    return trades


def summarize(trades: list[dict[str, Any]], bars: list[dict[str, float]], ticker: str, tf: str) -> dict[str, Any]:
    n = len(trades)
    returns = [x["net_pct"] for x in trades]
    gross = sum(x["gross_pct"] for x in trades)
    funding = sum(x["funding_cost_pct"] for x in trades)
    fees = FEE_RT_PCT * n
    total = sum(returns)
    wins = sum(x > 0 for x in returns)
    pos_sum = sum(x for x in returns if x > 0)
    neg_sum = -sum(x for x in returns if x < 0)
    pf = pos_sum / neg_sum if neg_sum > 0 else (math.inf if pos_sum > 0 else None)
    cum = peak = maxdd = 0.0
    for r in returns:
        cum += r
        peak = max(peak, cum)
        maxdd = max(maxdd, peak - cum)
    long_n = sum(x["side"] == "LONG" for x in trades)
    short_n = n - long_n
    bar_ms = DAY_MS if tf == "1D" else BAR4_MS
    first = next((b for b in bars if b["t"] == START_MS), None)
    last_open = next((b for b in bars if b["t"] == END_MS), None)
    end_px = last_open["o"] if last_open else next(b for b in reversed(bars) if b["t"] < END_MS)["c"]
    bh = (end_px / first["o"] - 1.0) * 100.0 if first else None
    return {
        "ticker": ticker, "timeframe": tf, "trades": n, "long_trades": long_n,
        "short_trades": short_n, "win_rate_pct": wins * 100.0 / n if n else None,
        "profit_factor": pf, "gross_sum_pct": gross, "funding_cost_sum_pct": funding,
        "fee_slippage_sum_pct": fees, "net_sum_pct": total,
        "mean_net_per_trade_pct": total / n if n else None,
        "max_drawdown_additive_pct": maxdd,
        "avg_hold_bars": sum(x["bars_held"] for x in trades) / n if n else None,
        "avg_hold_days": (sum(x["bars_held"] for x in trades) / n / (6 if tf == "4H" else 1)) if n else None,
        "funding_events": sum(x["funding_events"] for x in trades),
        "buy_hold_pct": bh,
    }


def fmt(x: Any, digits: int = 2) -> str:
    if x is None:
        return "—"
    if isinstance(x, float) and math.isinf(x):
        return "∞"
    return f"{x:.{digits}f}"


def run_all(workers: int = 10) -> tuple[list[dict[str, Any]], list[dict[str, Any]], dict[str, Any]]:
    months = iter_months(WARMUP_START, END)
    download_all(months, workers)
    bars4_by_sym, funds_by_sym, quality = read_4h_and_funding(months)

    rows: list[dict[str, Any]] = []
    all_trades: list[dict[str, Any]] = []
    validation: dict[str, Any] = {}
    for asset in UNIVERSE:
        sym, ticker = asset["symbol"], asset["ticker"]
        bars4 = bars4_by_sym[sym]
        daily = resample_daily(bars4, sym)
        validation[ticker] = validate_daily_resample(sym, daily)
        for tf, bars in (("1D", daily), ("4H", [b for b in bars4 if b["t"] < END_MS])):
            for rule, _ in RULES:
                trades = backtest(rule, ticker, tf, bars, bars4, funds_by_sym[sym])
                summary = summarize(trades, bars, ticker, tf)
                summary.update({"rule": rule, "rule_name": dict(RULES)[rule],
                                "group": asset["group"], "cmc_rank_2026_09_20": asset["rank"]})
                rows.append(summary)
                all_trades.extend(trades)
                print(f"Ran {rule:15s} {ticker:5s} {tf}: {summary['trades']:4d} trades, net {fmt(summary['net_sum_pct']):>8s}%", flush=True)

    metadata = {
        "venue": "Binance USDⓈ-M perpetual futures",
        "source": "Binance Vision monthly UM 4h klines + historical fundingRate; audited archive holes supplemented from checksum-verified daily UM 1h klines",
        "ranking_source": "CoinMarketCap historical snapshot 2026-09-20",
        "ranking_source_url": "https://coinmarketcap.com/historical/20260920/",
        "rules_source_url": "https://x.com/evanmori/status/2130351504074662064",
        "data_docs_url": "https://github.com/binance/binance-public-data",
        "window_start_utc": START.isoformat(), "window_end_exclusive_utc": END.isoformat(),
        "warmup_start_utc": WARMUP_START.isoformat(),
        "evaluation_1d_bars": (END_MS - START_MS) // DAY_MS,
        "evaluation_4h_bars_per_symbol": (END_MS - START_MS) // BAR4_MS,
        "fee_slippage_roundtrip_pct": FEE_RT_PCT,
        "funding": "Historical funding rates applied at source settlement timestamps; settlement notional estimated with previous 4h close (mark-price series not downloaded).",
        "daily_resample_validation": validation,
        "symbols": UNIVERSE,
        "quality": quality,
        "all_sources_fingerprint_sha256": quality.get("all_sources_sha256"),
        "limitations": [
            "Universe is selected by the endpoint CMC rank snapshot, creating survivorship/selection bias in a historical test.",
            "1x notional with no compounding; liquidation, maintenance margin, and account-level cross-symbol capital conflicts are not modeled.",
            "0.13% is a fixed round-trip fee+slippage assumption, not the user's actual fee tier or order-specific slippage.",
            "Limit-order fills use OHLC touch logic; a limit that gaps through receives the better open; only the next bar is valid.",
            "The trend stop updates its trailing watermark at bar close; new extremes affect the stop from the next bar to avoid intrabar look-ahead.",
        ],
    }
    return rows, all_trades, metadata


def write_outputs(rows: list[dict[str, Any]], trades: list[dict[str, Any]], metadata: dict[str, Any]) -> None:
    results_path = OUT_DIR / "six_rules_5y_results.csv"
    trades_path = OUT_DIR / "six_rules_5y_trades.csv"
    manifest_path = OUT_DIR / "six_rules_5y_manifest.json"
    report_path = OUT_DIR / "six_rules_5y_report.md"

    cols = [
        "rule", "rule_name", "timeframe", "group", "ticker", "cmc_rank_2026_09_20",
        "trades", "long_trades", "short_trades", "win_rate_pct", "profit_factor",
        "gross_sum_pct", "funding_cost_sum_pct", "fee_slippage_sum_pct", "net_sum_pct",
        "mean_net_per_trade_pct", "max_drawdown_additive_pct", "avg_hold_bars",
        "avg_hold_days", "funding_events", "buy_hold_pct",
    ]
    with results_path.open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
        w.writeheader()
        for row in sorted(rows, key=lambda x: (x["rule"], x["timeframe"], x["ticker"])):
            w.writerow(row)

    trade_cols = ["rule", "rule_name", "ticker", "timeframe", "side", "entry_time_utc", "exit_time_utc",
                  "entry_price", "exit_price", "entry_reason", "exit_reason", "bars_held", "gross_pct",
                  "fee_slip_pct", "funding_cost_pct", "funding_events", "net_pct"]
    with trades_path.open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=trade_cols, extrasaction="ignore")
        w.writeheader()
        for row in sorted(trades, key=lambda x: (x["rule"], x["timeframe"], x["ticker"], x["entry_time_utc"])):
            w.writerow(row)

    manifest_path.write_text(json.dumps(metadata, ensure_ascii=False, indent=2), encoding="utf-8")

    md: list[str] = []
    md += [
        "# گزارش بک‌تست شش قاعدهٔ معاملاتی — ۵ سال",
        "",
        "## دامنه و جهان دارایی‌ها",
        "",
        "- بازار: Binance USDⓈ-M perpetual؛ هر شش قاعده جداگانه؛ لانگ و نسخهٔ آینه‌ای شورت.",
        f"- دورهٔ ارزیابی: **{START.strftime('%Y-%m-%d')} تا {END.strftime('%Y-%m-%d')} UTC**، بازهٔ انتهایی انحصاری؛ {metadata['evaluation_1d_bars']:,} کندل روزانه و {metadata['evaluation_4h_bars_per_symbol']:,} کندل 4H برای هر نماد.",
        "- کندل روزانه از شش کندل 4H هم‌تراز با UTC ساخته شد؛ در گزارش، فقط روزهای کامل وارد شده‌اند. دادهٔ warm-up از 2021-03-01 است و در بازده دوره حساب نشده.",
        "- انتخاب بر اساس snapshot رتبه‌بندی CoinMarketCap در 2026-09-20؛ استیبل‌کوین‌ها حذف شدند. گروه بزرگ = پنج نماد برترِ واجد شرایط از رتبه‌های 1–10؛ گروه متوسط = پنج نماد برترِ واجد شرایط از رتبه‌های 11–50 با قرارداد Binance USDⓈ-M و سابقهٔ کامل پنج‌ساله.",
        "- بزرگ: **BTC (#1), ETH (#2), BNB (#4), XRP (#5), SOL (#7)**. متوسط: **DOGE (#11), XMR (#12), LINK (#13), ADA (#14), XLM (#16)**. LEO و دارایی‌های بدون قرارداد/تاریخچهٔ واجد شرایط وارد نشدند.",
        "",
        "## قرارداد اجرایی و فرض‌ها",
        "",
        "- شروع هر اجرای آزمون flat است؛ warm-up فقط برای محاسبهٔ اندیکاتورهاست. هر معامله با اندازهٔ اسمی 1× و بدون compounding؛ یک موقعیت هم‌زمان برای هر نماد و هر قاعده. سود تجمعی جدول‌ها جمع سادهٔ بازده معاملات است، نه بازده مرکب یا بازده واقعی حساب.",
        f"- هزینهٔ معاملهٔ ثابت: **{FEE_RT_PCT:.2f}% رفت‌وبرگشت** (کارمزد+لغزش با هم). funding تاریخی از آرشیو Binance گرفته شد؛ پرداخت هر settlement با قیمت تخمینیِ کلوز 4H قبلی محاسبه شد، چون این اجرای آزمون از سری mark price استفاده نمی‌کند.",
        "- سیگنال‌های مبتنی بر کلوز در بازشدن کندل بعد اجرا شدند. سفارش‌های limit فقط در کندل بعد معتبر بودند؛ اگر low/high قیمت را لمس کرد fill شدند و در gap عبوری، قیمت بازشدنِ بهتر اعمال شد.",
        "- پنجره‌های 20/50/200 روز در 4H به‌ترتیب 120/300/1200 کندل‌اند؛ کانال شکست 20/10 روز نیز 120/60 کندل است. RSI(14) به معنی 14 کندلِ همان تایم‌فریم است.",
        "- نسخهٔ دقیق قواعدِ مبهم: RSI Dip با کراس RSI زیر/بالای 50 و خروج RSI بالای 60/زیر 40؛ Pullback با قیمت بالای/پایین SMA200 صعودی/نزولی، limit یک‌درصدی و خروج با کلوز برگشتی از SMA200؛ قاعدهٔ استاپ وقتی flat است با فعال‌بودن روند SMA200 وارد می‌شود، پس از stop در صورت تداوم همان روند اجازهٔ ورود دوباره دارد و فقط trailing 5% خروج می‌دهد.",
        "- برای short، منطق قواعد جهت‌پذیر آینه شد: RSI 65/40، limit یک‌درصد بالاتر، شکست کف 20روزه و خروج سقف 10روزه، و روند نزولی با استاپ 5%.",
        "",
        "## نمای کلی",
        "",
        "ستون «میانگین خالص/ارز» میانگینِ جمع سادهٔ بازده معاملات هر نماد است؛ این عدد بازده حساب یا بازده مرکبِ پرتفوی نیست. هر معامله با notional ثابت 1× فرض شده و سرمایه/مارجین میان نمادها مدل نشده. «مثبت» تعداد نمادهایی است که جمع خالص معاملاتشان > 0 بوده.",
        "ستون کارمزد+لغزش هزینهٔ ثابتِ رفت‌وبرگشت را نشان می‌دهد؛ funding هزینهٔ مثبت یعنی پرداخت خالص و منفی یعنی دریافت خالص. Σ خالص هر دو را کم می‌کند. MaxDD جدول‌های تفکیکی بر پایهٔ معاملاتِ بسته‌شده و جمع ساده محاسبه شده (درصد-واحد از notional مبنا)؛ افتِ تحقق‌نیافتهٔ داخل معامله را شامل نمی‌شود.",
        "",
        "| قاعده | TF | میانگین خالص/ارز % | میانهٔ خالص/ارز % | مثبت | معاملات | برد تجمیعی % | PF تجمیعی |",
        "|---|---:|---:|---:|---:|---:|---:|---:|",
    ]
    for rule, name in RULES:
        for tf in ("1D", "4H"):
            subset = [x for x in rows if x["rule"] == rule and x["timeframe"] == tf]
            vals = [x["net_sum_pct"] for x in subset]
            mean_equal = sum(vals) / len(vals) if vals else None
            median_equal = median(vals) if vals else None
            positive = sum(v > 0 for v in vals)
            pooled_trades = [t for t in trades if t["rule"] == rule and t["timeframe"] == tf]
            ntr = len(pooled_trades)
            nwins = sum(t["net_pct"] > 0 for t in pooled_trades)
            pooled_win = nwins * 100 / ntr if ntr else None
            gains = sum(max(0.0, t["net_pct"]) for t in pooled_trades)
            losses = -sum(min(0.0, t["net_pct"]) for t in pooled_trades)
            pooled_pf = gains / losses if losses else (math.inf if gains else None)
            md.append(f"| {RULE_FA[rule]} | {tf} | {fmt(mean_equal)} | {fmt(median_equal)} | {positive}/10 | {ntr} | {fmt(pooled_win,1)} | {fmt(pooled_pf)} |")

    md += ["", "## نتایج تفکیکی بر حسب قاعده، تایم‌فریم و ارز", ""]
    for rule, _ in RULES:
        md.append(f"### {RULE_FA[rule]}")
        md.append("")
        for tf in ("1D", "4H"):
            md.append(f"#### {tf}")
            md.append("")
            md.append("| ارز | گروه/رتبه | معاملات L/S | برد % | PF | Σ خالص % | میانگین/معامله % | کارمزد+لغزش % | funding هزینه %* | رویداد funding | MaxDD تحقق‌یافته* | Buy & Hold % |")
            md.append("|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|")
            subset = sorted([x for x in rows if x["rule"] == rule and x["timeframe"] == tf], key=lambda x: x["ticker"])
            for x in subset:
                rank = "L" if x["group"] == "large" else "M"
                md.append(
                    f"| {x['ticker']} | {rank} #{x['cmc_rank_2026_09_20']} | {x['trades']} ({x['long_trades']}/{x['short_trades']}) | "
                    f"{fmt(x['win_rate_pct'],1)} | {fmt(x['profit_factor'])} | {fmt(x['net_sum_pct'])} | "
                    f"{fmt(x['mean_net_per_trade_pct'],3)} | {fmt(x['fee_slippage_sum_pct'])} | {fmt(x['funding_cost_sum_pct'])} | {x['funding_events']} | "
                    f"{fmt(x['max_drawdown_additive_pct'])} | {fmt(x['buy_hold_pct'])} |"
                )
            md.append("")

    md += [
        "## کیفیت داده و محدودیت‌ها",
        "",
        f"- داده: Binance Vision USD-M monthly `4h` klines و `fundingRate`. شکاف آرشیو ماهانه در XRP/SOL/XLM (2022-02-26 تا 2022-03-01 و 2022-04-01 تا 2022-04-03) برای هر نماد با ۳۰ کندل 4H (۹۰ در کل) از daily `1h` رسمی، پس از تأیید SHA-256 فایل `.CHECKSUM`، پر شد؛ هیچ کندل درون‌یابی نشد. fingerprint SHA-256 تجمیعی: `{metadata['all_sources_fingerprint_sha256']}`.",
        "- آزمون تطبیق کندل روزانهٔ تجمیع‌شده با آرشیو مستقیم Binance 1D برای ژانویهٔ 2025 روی هر ۱۰ نماد انجام شد؛ نتایج PASS هستند (جزئیات در manifest).",
        "- انتخاب نمادها بر مبنای رتبهٔ انتهای دوره است؛ این **survivorship/selection bias** ایجاد می‌کند و آزمونِ سبدِ نقطه‌درزمان نیست.",
        "- مدل liquidation، maintenance margin، funding mark-price دقیق، و slippage وابسته به اندازهٔ سفارش مدل نشده‌اند؛ funding از نرخ واقعی ولی قیمت settlement از کلوز 4H قبلی تخمین زده شده است.",
        "- دادهٔ کندلی نمی‌تواند ترتیب حرکت high/low داخل کندل را مشخص کند. برای limit از قانون لمس OHLC استفاده شده؛ trailing stop با high/low-watermark به‌روزشده در پایان کندل محاسبه شده تا از نگاه‌به‌آیندهٔ داخل کندل جلوگیری شود.",
        "- این‌ها قواعد پایه و بدون بهینه‌سازی‌اند؛ تقسیم IS/OOS یا walk-forward جداگانه انجام نشده. نتیجه‌ها پژوهشی‌اند، نه تضمین سود یا توصیهٔ معاملاتی؛ هیچ معاملهٔ زنده‌ای اجرا نشده و فایل‌های اصلی اپ/ربات تغییر نکرده‌اند.",
        "",
        "## منابع",
        "",
        "- متن شش قاعده: [پست Evan Mori](https://x.com/evanmori/status/2130351504074662064).",
        "- رتبه‌بندی جهان دارایی: [snapshot CoinMarketCap، 2026-09-20](https://coinmarketcap.com/historical/20260920/).",
        "- تاریخچهٔ کندل و funding: [Binance public data archive documentation](https://github.com/binance/binance-public-data).",
        "",
        "## فایل‌ها",
        "",
        "- `six_rules_5y_results.csv`: خلاصهٔ ۱۲۰ اجرای استراتژی×نماد×تایم‌فریم.",
        "- `six_rules_5y_trades.csv`: لاگ تمام معاملاتِ خروج‌یافته.",
        "- `six_rules_5y_manifest.json`: جهان دارایی، بازه، اعتبارسنجی روزانه، پوشش داده و fingerprint.",
        "- `six_rules_5y.py`: اسکریپت بازتولید؛ دادهٔ خام در `.cache/six_rules_5y` ذخیره می‌شود و در خروجی‌های اشتراکی/آرشیو قرار نمی‌گیرد.",
        "",
    ]
    report_path.write_text("\n".join(md), encoding="utf-8")
    print(f"Wrote {results_path}, {trades_path}, {manifest_path}, {report_path}", flush=True)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--workers", type=int, default=10)
    args = parser.parse_args()
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    rows, trades, metadata = run_all(args.workers)
    write_outputs(rows, trades, metadata)
    print(f"Completed {len(rows)} summary rows and {len(trades)} trades.", flush=True)
    print(f"Report: {OUT_DIR / 'six_rules_5y_report.md'}", flush=True)
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as e:
        print(f"ERROR: {e}", file=sys.stderr)
        raise
