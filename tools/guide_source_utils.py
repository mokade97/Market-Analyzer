"""Shared helpers for interpreting short labelled notes from guide source PDFs."""
import re

CLAUDE_FIELD_NAMES = {
    'خواندن': 'reading', 'خوانش': 'reading', 'سیگنال': 'signal',
    'ترکیب': 'combo', 'احتیاط': 'caution', 'هشدار': 'caution',
}


def clean_extracted_text(value):
    value = str(value or '').replace('\uf0b7', ' ').replace('\uea16', ' ').replace('\uea17', ' ').replace('\uea18', ' ')
    value = value.replace('\u200e', '').replace('\u200f', '').replace('\u202a', '').replace('\u202c', '')
    value = ' '.join(value.split()).strip(' .؛،:•·◦▪⁃-–—')
    # PyMuPDF sometimes splits a Persian word at a font/span boundary.
    value = value.replace('ب الی', 'بالای').replace('ب ال', 'بالا')
    value = value.replace('پا یین', 'پایین').replace('می شود', 'می‌شود').replace('می شود', 'می‌شود')
    return value.strip()


def parse_claude_fields(source_text, stop_after_caution=False):
    """Extract the four short, explicitly labelled notes from a source entry."""
    fields = {}
    active = None
    for raw in str(source_text or '').splitlines():
        line = raw.strip()
        if not line or line in {'•', 'o', '', '·', '-', '–', '—'}:
            continue
        if stop_after_caution and active == 'caution' and re.match(r'^(?:[0-9۰-۹]+\s*[.)]|[0-9۰-۹]+\s*$|ترکیب\s+چندتایی|چک‌لیست|محدودیت)', line):
            break
        start = re.match(r'^\s*[•·▪⁃\-–—]*\s*[:：]?\s*(خواندن|خوانش|سیگنال|ترکیب|احتیاط|هشدار)\s*[:：]?\s*(.*)$', line)
        if start:
            label, tail = start.group(1), start.group(2).strip()
            active = CLAUDE_FIELD_NAMES[label]
            if tail:
                fields.setdefault(active, []).append(tail)
            continue
        end = re.search(r'[:：]\s*(خواندن|خوانش|سیگنال|ترکیب|احتیاط|هشدار)\s*[:：]?\s*$', line)
        if end:
            label = end.group(1)
            active = CLAUDE_FIELD_NAMES[label]
            prefix = line[:end.start()].strip()
            if prefix:
                fields.setdefault(active, []).append(prefix)
            continue
        # The final source entry continues into appendix tables in PDF text
        # extraction. Stop after Monday's caution rather than consuming them.
        if stop_after_caution and active == 'caution' and re.match(r'^(?:[0-9۰-۹]+\s*[.)]|ترکیب\s+چندتایی|چک‌لیست|محدودیت)', line):
            break
        if active:
            fields.setdefault(active, []).append(line)
    result = {}
    for key, parts in fields.items():
        text = clean_extracted_text(' '.join(parts))
        if text and text not in {'.', '…'}:
            result[key] = text
    return result
