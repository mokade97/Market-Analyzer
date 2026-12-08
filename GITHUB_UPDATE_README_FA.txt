به‌روزرسانی Market Analyzer v162 — بستهٔ Delta برای GitHub

محتوای ZIP ساختار پوشه‌ای مخزن را حفظ می‌کند. آن را روی ریشهٔ مخزن فعلی extract/merge کنید و فایل‌ها را جایگزین کنید؛ پوشهٔ .git و node_modules داخل بسته نیست.

تغییرات این بسته:
- اندیکاتور بومی Long/Short MTF با نام صریح «تقریبی»، Presetهای عمومی، ورودی‌های ۷ تایم‌فریم، رأی EMA/RSI و مارکرهای LONG/SHORT. این بازسازی دقیق LongShort PRO v2 نیست؛ سورس آن دریافت نشده است.
- Visible Range Volume Profile در فهرست اندیکاتورها و با تنظیم تعداد bin/ناحیهٔ ارزش؛ Fixed Range VP و VP دوره‌ای هم باقی هستند. حجم قیمت‌محور تقریبی از OHLCV است، نه دادهٔ معاملات تیک‌به‌تیک.
- چیدمان فعال اندیکاتورها، پارامترها، استایل/پنهان‌سازی و VRVP بین LWC تب چارت و Replay همگام است.
- خروجی bundle و service worker هم‌نسخه‌اند.

ساخت و آزمون پس از extract:
  python3 build.py
  cd tests && npm ci && npm test

نتیجهٔ آزمون در این نسخه: 332 passed, 0 failed در آزمون اصلی و 4 passed, 0 failed در آزمون runtime همگام‌سازی.

نکتهٔ داده: فایل‌های research/six_rules_5y_* در این بسته snapshotهای پژوهشی قدیمی‌اند؛ آن‌ها را نتیجهٔ تازه یا بک‌تست معتبر برای بازه/دادهٔ فعلی تلقی نکنید.

برای GitHub با Git: پس از extract، git status را بازبینی کنید، سپس git add/commit/push انجام دهید. برای رابط وب GitHub، ابتدا ZIP را extract کنید و فایل‌های داخل آن را در ریشهٔ مخزن بارگذاری کنید.
