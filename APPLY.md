# اعمال به‌روزرسانی آموزشی آکادمی روی clone محلی GitHub

این بسته فقط تغییرات آکادمی را دارد. توکن یا رمز در بسته نیست.

## مراحل

1. از صفحهٔ مخزن در GitHub، با **Code → Download ZIP** نسخهٔ فعلی را برای پشتیبان‌گیری بگیر؛ یا اگر clone محلی داری، قبل از ادامه `git status` را بررسی کن.
2. در پوشهٔ clone محلی پروژه، شاخهٔ اصلی را تازه کن:
   ```sh
   git switch main
   git pull --ff-only origin main
   ```
   اگر شاخهٔ اصلی مخزن نام دیگری دارد، `main` را با همان نام جایگزین کن.
3. فایل `trading-academy-visual-update.zip` را در **ریشهٔ همان clone** استخراج کن و در صورت پرسش، جایگزینی فایل‌ها را تأیید کن. ساختار `src/` و `tests/` را حفظ کن.
4. در ریشهٔ پروژه، بیلد را اجرا کن:
   ```sh
   python3 build.py
   ```
5. آزمون‌ها را اجرا کن (اگر وابستگی‌های تست نصب نیستند، ابتدا `npm install` را در پوشهٔ `tests` اجرا کن):
   ```sh
   cd tests
   node run.js
   cd ..
   ```
   باید همهٔ تست‌ها سبز باشند.
6. تغییرات را بازبینی کن:
   ```sh
   git status --short
   ```
7. فایل‌های مربوط را stage و commit کن:
   ```sh
   git add build.py src/index.template.html src/learn.js src/learn_visuals.js src/learn_visuals_more.js tests/run.js sw.js index.html
   git commit -m "Add visual explainers to Trading Academy"
   ```
8. روی GitHub بفرست:
   ```sh
   git push origin main
   ```

توکن را در چت یا داخل فایل پروژه قرار نده. برای push از احراز هویت GitHub خودت در دستگاه خودت استفاده کن. این فقط تغییرات را به GitHub می‌فرستد؛ انتشار وب‌سایت وابسته به تنظیمات جداگانهٔ مخزن است.
