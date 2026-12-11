#!/usr/bin/env python3
"""Build the Persian, illustrated 105-indicator handbook from the app's live catalogue.

Dependencies: reportlab, arabic-reshaper, python-bidi.
Run from any directory: python3 tools/build_indicator_guide.py
"""
from __future__ import annotations
import json
import math
import os
import random
import subprocess
import zlib
from pathlib import Path

from arabic_reshaper import reshape
from bidi.algorithm import get_display
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont as RlFont
from reportlab.pdfgen import canvas
from reportlab.pdfbase.pdfmetrics import stringWidth

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs' / 'INDICATOR_GUIDE_FA.pdf'
W, H = A4
LEFT, RIGHT = 42, W - 42
TOP, BOTTOM = H - 50, 42
NAVY = HexColor('#10223a')
BLUE = HexColor('#2563eb')
TEAL = HexColor('#0f9f94')
INK = HexColor('#172033')
MUTED = HexColor('#64748b')
PALE = HexColor('#f3f7fb')
GRID = HexColor('#dce5ef')
BODY_FONT = 'VazirGuide'
BOLD_FONT = 'VazirGuideBold'


def export_catalog():
    proc = subprocess.run(
        ['node', str(ROOT / 'tools' / 'export_indicator_catalog.js')],
        cwd=ROOT, check=True, capture_output=True, text=True,
    )
    data = json.loads(proc.stdout)
    if data.get('count') != 105 or len(data.get('indicators', [])) != 105:
        raise RuntimeError('The chart catalogue changed; regenerate/verify the guide scope first.')
    return data['indicators']


def register_fonts():
    regular = ROOT / 'assets' / 'Vazir-Regular.ttf'
    bold = ROOT / 'assets' / 'Vazir-Bold.ttf'
    if regular.exists() and bold.exists():
        pdfmetrics.registerFont(RlFont(BODY_FONT, str(regular), subfontIndex=0))
        pdfmetrics.registerFont(RlFont(BOLD_FONT, str(bold), subfontIndex=0))
        return
    fallback = Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')
    fallback_bold = Path('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
    pdfmetrics.registerFont(RlFont(BODY_FONT, str(fallback), subfontIndex=0))
    pdfmetrics.registerFont(RlFont(BOLD_FONT, str(fallback_bold), subfontIndex=0))


def visual(text: str) -> str:
    text = str(text or '').replace('\u200f', '').replace('\u200e', '').replace('\n', ' ').strip()
    if not text:
        return ''
    return get_display(reshape(text), base_dir='R')


def wrap_rtl(text: str, font: str, size: float, max_width: float):
    words = str(text or '').replace('\n', ' ').split()
    if not words:
        return []
    lines, current = [], ''
    for word in words:
        trial = (current + ' ' + word).strip()
        if stringWidth(visual(trial), font, size) <= max_width:
            current = trial
            continue
        if current:
            lines.append(current)
            current = ''
        if stringWidth(visual(word), font, size) <= max_width:
            current = word
        else:
            part = ''
            for ch in word:
                candidate = part + ch
                if part and stringWidth(visual(candidate), font, size) > max_width:
                    lines.append(part)
                    part = ch
                else:
                    part = candidate
            current = part
    if current:
        lines.append(current)
    return lines


class GuidePDF:
    def __init__(self, output: Path):
        output.parent.mkdir(parents=True, exist_ok=True)
        self.c = canvas.Canvas(str(output), pagesize=A4, pageCompression=1)
        self.c.setTitle('راهنمای تصویری اندیکاتورهای چارت Market Analyzer')
        self.c.setAuthor('Market Analyzer')
        self.c.setSubject('راهنمای آموزشی ۱۰۵ اندیکاتور داخلی چارت')
        self.page_no = 0
        self.page_open = False
        self.y = TOP
        self.current = None
        self.pages = 0

    def start_page(self, continuation=False):
        if self.page_open:
            self.finish_page()
        self.page_no += 1
        self.page_open = True
        self.pages = self.page_no
        c = self.c
        c.setFillColor(white)
        c.rect(0, 0, W, H, fill=1, stroke=0)
        c.setFillColor(NAVY)
        c.rect(0, H - 24, W, 24, fill=1, stroke=0)
        c.setFont('Helvetica-Bold', 8)
        c.setFillColor(white)
        c.drawString(LEFT, H - 16, 'MARKET ANALYZER  /  CHART FIELD GUIDE')
        c.setFont(BOLD_FONT, 8)
        c.drawRightString(RIGHT, H - 16, visual('راهنمای تصویری اندیکاتورها'))
        c.setStrokeColor(BLUE)
        c.setLineWidth(1.5)
        c.line(LEFT, H - 31, RIGHT, H - 31)
        self.y = H - 48
        if continuation and self.current:
            self.draw_heading(f"ادامهٔ {self.current['name']} · {self.current['id']}", 10, color=TEAL, gap=0)
            self.y -= 2

    def finish_page(self):
        if not self.page_open:
            return
        c = self.c
        c.setStrokeColor(GRID)
        c.setLineWidth(.5)
        c.line(LEFT, 29, RIGHT, 29)
        c.setFillColor(MUTED)
        c.setFont('Helvetica', 7.5)
        c.drawString(LEFT, 17, 'Educational material · Synthetic diagrams · No trading recommendation')
        c.setFont(BOLD_FONT, 7.5)
        c.drawRightString(RIGHT, 17, visual(f'صفحهٔ {self.page_no}'))
        c.showPage()
        self.page_open = False

    def end(self):
        if self.page_open:
            self.finish_page()
        self.c.save()

    def draw_heading(self, text, size=11, color=BLUE, gap=7):
        self.y -= gap
        self.c.setFillColor(color)
        self.c.setFont(BOLD_FONT, size)
        self.c.drawRightString(RIGHT, self.y, visual(text))
        self.y -= size + 5

    def ensure_line(self, leading):
        if self.y < BOTTOM + leading:
            self.start_page(continuation=True)

    def paragraph(self, text, size=8.6, leading=12.2, color=INK, font=BODY_FONT, width=None, top_gap=0):
        if width is None:
            width = RIGHT - LEFT
        self.y -= top_gap
        lines = wrap_rtl(text, font, size, width)
        for line in lines:
            self.ensure_line(leading)
            self.c.setFillColor(color)
            self.c.setFont(font, size)
            self.c.drawRightString(RIGHT, self.y, visual(line))
            self.y -= leading
        self.y -= 2

    def bullets(self, items, size=8.4, leading=12, color=INK):
        for text in items:
            lines = wrap_rtl(text, BODY_FONT, size, RIGHT - LEFT - 13)
            if not lines:
                continue
            for j, line in enumerate(lines):
                self.ensure_line(leading)
                self.c.setFillColor(TEAL if j == 0 else MUTED)
                self.c.circle(RIGHT - 3, self.y + 3, 1.6, fill=1, stroke=0)
                self.c.setFillColor(color)
                self.c.setFont(BODY_FONT, size)
                self.c.drawRightString(RIGHT - 11, self.y, visual(line))
                self.y -= leading
        self.y -= 2

    def section(self, title, body=None, items=None):
        if not body and not items:
            return
        # Keep a section heading with at least two lines of its body when possible.
        self.y -= 4
        if self.y < BOTTOM + 43:
            self.start_page(continuation=True)
        self.c.setFillColor(BLUE)
        self.c.setFont(BOLD_FONT, 9.5)
        self.c.drawRightString(RIGHT, self.y, visual(title))
        self.y -= 14
        if body:
            self.paragraph(body, size=8.35, leading=11.6)
        if items:
            self.bullets(items, size=8.15, leading=11.2)

    def draw_cover(self, count):
        self.start_page()
        c = self.c
        c.setFillColor(PALE)
        c.roundRect(LEFT, 118, RIGHT - LEFT, 640, 18, fill=1, stroke=0)
        c.setFillColor(BLUE)
        c.roundRect(LEFT + 24, 697, RIGHT - LEFT - 48, 7, 4, fill=1, stroke=0)
        c.setFillColor(NAVY)
        c.setFont(BOLD_FONT, 26)
        c.drawCentredString(W / 2, 638, visual('راهنمای جامع اندیکاتورهای چارت'))
        c.setFont(BODY_FONT, 13)
        c.setFillColor(MUTED)
        c.drawCentredString(W / 2, 610, visual('روش استفاده · خواندن · بررسی · اثر تحلیلی · نمونهٔ آموزشی'))
        self.draw_diagram({'id': 'OVERVIEW', 'label': 'Chart indicator examples', 'group': 'sig'}, LEFT + 45, 584, RIGHT - LEFT - 90, 135)
        c.setFillColor(TEAL)
        c.roundRect(LEFT + 54, 374, RIGHT - LEFT - 108, 48, 12, fill=1, stroke=0)
        c.setFillColor(white)
        c.setFont(BOLD_FONT, 13)
        c.drawCentredString(W / 2, 392, visual(f'{count} اندیکاتور داخلی · ۶ گروه · راهنمای نسخهٔ v169'))
        c.setFillColor(INK)
        c.setFont(BODY_FONT, 10)
        self._draw_text_in_box('هر اندیکاتور بخش مستقل، نمودار شماتیک و یک مثال عددی یا سناریویی دارد. نمودارها آموزشی و ساختگی‌اند، نه تصویر بازار زنده.', LEFT + 75, 340, RIGHT - LEFT - 150, 11, 15, center=True)
        self._draw_text_in_box('این دفترچه رفتار نسخهٔ داخلی Market Analyzer را توضیح می‌دهد؛ روش هر پیاده‌سازی ممکن است با ابزار هم‌نام در پلتفرم‌های دیگر تفاوت داشته باشد.', LEFT + 75, 285, RIGHT - LEFT - 150, 9, 14, center=True)
        self._draw_text_in_box('تاریخ تهیه: ۲۰ سپتامبر ۲۰۲۶', LEFT + 75, 235, RIGHT - LEFT - 150, 9, 13, center=True, color=MUTED)
        self._draw_text_in_box('آموزشی است؛ نه سیگنال، توصیهٔ مالی یا تضمین عملکرد.', LEFT + 55, 155, RIGHT - LEFT - 110, 11, 15, center=True, color=HexColor('#b45309'), bold=True)
        self.finish_page()

    def _draw_text_in_box(self, text, x, y, width, size, leading, center=False, color=INK, bold=False):
        font = BOLD_FONT if bold else BODY_FONT
        lines = wrap_rtl(text, font, size, width)
        self.c.setFont(font, size)
        self.c.setFillColor(color)
        for line in lines:
            if center:
                self.c.drawCentredString(x + width / 2, y, visual(line))
            else:
                self.c.drawRightString(x + width, y, visual(line))
            y -= leading

    def draw_intro(self):
        self.start_page()
        self.draw_heading('چطور از این راهنما استفاده کنم؟', 17, NAVY, 4)
        self.paragraph('این نسخه در رجیستری فعلی نمودار ۱۰۵ اندیکاتور داخلی دارد. ƒx برای افزودن/حذف و تنظیم اندیکاتورهاست؛ دکمهٔ مستقل «راهنما» در نوار افقی بالای چارت، نسخهٔ جست‌وجوپذیر داخل برنامه را باز می‌کند. هر کارت «؟» کنار نام اندیکاتور هم راهنمای کوتاه همان مورد را می‌آورد.', 9.6, 15)
        # Simple illustrative toolbar strip
        self.draw_toolbar_mock(LEFT + 5, self.y - 74, RIGHT - LEFT - 10, 62)
        self.y -= 88
        self.section('روش پیشنهادی برای مطالعهٔ یک اندیکاتور', items=[
            '۱) از نوار بالای چارت، «راهنما» را باز کن و با نام فارسی، نام انگلیسی یا شناسه جست‌وجو کن؛ در نسخهٔ فیزیکی PDF نیز شناسه کنار هر عنوان آمده است.',
            '۲) پیش از فعال‌کردن، محل نمایش را ببین: روی نمودار قیمت، پنل جداگانه یا پنل حجم. محور پنل اندیکاتور را با محور قیمت اشتباه نگیر.',
            '۳) با مقدارهای پیش‌فرض شروع کن و در هر آزمون فقط یک پارامتر را تغییر بده. نام/مقدار گزینه‌ها ممکن است بین بازار و تایم‌فریم اثر متفاوتی داشته باشند.',
            '۴) مثال‌های این کتابچه فرضی‌اند؛ آن‌ها را روی نماد، صرافی و تایم‌فریم خودت با کندل‌های تاریخی بسته بازسازی کن.',
            '۵) از یک اندیکاتور برای زمینه استفاده کن؛ جهت/ساختار قیمت، نقطهٔ ابطال و سقف ریسک را جداگانه بسنج. بک‌تست را با کارمزد و لغزش انجام بده.'
        ])
        self.section('گروه‌ها به زبان ساده', items=[
            'روند و میانگین‌ها: جهت/شیب و ناحیهٔ پولبک؛ اغلب تأخیری‌اند.',
            'مومنتوم: سرعت/شتاب و کشیدگی؛ اشباع خرید/فروش به‌تنهایی برگشت نیست.',
            'حجم و جریان پول: مشارکت ثبت‌شده در منبع داده؛ حجم خام، حجم تیکری و تخمین OHLCV را یکی ندان.',
            'نوسان و دامنه: اندازه و فشردگی حرکت؛ نوسان معمولاً جهت را تعیین نمی‌کند.',
            'ساختار/SMC/سطوح: نواحی و پیوت‌های محاسباتی؛ سطوح، سفارش واقعی یا واکنش تضمینی نیستند.',
            'سیگنال/رژیم: قواعد/شرط‌ها را به برچسب یا امتیاز خلاصه می‌کند؛ خروجی، توصیه یا احتمال برد نیست.'
        ])
        self.finish_page()

        self.start_page()
        self.draw_heading('چک‌لیست بررسی و محدودیت‌ها', 17, NAVY, 4)
        self.paragraph('قبل از استفادهٔ تحلیلی یا معاملاتی، این موارد را به‌ترتیب کنترل کن:', 9.5, 14)
        self.section('۱ · داده و زمان', items=[
            'نماد، بازار (Spot/Perpetual)، صرافی، تایم‌فریم، تعداد کندل‌های بارگذاری‌شده و حجم همان منبع را یادداشت کن.',
            'زمان نمایش چارت با زمان محاسبه یکی نیست. VWAP روزانهٔ این برنامه UTC است؛ Session Suite از America/New_York و DST استفاده می‌کند؛ برچسب روی ابزار را بخوان.',
            'دادهٔ منتشرنشده را حدس نزن. اگر فیلد/مقدار موجود نیست، آن را غایب در نظر بگیر؛ صفر فقط وقتی معتبر است که واقعاً مقدار صفر منتشر شده باشد.'
        ])
        self.section('۲ · کندل باز و نگاه‌به‌آینده', items=[
            'کندل در حال شکل‌گیری می‌تواند با تغییر قیمت عوض شود؛ در جاهایی که علامت «~» یا حالت forming دیده می‌شود، نتیجه را قطعی تلقی نکن.',
            'پیوت، شکست ساختار و الگوها ممکن است پس از چند کندل تأیید شوند. در بازبینی گذشته، فقط از اطلاعاتی استفاده کن که در همان زمان قابل‌دسترسی بوده است.',
            'خطوط نقطه‌چین تاریخی ممکن است صرفاً پس‌نگری باشند؛ راهنمای اندیکاتور توضیح می‌دهد اولین کندل قابل‌استفاده کدام است.'
        ])
        self.section('۳ · سنجش مستقل', items=[
            'چند نمونهٔ موفق و ناموفق را از ابتدا تا انتها بررسی کن؛ یک نمونهٔ زیبا برای اثبات کارایی کافی نیست.',
            'بک‌تست خارج از نمونه، هزینه، لغزش، نقدشوندگی، تأخیر و پرشدن واقعی را لحاظ کن. خروجی OHLC لزوماً این عوامل را مدل نمی‌کند.',
            'امتیاز، خط یا مارکر اندیکاتور اندازهٔ پوزیشن را تعیین نمی‌کند. سقف ریسک حساب و اندازهٔ موقعیت را مستقل محاسبه کن.'
        ])
        self.section('محدودهٔ پوشش', body='نسخهٔ PDF برای تمام ۱۰۵ اندیکاتور ثبت‌شده در LWChart.IND ساخته شده است. اندیکاتورهای JS/Pine سفارشیِ کاربر کد آزاد دارند و نمی‌توان برای هر اسکریپت دلخواه شرح ثابت نوشت؛ پیوست پایانی روش ارزیابی آن‌ها را می‌گوید. Session Volume Profile نیز «نوع چارت» جدا از ƒx است و در پیوست آمده است.')
        self.finish_page()

    def draw_toolbar_mock(self, x, y, width, height):
        c = self.c
        c.setFillColor(NAVY)
        c.roundRect(x, y, width, height, 9, fill=1, stroke=0)
        labels = ['1H', '4H', 'Session VP', 'ƒx', 'راهنما', 'پنهان', 'ترسیم']
        n = len(labels)
        cell = (width - 20) / n
        for i, lab in enumerate(labels):
            xx = x + 10 + i * cell
            if 'راهنما' in lab:
                c.setFillColor(HexColor('#1d4ed8'))
                c.roundRect(xx + 2, y + 10, cell - 4, height - 20, 6, fill=1, stroke=0)
                c.setFillColor(white)
            else:
                c.setFillColor(HexColor('#cbd5e1'))
            c.setFont('Helvetica-Bold' if lab in ('1H','4H','ƒx','👁','✏') else BODY_FONT, 8.2)
            c.drawCentredString(xx + cell/2, y + height/2 - 3, visual(lab))
        c.setFillColor(MUTED)
        c.setFont(BODY_FONT, 7.6)
        c.drawCentredString(x + width/2, y - 9, visual('جایگاه تقریبی دکمهٔ راهنمای مستقل در نوار افقی نمودار'))

    def draw_toc(self, indicators):
        order = ['trend', 'mom', 'vol', 'vola', 'smc', 'sig', 'other']
        groups = {}
        for item in indicators:
            groups.setdefault(item['group'], []).append(item)
        for group in order:
            rows = groups.get(group)
            if not rows:
                continue
            self.start_page()
            self.draw_heading(f"فهرست · {rows[0]['groupName']} ({len(rows)})", 16, NAVY, 4)
            self.paragraph('هر عنوان یک راهنمای مستقل دارد. شناسهٔ لاتین برای جست‌وجو در منوی ƒx و راهنمای داخل چارت است.', 8.7, 12)
            self.y -= 4
            col_gap = 24
            col_w = (RIGHT - LEFT - col_gap) / 2
            col_x = [LEFT, LEFT + col_w + col_gap]
            split = math.ceil(len(rows) / 2)
            cols = [rows[:split], rows[split:]]
            for ci, col in enumerate(cols):
                yy = self.y
                for idx, item in enumerate(col, 1):
                    name = item['name']
                    line = f"{item['id']}  ·  {name}"
                    wrapped = wrap_rtl(line, BODY_FONT, 8.1, col_w - 12)
                    for li, text in enumerate(wrapped):
                        c = self.c
                        c.setFillColor(BLUE if li == 0 else MUTED)
                        c.setFont(BOLD_FONT if li == 0 else BODY_FONT, 7.8)
                        c.drawRightString(col_x[ci] + col_w, yy, visual(text))
                        yy -= 11
                    yy -= 5
                # Mark group total and location outside list area
            self.y = min(yy for yy in [self.y - max(len(cols[0]), len(cols[1])) * 14, BOTTOM + 25])
            self.c.setFillColor(MUTED)
            self.c.setFont(BODY_FONT, 7.5)
            self.c.drawRightString(RIGHT, BOTTOM + 10, visual('فهرست بر اساس گروه چارت؛ ترتیب درون‌گروهی مطابق رجیستری برنامه است.'))
            self.finish_page()

    def draw_diagram(self, item, x, top, width, height):
        c = self.c
        y = top - height
        c.saveState()
        c.setFillColor(HexColor('#0b1220'))
        c.roundRect(x, y, width, height, 9, fill=1, stroke=0)
        left, right = x + 28, x + width - 12
        bottom, upper = y + 17, top - 17
        ph, pw = upper - bottom, right - left
        c.setStrokeColor(HexColor('#233247'))
        c.setLineWidth(.45)
        for i in range(1, 5):
            gy = bottom + ph * i / 5
            c.line(left, gy, right, gy)
        for i in range(1, 7):
            gx = left + pw * i / 7
            c.line(gx, bottom, gx, upper)
        c.setFillColor(HexColor('#cbd5e1'))
        c.setFont('Helvetica-Bold', 7)
        c.drawRightString(right, top - 11, f"SCHEMATIC  /  {item['id']}")
        seed = zlib.crc32(item['id'].encode('utf-8'))
        rng = random.Random(seed)
        n = 14
        vals = [.48]
        for i in range(1, n):
            drift = .006 if item['group'] == 'trend' else (-.004 if seed % 2 else .004)
            vals.append(max(.12, min(.88, vals[-1] + (rng.random() - .49) * .22 + drift)))
        def xy(i, v):
            return left + pw * i / (n - 1), upper - ph * v
        def series(points, color, line=1.8):
            c.setStrokeColor(color)
            c.setLineWidth(line)
            path = c.beginPath()
            for i, val in enumerate(points):
                xx, yy = xy(i, val)
                if i == 0:
                    path.moveTo(xx, yy)
                else:
                    path.lineTo(xx, yy)
            c.drawPath(path, stroke=1, fill=0)
        grp = item['group']
        if grp == 'mom':
            c.setStrokeColor(HexColor('#7c3aed'))
            c.setDash(4, 3)
            for frac in (.22, .78):
                yy = bottom + ph * frac
                c.line(left, yy, right, yy)
            c.setDash()
            oscillator = [.49 + .27 * math.sin(i * .78 + seed % 7) + (rng.random() - .5) * .12 for i in range(n)]
            series([max(.08, min(.92, v)) for v in oscillator], HexColor('#c084fc'), 2)
            c.setFillColor(HexColor('#c4b5fd'))
            c.setFont('Helvetica', 6.5)
            c.drawString(left + 3, bottom + ph * .78 + 3, 'upper band')
            c.drawString(left + 3, bottom + ph * .22 + 3, 'lower band')
        elif grp == 'vola':
            fast = [max(.08, v - .15 - .025 * math.sin(i)) for i, v in enumerate(vals)]
            low = [min(.92, v + .15 + .02 * math.cos(i)) for i, v in enumerate(vals)]
            series(fast, HexColor('#a78bfa'), 1.5)
            series(low, HexColor('#a78bfa'), 1.5)
            series(vals, HexColor('#60a5fa'), 2.1)
        elif grp == 'vol':
            c.setFillColor(HexColor('#26a69a'))
            barw = pw / n * .52
            for i in range(n):
                bh = ph * (.15 + rng.random() * .55)
                xx = left + pw * i / (n - 1) - barw / 2
                c.setFillColor(HexColor('#26a69a') if i % 3 else HexColor('#ef5350'))
                c.roundRect(xx, bottom, barw, bh, 1, fill=1, stroke=0)
            series(vals, HexColor('#f59e0b'), 1.7)
        elif grp == 'smc':
            c.setLineWidth(.8)
            for i in range(n):
                xx, cy = xy(i, vals[i])
                col = HexColor('#26a69a') if i == 0 or vals[i] < vals[i-1] else HexColor('#ef5350')
                rng_h = ph * (.045 + rng.random() * .05)
                c.setStrokeColor(col)
                c.line(xx, cy - rng_h, xx, cy + rng_h)
                c.setFillColor(col)
                c.rect(xx - 2.2, cy - rng_h * .45, 4.4, rng_h * .9, fill=1, stroke=0)
            c.setFillColor(HexColor('#2563eb'))
            c.setStrokeColor(HexColor('#60a5fa'))
            c.setFillAlpha(.16)
            c.setStrokeAlpha(.8)
            c.rect(left, bottom + ph * .4, pw * .34, ph * .19, fill=1, stroke=1)
            c.setFillAlpha(1)
            c.setStrokeAlpha(1)
            c.setDash(5, 3)
            c.setStrokeColor(HexColor('#f59e0b'))
            c.line(left, bottom + ph * .68, right, bottom + ph * .68)
            c.setDash()
            c.setFillColor(HexColor('#93c5fd'))
            c.setFont('Helvetica', 6.5)
            c.drawString(left + 4, bottom + ph * .61, 'ZONE / LEVEL')
        elif grp == 'sig':
            series(vals, HexColor('#60a5fa'), 2.1)
            for frac, col, label in [(.24, HexColor('#26a69a'), 'TP'), (.50, HexColor('#f59e0b'), 'ENTRY'), (.76, HexColor('#ef5350'), 'SL')]:
                yy = bottom + ph * frac
                c.setStrokeColor(col)
                c.setDash(4, 3)
                c.line(left, yy, right, yy)
                c.setDash()
                c.setFillColor(col)
                c.setFont('Helvetica-Bold', 6.5)
                c.drawRightString(right - 2, yy + 2, label)
        else:
            fast = [vals[0]]
            slow = [vals[0]]
            for i in range(1, n):
                fast.append(fast[-1] * .35 + vals[i] * .65)
                slow.append(slow[-1] * .8 + vals[i] * .2)
            series(vals, HexColor('#60a5fa'), 2.1)
            series(fast, HexColor('#f59e0b'), 1.6)
            series(slow, HexColor('#c084fc'), 1.6)
        c.restoreState()

    def draw_indicator(self, item):
        self.current = item
        self.start_page()
        self.y = H - 50
        self.c.setFillColor(NAVY)
        self.c.setFont(BOLD_FONT, 15)
        self.c.drawRightString(RIGHT, self.y, visual(item['name']))
        self.c.setFillColor(BLUE)
        self.c.setFont('Helvetica-Bold', 10)
        self.c.drawString(LEFT, self.y + 1, item['id'])
        self.y -= 19
        meta = f"گروه: {item['groupName']}   ·   محل: {item['paneName']}"
        self.c.setFillColor(MUTED)
        self.c.setFont(BODY_FONT, 8.2)
        self.c.drawRightString(RIGHT, self.y, visual(meta))
        self.y -= 14
        if item['params']:
            ptext = 'تنظیمات پیش‌فرض: ' + '؛ '.join(f"{p['label']} = {p['value']}" + (f" (گزینه‌ها: {'، '.join(map(str,p['options']))})" if p.get('options') else '') for p in item['params'])
        else:
            ptext = 'پارامتر محاسباتی قابل‌تنظیم در کاتالوگ: ثبت نشده؛ تنظیمات ظاهری/نمایش ممکن است جداگانه وجود داشته باشد.'
        self.paragraph(ptext, size=7.5, leading=10.3, color=MUTED)
        # Leave room for at least the chart and its caption.
        if self.y < BOTTOM + 135:
            self.start_page(continuation=True)
        h = 102
        top = self.y - 2
        self.draw_diagram(item, LEFT, top, RIGHT - LEFT, h)
        self.y = top - h - 13
        self.c.setFillColor(MUTED)
        self.c.setFont(BODY_FONT, 7.2)
        self.c.drawRightString(RIGHT, self.y, visual(item['caption']))
        self.y -= 10
        self.section('چی را نشان می‌دهد؟', body=item['what'])
        self.section('روش استفاده', items=item['howToUse'][:3])
        if item.get('howToRead'):
            self.section('خواندن اختصاصی این اندیکاتور', body=item['howToRead'])
        self.section('چطور بررسی‌اش کنم؟', body=item['howToCheck'])
        self.section('اثر در تحلیل', body=item.get('impactSummary') or item['analysisImpact'])
        self.section('نمونهٔ آموزشی', body=item['example'])
        self.section('نکات مهم و محدودیت‌ها', items=item['cautions'])
        # Close the page after each indicator, unless a block already opened a continuation page.
        if self.page_open:
            self.finish_page()

    def draw_appendix(self):
        self.current = None
        self.start_page()
        self.draw_heading('پیوست · Session Volume Profile', 16, NAVY, 4)
        self.draw_diagram({'id': 'SESSION_VP', 'label': 'Session Volume Profile', 'group': 'vol'}, LEFT, self.y - 4, RIGHT - LEFT, 118)
        self.y -= 140
        self.section('چرا در شمار ۱۰۵ اندیکاتور نیست؟', body='Session Volume Profile یک نوع چارت مستقل است، نه گزینهٔ ƒx. از نوار بالای چارت، دکمهٔ «Session VP» را روشن و از ⚙ بازهٔ سشن، منطقهٔ زمانی، تعداد ردیف و نمایش POC/VAH/VAL را تنظیم کن.')
        self.section('خواندن و بررسی', items=[
            'POC ردیفی است که در تخمین فعلی بیشترین حجم را دارد؛ VAH/VAL مرز ناحیهٔ ارزش تنظیم‌شده‌اند. آن‌ها را به‌عنوان ناحیهٔ تعادل/واکنش احتمالی بخوان، نه حمایت/مقاومت تضمینی.',
            'این پیاده‌سازی حجم هر کندل را به‌طور تقریبی بین ردیف‌های قیمتی که دامنهٔ کندل لمس کرده پخش می‌کند؛ دادهٔ تیک، footprint یا خریدوفروش واقعی در هر قیمت نیست.',
            'نتیجه به نوع سشن، منطقهٔ زمانی، تعداد ردیف‌ها، تایم‌فریم و بارهای بارگذاری‌شده وابسته است. روز/تعطیلات صرافی و دادهٔ ناقص را کنترل کن.'
        ])
        self.finish_page()

        self.start_page()
        self.draw_heading('پیوست · ابزار سفارشی JS/Pine و واژه‌نامه', 16, NAVY, 4)
        self.section('اندیکاتور سفارشی JavaScript', body='از ƒx → «اندیکاتور سفارشی» می‌توان اسکریپت JavaScript اضافه کرد. کد در iframe ایزوله اجرا می‌شود و به صفحه/شبکه دسترسی ندارد؛ برای هر اسکریپت دلخواه، منطق، ورودی و ریسک آن را از نویسنده/کد بررسی کن. راهنمای ثابت برای محتوای دلخواه ممکن نیست.')
        self.section('Pine Script / PineTS', body='کد Pine شخصی v5/v6 از مسیر اندیکاتور سفارشی اجرا می‌شود. ورودی‌ها با مقدار پیش‌فرض اجرا می‌شوند؛ request.security و strategy پشتیبانی محدود دارند. اسکریپت را با خروجی TradingView روی داده و تایم‌فریم یکسان مقایسه کن و look-ahead/repaint را بررسی کن. موتور PineTS و مجوز/سازگاری هر اسکریپت خارجی را جداگانه ارزیابی کن.')
        self.section('واژه‌نامهٔ کوتاه', items=[
            'ATR: میانگین دامنهٔ واقعی؛ اندازهٔ حرکت معمول، نه جهت.',
            'R: فاصلهٔ ریسک اولیهٔ معامله؛ هدف 2R برابر دو برابر همان ریسک قیمتی است.',
            'Repaint: تغییر/حذف نشانه هنگام ورود دادهٔ جدید یا بسته‌شدن کندل؛ سیگنال کندل باز را قطعی فرض نکن.',
            'Look-ahead: استفاده از داده‌ای که در آن لحظه هنوز در دسترس نبوده؛ نتیجهٔ بک‌تست را غیرواقعی می‌کند.',
            'POC / VAH / VAL: نقطهٔ کنترل و مرزهای ناحیهٔ ارزش در تخمین پروفایل حجم.',
            'MFE/MAE یا Win Rate به‌تنهایی کافی نیست؛ تعداد نمونه، Net R، هزینه‌ها و توزیع نتایج را نیز بخوان.'
        ])
        self.section('هشدار پایانی', body='این راهنما آموزش ابزارهای همین نسخه است و توصیهٔ مالی نیست. اندیکاتورها بر دادهٔ تاریخی/ورودی محاسبه می‌شوند؛ کیفیت داده، تنظیمات، تغییر رژیم و اجرا می‌توانند نتیجه را عوض کنند. پیش از استفادهٔ واقعی، فقط در محیط آزمایشی و با ریسک کنترل‌شده ارزیابی کن.')
        self.finish_page()


def main():
    register_fonts()
    indicators = export_catalog()
    doc = GuidePDF(OUT)
    doc.draw_cover(len(indicators))
    doc.draw_intro()
    doc.draw_toc(indicators)
    for item in indicators:
        doc.draw_indicator(item)
    doc.draw_appendix()
    doc.end()
    print(f'Created {OUT} ({OUT.stat().st_size:,} bytes; {doc.pages} pages; {len(indicators)} indicators)')


if __name__ == '__main__':
    main()
