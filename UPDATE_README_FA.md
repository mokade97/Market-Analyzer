# بستهٔ آپدیت Market Analyzer v170 — راهنمای فارسی

این فایل یک **بستهٔ overlay** است، نه clone کامل پروژه و نه patch مبتنی بر Git. فایل‌ها با مسیرهای نسبی مخزن داخل ZIP قرار گرفته‌اند. ZIP را روی clone سالمِ همان پروژه (ریشهٔ مخزن) extract کنید و فایل‌ها را جایگزین کنید.

## محتوای تغییرات
- ممیزی قاضی #۵/#۸: provenance و hashها، لاگ JSONL محدودشونده و fail-closed.
- مقایسهٔ net-of-cost، chronological و OOS با embargo؛ بدون فعال‌سازی خودکار.
- QT، SSMT و Asia 4H فقط در مسیر shadow/نمایشی؛ خارج از ورودی قاضی و تصمیم‌های معاملاتی.
- پنل ممیزی در UI ربات و درخواست بازحساب اندیکاتورها پس از به‌روزرسانی Lens.
- خروجی‌های بازساخته‌شدهٔ v170: `index.html`، `bot/engine.js`، `sw.js`، بستهٔ فرمول‌ها و فایل‌های مستندشده در manifest.
- تست‌های ممیزی و shadow به اسکریپت `npm test` اضافه شده‌اند.

## اعتبارسنجی انجام‌شده
- `python3 build.py`: موفق.
- بررسی نحوی JavaScriptهای تغییرکرده: موفق.
- `npm test`: ۴۶۳ تست اصلی + ۱۱ تست audit + ۱۰ تست shadow، همگی موفق.

## اعمال روی Git
ابتدا ZIP را روی ریشهٔ clone سالم extract کنید، سپس در همان clone اجرا کنید:

```bash
git status --short
git add -A
git diff --cached --stat
git diff --cached
# پس از بازبینی:
git commit -m "Add #5/#8 research audit and shadow-only overlays"
git push
```

پوشهٔ `node_modules` را stage نکنید. **`bot/state.json`، `bot/public/bot.json`، `.git` و فایل‌های credential عمداً در بسته نیستند.** runner واقعی ربات برای ساخت این بسته اجرا نشده؛ بنابراین تولید `judge-audit.jsonl` یا نتیجهٔ معاملاتی live جزو این تحویل نیست.

در این workspace، ارجاع `.git` به worktree موجودی نمی‌رسد؛ پس commit/push از این مسیر انجام نشده است. برای push واقعی ZIP را روی clone سالم اعمال کنید یا ابتدا metadata مخزن را تعمیر کنید.
