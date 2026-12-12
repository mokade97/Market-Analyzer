#!/usr/bin/env python3
"""Export the approved PDF's source crosswalk and appendices for the offline app guide."""
from collections import Counter
from pathlib import Path
import hashlib
import json

from guide_source_utils import parse_claude_fields

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'docs' / 'indicator_guide_sources.json'
OUTPUT = ROOT / 'src' / 'indguide_sources.js'
APPROVED_PDF_SHA256 = '7892b3730f901d94e64da644e1168eb7f8472db0b648ef3594ed1ae4d7859d4e'

FAMILY_GROUPS = [
    {'fa': 'RSI / کشیدگی', 'en': 'RSI / stretch', 'numbers': [1, 16, 48, 61, 62, 63, 64, 92]},
    {'fa': 'استوکاستیک', 'en': 'Stochastic family', 'numbers': [6, 15, 82, 98]},
    {'fa': 'مومنتوم هموار / MACD', 'en': 'Smoothed momentum / MACD', 'numbers': [2, 21, 28, 29, 39, 51, 93]},
    {'fa': 'جریان و تجمع حجم', 'en': 'Volume flow / accumulation', 'numbers': [11, 23, 33, 40, 41, 59, 60]},
    {'fa': 'میانگین‌های تطبیقی / هموار', 'en': 'Adaptive / smoothed averages', 'numbers': [45, 54, 55, 56, 57, 91, 102]},
    {'fa': 'کانال‌ها و باندها', 'en': 'Channels and bands', 'numbers': [3, 18, 19, 36, 75, 76, 83]},
    {'fa': 'سوئیچ روند / تریلینگ', 'en': 'Trend switches / trailing', 'numbers': [12, 13, 49, 50, 77, 78, 79, 80, 81]},
    {'fa': 'سنجش رژیم / روند', 'en': 'Regime / trend measures', 'numbers': [9, 53, 66, 69, 89, 100, 101]},
    {'fa': 'فاصله از میانگین', 'en': 'Distance from the mean', 'numbers': [73, 94, 103]},
    {'fa': 'نوسان‌سنج‌ها', 'en': 'Volatility measures', 'numbers': [7, 71, 72, 74]},
    {'fa': 'ساختار / ابزار رسم', 'en': 'Structure / drawing tools', 'numbers': [5, 10, 25, 26, 27]},
    {'fa': 'نوع چارت، نه اندیکاتور', 'en': 'Chart styles, not indicators', 'numbers': [85, 86, 87, 88]},
]

CLASSIC_PACKAGES = [
    {'fa': 'اسکالپ کریپتو', 'en': 'Crypto scalping', 'itemsFa': 'Range Filter + UT Bot + EMA 200', 'itemsEn': 'Range Filter + UT Bot + EMA 200'},
    {'fa': 'سوئینگ روندی', 'en': 'Trend swing', 'itemsFa': 'EMA 200 + Supertrend + MFI؛ خروج با Chandelier', 'itemsEn': 'EMA 200 + Supertrend + MFI; Chandelier exit'},
    {'fa': 'شکار شکست', 'en': 'Breakout hunting', 'itemsFa': 'CHOP + Squeeze Momentum + WAE + PVO', 'itemsEn': 'CHOP + Squeeze Momentum + WAE + PVO'},
    {'fa': 'بازگشت در رنج', 'en': 'Range reversion', 'itemsFa': 'NW Envelope + Z-Score + CHOP', 'itemsEn': 'NW Envelope + Z-Score + CHOP'},
    {'fa': 'بلندمدت', 'en': 'Long-term', 'itemsFa': 'Coppock ماهانه + KST هفتگی + NVI هفتگی', 'itemsEn': 'Monthly Coppock + weekly KST + weekly NVI'},
    {'fa': 'سیستم کامل الدر', 'en': 'Elder system', 'itemsFa': 'Triple Screen + Impulse + Force Index', 'itemsEn': 'Triple Screen + Impulse + Force Index'},
    {'fa': 'سیستم کامل ویلیامز', 'en': 'Williams system', 'itemsFa': 'Alligator + Fractals + AO/AC + BW MFI', 'itemsEn': 'Alligator + Fractals + AO/AC + BW MFI'},
    {'fa': 'Quant-lite', 'en': 'Quant-lite', 'itemsFa': 'R² + Z-Score + شیب رگرسیون', 'itemsEn': 'R² + Z-Score + regression slope'},
]

SETUP_MATRIX = [
    {'fa': 'سوئینگ روندی', 'en': 'Trend swing', 'faText': 'جهت: EMA200 + ADX؛ ورود: پولبک EMA20 و برگشت RSI در ۴۰–۵۰؛ تأیید: RVOL/حجم؛ خروج: ATRTS.', 'enText': 'Direction: EMA200 + ADX; entry: EMA20 pullback and RSI turn near 40–50; confirmation: RVOL/volume; exit: ATRTS.'},
    {'fa': 'شکست', 'en': 'Breakout', 'faText': 'زمینه: SMA50/150/200؛ ماشه: Donchian یا SQZB؛ تأیید: RVOL و CMF؛ مدیریت: ATR.', 'enText': 'Context: SMA50/150/200; trigger: Donchian or SQZB; confirmation: RVOL and CMF; risk management: ATR.'},
    {'fa': 'رنج', 'en': 'Range', 'faText': 'رژیم: CHOP بالا + RNG؛ ورود: BOLL و STOCH نزدیک لبه؛ خروج: میانه/لبهٔ مقابل؛ MFI فقط زمینه.', 'enText': 'Regime: high CHOP + RNG; entry: BOLL and STOCH near an edge; exit: midpoint/opposite edge; MFI is context only.'},
    {'fa': 'درون‌روزی', 'en': 'Intraday', 'faText': 'جهت/ارزش: VWAP؛ زمان/ورود: SESSIONS و FVG؛ تأیید: CVD؛ ریسک/خروج: ATR.', 'enText': 'Direction/value: VWAP; timing/entry: SESSIONS and FVG; confirmation: CVD; risk/exit: ATR.'},
    {'fa': 'Smart Money', 'en': 'Smart Money', 'faText': 'جهت: MSB تایم‌فریم بالاتر؛ ناحیه: PDA، VOB یا FVG؛ تأیید: CVD یا RVOL؛ ابطال: پشت سوئینگ/ساختار.', 'enText': 'Direction: higher-timeframe MSB; zone: PDA, VOB or FVG; confirmation: CVD or RVOL; invalidation: beyond the swing/structure.'},
]

CHECKLIST = [
    {'fa': 'بازار اکنون روندی است یا رنجی؟ از یک عدد منفرد نتیجه نگیر.', 'en': 'Is the market trending or ranging? Do not decide from one number alone.'},
    {'fa': 'جهت تایم‌فریم بالاتر چیست و آیا با سناریوی ورود هم‌راستاست؟', 'en': 'What is the higher-timeframe direction, and does it align with the entry scenario?'},
    {'fa': 'کنار ورود سطح/ساختار معنادار و نقطهٔ ابطال مشخص دارم؟', 'en': 'Is there meaningful nearby structure and a clearly defined invalidation point?'},
    {'fa': 'استاپ کجاست و اندازهٔ موقعیت با سقف ریسک ازپیش‌تعیین‌شده سازگار است؟', 'en': 'Where is the stop, and is position size consistent with the preset risk cap?'},
    {'fa': 'نسبت سود به ریسک پس از کارمزد و لغزش هنوز قابل‌قبول است؟', 'en': 'Is reward/risk still acceptable after fees and slippage?'},
]

METHOD_NOTES = [
    {'fa': 'این بسته‌ها پیشنهادهای آموزشی منابع‌اند، نه بک‌تست Market Analyzer یا توصیهٔ معامله.', 'en': 'These are educational source suggestions, not Market Analyzer backtests or trade recommendations.'},
    {'fa': 'یک نقش برای هر ابزار: فیلتر رژیم ← جهت تایم‌فریم بالاتر ← ماشهٔ ورود ← خروج/ابطال و ریسک.', 'en': 'Assign one role per tool: regime filter → higher-timeframe direction → entry trigger → exit/invalidation and risk.'},
    {'fa': 'از هر خانوادهٔ هم‌بسته یک ابزار انتخاب کن؛ چند نوسانگر یا میانگین هم‌منبع را تأیید مستقل نشمار.', 'en': 'Choose one tool from a correlated family; do not count similar oscillators or averages as independent confirmation.'},
    {'fa': 'سیگنال را روی کندل بسته بسنج؛ هزینه، لغزش، نقدشوندگی و پرشدن واقعی را جدا بررسی کن.', 'en': 'Evaluate signals on closed bars; account separately for fees, slippage, liquidity and actual fills.'},
    {'fa': 'Heikin Ashi، Renko، Kagi و Point & Figure نوع چارت‌اند؛ اجرا و قیمت سفارش را روی OHLC واقعی بررسی کن.', 'en': 'Heikin Ashi, Renko, Kagi and Point & Figure are chart styles; assess execution and orders on real OHLC prices.'},
]


def compact_source(row):
    return {
        key: row.get(key)
        for key in (
            'sourceId', 'number', 'sourceAlias', 'pages', 'variant', 'matchType',
            'targetId', 'relatedNativeIds', 'crosswalkNote', 'category',
        )
        if row.get(key) is not None
    }


def export():
    pdf_path = ROOT / 'docs' / 'INDICATOR_GUIDE_FA.pdf'
    if not pdf_path.is_file() or hashlib.sha256(pdf_path.read_bytes()).hexdigest() != APPROVED_PDF_SHA256:
        raise SystemExit('The in-app source index is pinned to the approved PDF; the PDF is missing or its SHA-256 changed.')
    data = json.loads(SOURCE.read_text(encoding='utf-8'))
    meta = data.get('metadata', {})
    scope = meta.get('scope', {})
    native = {}
    for indicator_id, row in data.get('native', {}).items():
        claude = row.get('claude') or {}
        image = row.get('images') or {}
        number = claude.get('number')
        native[indicator_id] = {
            'aliases': row.get('aliases', []),
            'chart': {
                'sourceFile': image.get('sourceFile'),
                'page': image.get('page'),
                'panel': image.get('number', number),
            },
            'claude': {
                'number': number,
                'pages': claude.get('pages', []),
                'fields': parse_claude_fields(
                    claude.get('sourceText', ''), stop_after_caution=(number == 105)
                ),
            },
            'sources': [compact_source(source) for source in row.get('sources', [])],
        }

    crosswalk = [
        {
            key: row.get(key)
            for key in (
                'sourceNumber', 'sourceAlias', 'mappingKind', 'targetId', 'nativeIds',
                'classicPages', 'technicalPages', 'category', 'matchType',
                'crosswalkNote', 'appSupport',
            )
            if row.get(key) is not None
        }
        for row in data.get('crosswalk', [])
    ]
    references = []
    for row in data.get('referenceOnly', []):
        references.append({
            key: row.get(key)
            for key in ('id', 'name', 'category', 'matchType', 'relatedNativeIds', 'crosswalkNote', 'appSupport')
            if row.get(key) is not None
        } | {'sources': [compact_source(source) for source in row.get('sources', [])]})

    sources = [
        {key: row.get(key) for key in ('id', 'file', 'pages', 'role', 'sha256') if row.get(key) is not None}
        for row in meta.get('sources', [])
    ]
    supplementary = data.get('supplementary', {})
    match_counts = Counter(row.get('matchType') for row in crosswalk)
    result = {
        'appVersion': 'v169',
        'pdf': {
            'file': 'docs/INDICATOR_GUIDE_FA.pdf',
            'pageCount': 223,
            'guidePages': 143,
            'appendixPages': 80,
            'sourceAppendixFirstPdfPage': 144,
            'bytes': 30717475,
            'sha256': '7892b3730f901d94e64da644e1168eb7f8472db0b648ef3594ed1ae4d7859d4e',
        },
        'summary': {
            'indicatorCount': len(native),
            'sourceChartCount': scope.get('claudeChartCount', 0),
            'crosswalkCount': len(crosswalk),
            'referenceOnlyCount': len(references),
            'matchCounts': dict(match_counts),
        },
        'sources': sources,
        'native': native,
        'crosswalk': crosswalk,
        'referenceOnly': references,
        'methodology': {
            'notes': METHOD_NOTES,
            'families': FAMILY_GROUPS,
            'technicalPackages': supplementary.get('technicalPackages', []),
            'classicPackages': CLASSIC_PACKAGES,
            'setupMatrix': SETUP_MATRIX,
            'checklist': CHECKLIST,
            'dpoSourceNote': supplementary.get('source1DPONote', ''),
        },
    }

    if len(native) != 105 or len(crosswalk) != 105 or len(references) != 54:
        raise SystemExit(
            f'Expected 105 native entries, 105 crosswalk rows and 54 reference-only entries; '
            f'got {len(native)}, {len(crosswalk)}, {len(references)}.'
        )
    if sorted(row['sourceNumber'] for row in crosswalk) != list(range(1, 106)):
        raise SystemExit('The PDF crosswalk must include every source number from 1 to 105 exactly once.')
    if any(not entry['chart'].get('page') or not entry['chart'].get('panel') for entry in native.values()):
        raise SystemExit('Every native guide ID must retain its explicit source chart page and panel.')
    if sum(match_counts.values()) != 105:
        raise SystemExit('Crosswalk match-type counts do not add up to 105.')

    payload = json.dumps(result, ensure_ascii=False, separators=(',', ':'))
    payload = payload.replace('</', '<\\/').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')
    OUTPUT.write_text(
        '/* Generated from docs/indicator_guide_sources.json; do not hand-edit. */\n'
        'window.INDICATOR_GUIDE_SOURCE_INDEX = ' + payload + ';\n',
        encoding='utf-8',
    )
    print(f'Generated {OUTPUT.relative_to(ROOT)}: {len(native)} IDs, {len(crosswalk)} crosswalk rows, '
          f'{len(references)} reference-only entries, {OUTPUT.stat().st_size:,} bytes.')


if __name__ == '__main__':
    export()
