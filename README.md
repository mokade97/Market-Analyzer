# تحلیل‌گر بازار (Market Analyzer) — PWA

اپلیکیشن وب نصب‌شدنی (PWA) برای تحلیل، مدیریت ریسک، بک‌تست و پایش بازار کریپتو/فلزات — بدون سرور، بدون حساب کاربری، همه‌چیز روی گوشی شما.  
زبان: فارسی / انگلیسی · تم تیره/روشن · کار با یک فایل `index.html`.

> ⚠️ این نرم‌افزار ابزار آموزش و تحلیل است، نه مشاوره‌ی سرمایه‌گذاری. هیچ بخشی از آن سفارش واقعی ثبت نمی‌کند و به هیچ صرافی کلید ندارد.

## آخرین به‌روزرسانی — v169

- MACRO روی 1m، 5m و 15m با timeframe همان چارت کار می‌کند؛ بالاتر از 15m پیام محدودیت باقی می‌ماند.
- واچ‌لیست اندیکاتورها عمودی و ردیفی است.
- ابزار ترسیم Fixed Range Volume Profile با انتخاب دو نقطه، تنظیم ردیف‌ها/ناحیهٔ ارزش/عرض و برآورد OHLCV اضافه شده است؛ دادهٔ tick/footprint نیست.
- PDF راهنمای اندیکاتورها در `docs/INDICATOR_GUIDE_FA.pdf` با Vazir ساخته شده و Regular/Bold در PDF تعبیه شده‌اند.
- `docs/indicator-formulas/` شامل سورس JavaScript کاتالوگ ۱۰۵تایی و ۱۰۵ اسکریپت Pine v6 است. بازبینی فرمول‌ها محاسبهٔ فعال DPO را اصلاح کرد و اسکریپت‌های Pine برای Aroon، SQZ و Stoch RSI را هم‌تراز کرد؛ جزئیات و مواردی که عمداً تغییر نکرده‌اند در `FORMULA_AUDIT_FA.md` آمده است. اسکریپت‌های تقریبی صریحاً علامت‌گذاری شده‌اند؛ compile نهایی Pine را در Pine Editor بررسی کنید.

برای بازسازی برنامه و بستهٔ فرمول‌ها از ریشهٔ پروژه `python3 build.py` اجرا کنید؛ برای بازسازی PDF نیز `python3 tools/build_indicator_guide.py`. آزمون کامل: `cd tests && npm ci && npm test`.

---

## فهرست

1. [امکانات در یک نگاه](#امکانات-در-یک-نگاه)
2. [تب‌ها](#تبها)
3. [نصب و انتشار](#نصب-و-انتشار)
4. [کلیدهای API](#کلیدهای-api)
5. [ربات ۲۴ساعته (Lens-Bot)](#ربات-۲۴ساعته-lens-bot)
6. [به‌روزرسانی](#بهروزرسانی)
7. [ساختار پروژه و بیلد](#ساختار-پروژه-و-بیلد)
8. [داده‌ها، حریم خصوصی و محدودیت‌ها](#دادهها-حریم-خصوصی-و-محدودیتها)
9. [عیب‌یابی](#عیبیابی)

---

## امکانات در یک نگاه

| بخش | چه می‌کند |
|---|---|
| 🧮 ماشین‌حساب | اندازه‌ی پوزیشن، مارجین، اهرم، لیکوئید، R:R، چند TP، سقف ریسک روزانه، «چک ریسک» قبل از ورود |
| 🔎 اسکرینر | اسکن بازار فیوچرز (1D + 4H)، امتیاز روند، الگوی Minervini (TT/RS)، امتیاز Lens، واچ‌لیست، هشدار قیمت، اسکن دستی ۳۳ اندیکاتوری با ۹ پریست |
| 📈 چارت | TradingView / FreeCharting / TheFreeChart + چت با AI روی داده‌ی واقعی همان نماد + تحلیل تصویری چارت |
| 🌍 بازار AI | تحلیل ماکرو ساختاریافته، ترند CoinGecko، جریان پول مشتقات (فاندینگ/OI/L-S) |
| 🧰 ابزارها | **Lens** (موتور محلی بدون AI: امتیاز، رژیم ۴خانه، ساختار/BOS/CHoCH، واگرایی، فیبو، الگوهای کلاسیک، SMC/ICT)، ماشین زمان، آزمایشگاه استراتژی، میزگرد ۶ ایجنت AI، پایش خودکار واچ‌لیست |
| 📊 بک‌تست | **استودیوی بک‌تست** (۲۳ استراتژی + سازنده‌ی سفارشی، تا ۵۰۰۰ کندل، IS/OOS) و **بازپخش** کندل‌به‌کندل با چارت سریع Lightweight Charts، ۲۸ اندیکاتور، ابزار ترسیم کامل مشابه TradingView، قفل ترسیم، معامله‌ی دستی/خودکار و تست استحکام |
| 🤖 ربات | نتیجه‌های ربات ۲۴ساعته‌ی GitHub Actions (ستاپ‌ها، پوزیشن‌های مجازی، قاضی AI، دفتر سایه) + دفتر سیگنال‌های Lens داخل اپ |
| 🏦 صرافی مجازی | شبیه‌ساز فیوچرز USDT-M با ۱۰۰ دلار: اهرم خودکار، لیکوئید، کارمزد، لغزش، فاندینگ؛ جبران کندل‌های ازدست‌رفته |
| 📒 ژورنال | ثبت معاملات، نتیجه، درس هر معامله، Expectancy/PF، مدار قطع‌کن ریسک |
| ⚙️ تنظیمات | کلیدها، حساب/ریسک، اسکیل «تحلیل‌گر ارشد»، بکاپ/بازیابی JSON |

هر تب یک دکمه‌ی **?** دارد که راهنمای کامل همان بخش را باز می‌کند.

---

## تب‌ها

### 🧮 ماشین‌حساب
ورودی: نماد (اختیاری)، قیمت ورود، SL، TP، ضرر مجاز (مبلغ یا درصد سرمایه)، اهرم **یا** مارجین. خروجی: اندازه‌ی پوزیشن، ارزش، مارجین، قیمت لیکوئید (با MMR)، R:R (وزنی با چند TP)، کارمزد. «چک ریسک» ستاپ را با Lens، HTF، کش‌شدگی، CHoCH، الگوهای خلاف، آزمایشگاه استراتژی و مدار قطع‌کن می‌سنجد. «ثبت در ژورنال» معامله را ذخیره می‌کند.

### 🔎 اسکرینر
صرافی و Top-N را انتخاب و «اسکن بازار» را بزنید. ستون‌ها: تغییر 1D/4H، RSI، فاصله تا EMA، امتیاز روند، TT n/7، 🎯 Lens. با زدن روی هر سطر صفحه‌ی جزئیات (چارت آفلاین، گزارش AI/بدون AI، هشدار، واچ‌لیست) باز می‌شود. **اسکن دستی** روی ۴۰ نماد با ۳۳ اندیکاتور و ۹ پریست در ~۳ ثانیه.

### 📈 چارت
نماد را تایپ کنید یا از **▾** (فهرست جست‌وجوپذیر: ⭐ اخیر، 🥇 فلزات، 🪙 ۱۵۰ رمزارز برتر با تغییر ۲۴ساعته) انتخاب کنید. نماد/تایم‌فریم این تب مرجع همه‌ی ابزارهاست. پایین چارت: چت با Gemini/ChatGPT که داده‌ی زنده‌ی همان نماد (قیمت، EMA، RSI، ATR، سطوح، پکت Lens) را می‌بیند؛ «📸 تحلیل تصویری» چارت را خود اپ رسم و تحلیل می‌کند.

### 🌍 بازار AI
گفتگوی آزاد یا تحلیل ساختاریافته (فاز بازار → محرک‌ها → نقدینگی → سطوح → سناریوها → ریسک‌ها → اقدام) با بلوک داده‌ی زنده (BTC/ETH، دامیننس، F&G، فلزات، فاندینگ). پنل‌های ترند CoinGecko و جریان پول مشتقات.

### 🧰 ابزارها
- **🎯 Lens**: محاسبه‌ی محلی روی آخرین کندل بسته: امتیاز −۱۰۰…+۱۰۰، رژیم ۴خانه (Q1–Q4) با پلی‌بوک، ستاپ‌ها (پولبک EMA، Zone Break، انگالفینگ، Champion absorption، پروفایل حجم)، ساختار (BOS/CHoCH، واگرایی، فیبو)، الگوهای کلاسیک چارت، نواحی SMC/ICT (FVG/OB/Breaker/VI)، کش‌شدگی، پلن با اندازه‌ی پوزیشن.
- **⏱ ماشین زمان**: همان قاعده روی تاریخچه‌ی همان نماد (N، Win%، T1/T2%، Avg R).
- **🧪 آزمایشگاه استراتژی**: ۱۰ استراتژی با خروج و هزینه‌ی یکسان؛ حکم «مزیت دارد / ضعیف / منفی».
- **⚖️ میزگرد ایجنت‌ها**: تکنیکال، ماکرو، سنتیمنت، وکیل گاو، وکیل خرس، مدیر ریسک.
- **📡 پایش خودکار** واچ‌لیست با نوتیفیکیشن (تا وقتی اپ باز است).

### 🧪 پژوهش استراتژی (v126)
استراتژی تازه‌ی **TEP — پولبک انگالف روندی (ورود-و-برگشت)** در استودیوی بک‌تست؛ حاصل آزمون روی سبد ۱۰ نماد 4H با واک‌فوروارد فصلی (گزارش کامل و هشدارها: `research/REPORT.md`). تنظیم مرجع: 4H · استاپ ۲×ATR · هدف 50R · تریل ۰ · ✓ خروج با سیگنال مخالف · حداکثر نگهداری ۳۰۰. برد ≈۲۱٪ با نگهداری چندهفته‌ای؛ روی 1H قابل اتکا نیست.
استراتژی دوم: **VAB — شکست ناحیه‌ی ارزش (پروفایل حجم + پذیرش)**؛ ۵ سال × ۱۰ نماد 4H: +۰٫۲۰R، برد ۳۱٪، DD ۲۷R، هر سال مثبت، ۴۵/۴۵ ترکیب پارامتر مثبت. تنظیم مرجع: 4H · استاپ ۱٫۵×ATR · تریل ۳ · حداکثر ۱۶۰ کندل. همبستگی با TEP ۰٫۴۱ → مکمل.
**صرافی مجازی** حالا هر سه استراتژی ICHI / TEP / VAB را معامله می‌کند (تیک‌ها در تنظیمات؛ TEP و VAB فقط 4H، هر کدام با مدل خروج خودش: TEP برگشت با سیگنال مخالف، VAB تریل ۳×ATR). تغییر تیک‌ها = شبیه‌سازی از نو.

### 📚 اندیکاتورها (v125)
- **۸۲ اندیکاتور** در منوی `ƒx` چارت (بازپخش/بک‌تست): گروه‌بندی روند / مومنتوم / حجم / نوسان / ساختار-SMC / سیگنال + جستجو.
- **راهنمای کامل اندیکاتورها**: دکمهٔ ❓ در منوی ƒx یا «?» کنار هر اندیکاتور، و دکمهٔ «📚 راهنمای کامل» در راهنمای تب چارت/بک‌تست. هر مورد: چیست، فرمول، چطور خوانده می‌شود (فارسی/انگلیسی).
- اندیکاتورهای ساختاری: سطوح نقدینگی با امتیاز قدرت ★1–5 و sweep/BRK/PB، EQH/EQL، رنج + پرمیوم/دیسکانت، اردربلاک حجمی، FVG با CE، BOS/CHoCH با تأیید فیبو، باکس فشردگی با تفکیک حجم، خط‌روند خودکار با شمارش برخورد، VCP، گوه/ولف (بتا)، رژیم ۵حالته، رادار نقدینگی با امتیاز ۰–۶.
- **اندیکاتور سفارشی JS** (`✎JS` در منوی ƒx): کد در iframe ایزوله اجرا می‌شود و به‌صورت U1..Un ثبت می‌شود.
- نوع چارت (کندل / توخالی / Heikin Ashi / خطی / ناحیه)، مقیاس Log/%، مقایسه با نماد دوم، شمارش‌معکوس بسته‌شدن کندل و لینک اشتراک: دکمهٔ 🕯 در نوار چارت.
- صحت‌سنجی: `tests/oracle.py` خروجی ۴۸ اندیکاتور را با pandas-ta مقایسه می‌کند (همه در تلورانس).

### 📊 بک‌تست
سوئیچ بالای صفحه: **📊 بک‌تست | 🎬 بازپخش**.
- **استودیو**: نماد/تایم‌فریم (15m–1W)/تعداد کندل → استراتژی (ایچیموکو، سوپرترند+EMA، کراس EMA، پولبک EMA، دانچین، RSI، بولینگر، MACD، DI/ADX، EMA+RSI50+انبساط نوسان، 🧩 سازنده) → خروج/هزینه‌ها → اجرا: آمار، منحنی سرمایه، جدول معاملات، IS/OOS.
- **بازپخش**: تا ۱۰۰۰ کندل، آینده پنهان. نوار چارت: تایم‌فریم، ƒx اندیکاتورها (۱۴ روی چارت + ۱۴ پنل جدا با ارتفاع قابل تغییر)، ✏ ترسیم (خطوط، کانال‌ها، رگرسیون با Pearson R، فیبوناچی تا 4.236، شکل‌ها، پوزیشن لانگ/شورت، اندازه‌گیری، متن)، 🧲 آهنربا، 🔒 قفل، ✋ دست، ↶، 🗑، 📷، ⛶ افقی. انتخاب ترسیم فقط با **تَپ** است؛ پیمایش/پینچ هرگز ترسیم را جابه‌جا نمی‌کند. معامله‌ی دستی و خودکار با استراتژی انتخابی، ⚙️ تنظیمات معامله، 📐 طرح معامله، 🧪 تست خودکار استراتژی‌ها + فیلتر بقا + 🧬 تست استحکام (مونت‌کارلو، حساسیت، IS/OOS).

### 🤖 ربات
فقط نمایش نتیجه‌ها: وضعیت آخرین اجرا، کلیدها، ریل‌های ریسک، قاضی (حالت سایه)، دفتر سایه‌ی تحلیل، پوزیشن‌های باز/ستاپ‌ها/ردشده‌ها/بسته‌شده‌ها، و **دفتر سیگنال‌ها** (نتیجه‌ی واقعی ستاپ‌های Lens داخل اپ). راه‌اندازی در بخش [ربات ۲۴ساعته](#ربات-۲۴ساعته-lens-bot).

### 🏦 صرافی مجازی
پروفایل (محافظه‌کار/متعادل/تهاجمی/بدون تعقیب)، جهان ۵۰ ارز + فلزات، کتاب زنده‌ی بات، ریسک٪ و سقف اهرم → اسکن دستی یا خودکار هر ۵ دقیقه. موجودی، ارزش حساب، PnL باز، افت، مارجین، منحنی ارزش، پوزیشن‌ها (اهرم، لیکوئید، PnL)، تصمیم‌های ربات، خروجی JSON.

### 📒 ژورنال و ⚙️ تنظیمات
ژورنال: فیلتر باز/بسته، ثبت نتیجه و درس، آمار (Expectancy، PF، ساعت روز)، CSV/JSON. تنظیمات: ظاهر، نظر دوم، کلیدها، مدار قطع‌کن ریسک، حساب/ریسک Lens، اسکیل تحلیل‌گر ارشد، بکاپ/بازیابی کامل.

---

## نصب و انتشار

### GitHub Pages (پیشنهادی)
1. یک ریپوی **Public** بسازید و این فایل‌ها را در ریشه بگذارید:  
   `index.html`, `manifest.json`, `sw.js`, `icon.svg`, `icon-192.png`, `icon-512.png`, `.nojekyll`, پوشه‌ی `.well-known/` و (اختیاری) پوشه‌ی `bot/`.
2. **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save**.
3. آدرس: `https://USERNAME.github.io/REPO/` — در Chrome اندروید: ⋮ → **نصب برنامه** (Add to Home screen).

### APK (اختیاری)
[pwabuilder.com](https://www.pwabuilder.com) → آدرس بالا → Package for stores → Android → Generate.  
فایل `assetlinks.json` که PWABuilder می‌دهد را جایگزین `.well-known/assetlinks.json` کنید تا نوار آدرس در APK حذف شود.

### اجرای محلی
```bash
python3 -m http.server 8765
# http://localhost:8765/index.html
```
(Service Worker فقط روی https یا localhost فعال می‌شود.)

---

## کلیدهای API

همه‌ی کلیدها فقط روی همین دستگاه (localStorage) ذخیره و مستقیم به ارائه‌دهنده ارسال می‌شوند؛ سروری در میان نیست.

| کلید | کاربرد | از کجا |
|---|---|---|
| **Gemini** | چت چارت، تحلیل تصویری، بازار AI، میزگرد، اسکرینر (نظر دوم) | Google AI Studio |
| **OpenAI / OpenRouter / سفارشی** | همان‌ها با ChatGPT یا مدل‌های `:free` OpenRouter | platform.openai.com / openrouter.ai |
| **Twelve Data** (اختیاری) | قیمت اسپات طلا/نقره + DXY/SPX/US10Y در تب بازار AI | twelvedata.com |
| **آدرس bot.json** | نمایش نتیجه‌های ربات ۲۴ساعته در تب ربات | raw URL فایل `public/bot.json` ریپوی ربات |

بدون هیچ کلیدی: ماشین‌حساب، اسکرینر، Lens، بک‌تست/بازپخش، صرافی مجازی و ژورنال کاملاً کار می‌کنند.

---

## ربات ۲۴ساعته (Lens-Bot)

ربات، همان موتور Lens را بیرون از گوشی با **GitHub Actions** (رایگان) هر ۱۵ دقیقه اجرا می‌کند و فقط «معامله‌ی مجازی» می‌زند.

**راه‌اندازی**
1. ریپوی Public جدید (مثلاً `Lens-Bot`) → فایل‌های پوشه‌ی ربات را آپلود کنید: `bot.js, engine.js, desk.js, keycheck.js, config.json, package.json, skill.txt, README.md, .github/workflows/`.
2. **Settings → Secrets and variables → Actions**: `GEMINI_API_KEY` (اختیاری: `OPENROUTER_API_KEY`).
3. **Actions** را فعال و یک‌بار **Run workflow** بزنید؛ ربات `state.json` و `public/bot.json` را خودش می‌سازد.
4. آدرس raw فایل `public/bot.json` را در ⚙️ تنظیمات اپ وارد کنید.

**تنظیم:** `config.json` — حساب/ریسک٪، سقف پوزیشن‌ها، جهان نمادها (`universe.cryptoTop`, `forex`, `metals`, `classes`)، تایم‌فریم‌ها، `requireAI`، بودجه‌ی LLM.

> 🔴 **هشدار مهم:** `state.json` حافظه‌ی ربات است (پوزیشن‌ها، دفتر سایه، آمار). هنگام آپلود نسخه‌ی جدید **هرگز** آن را جایگزین نکنید. اگر اشتباهاً بازنویسی شد: در GitHub روی فایل → **History** → آخرین کامیت `bot-update` قبل از آپلود → Raw → محتوا را کپی و در `state.json` فعلی commit کنید.

---

## به‌روزرسانی

1. فایل‌های جدید (`index.html`, `sw.js`, `manifest.json` و در صورت تغییر `bot/engine.js`, `bot/skill.txt`) را در ریپوی Pages **replace** کنید.
2. اپ نصب‌شده با باز شدن بعدی نسخه‌ی جدید را می‌گیرد (Service Worker با نام کش `fcalc-vN` به‌روز می‌شود). اگر نگرفت: اپ را کامل ببندید و دوباره باز کنید (نسخه در بالای صفحه کنار عنوان دیده می‌شود).
3. داده‌های شما (کلیدها، واچ‌لیست، ژورنال، ترسیم‌ها، صرافی مجازی) در localStorage می‌مانند و با آپدیت پاک نمی‌شوند. برای اطمینان قبل از آپدیت‌های بزرگ از ⚙️ → **خروجی تنظیمات (JSON)** بکاپ بگیرید.

---

## ساختار پروژه و بیلد

```
futures-calculator/
├─ index.html              ← خروجی بیلد (تک‌فایل؛ همین را منتشر کنید)
├─ sw.js · manifest.json · icon*.png · icon.svg · .well-known/
├─ build.py                ← src/index.template.html + src/*.js → index.html ؛ نسخه را از sw.js می‌خواند
├─ src/
│  ├─ index.template.html  ← ساختار، CSS، i18n
│  ├─ screener.js          ← صرافی‌ها (OKX/Bybit/Gate)، klines، اسکرینر، کش
│  ├─ sympick.js           ← فهرست/جست‌وجوی نماد (▾)
│  ├─ mscan.js · features.js · lens.js · lensui.js · agents.js
│  ├─ lwc.js · lwchart.js  ← Lightweight Charts + موتور ترسیم/اندیکاتور بازپخش
│  ├─ btchart.js · replay.js · backtest.js · chartbar.js
│  ├─ watcher.js · flow.js · ledger.js · botui.js · paper.js · help.js
├─ bot/                    ← engine.js و skill.txt که build.py از lens.js تولید می‌کند
├─ tests/run.js            ← تست‌های واحد موتور (node tests/run.js)
├─ attic/                  ← کدهای حذف‌شده (موتور قدیمی KLineCharts) — در بیلد نیستند
└─ THIRD_PARTY.md · TODO.md
```

**بیلد:**
```bash
# نسخه را در sw.js بالا ببرید (fcalc-vN) سپس:
python3 build.py
node tests/run.js
```

---

## داده‌ها، حریم خصوصی و محدودیت‌ها

- **منابع داده:** کندل‌ها و تیکرها از OKX (fallback: Bybit، Gate)، اسکرینر از TradingView scanner (fallback OKX)، ترند و دامیننس از CoinGecko، F&G از alternative.me، فارکس (فقط ربات) از Yahoo Finance.  
- **فلزات** = پرپچوال‌های XAU/XAG/XPT (≈ اونس اسپات) و PAXG. **فارکس** در داخل اپ قابل بارگذاری نیست؛ فقط ربات آن را پایش می‌کند.
- همه‌چیز سمت کاربر است؛ هیچ داده‌ای به سرور ما نمی‌رود (سروری وجود ندارد). پاک کردن داده‌ی مرورگر = پاک شدن همه‌چیز → بکاپ JSON بگیرید.
- هشدارها/پایش خودکار فقط وقتی اپ باز است کار می‌کنند (محدودیت PWA)؛ برای ۲۴ساعته از ربات استفاده کنید.
- نتایج بک‌تست/بازپخش/صرافی مجازی «بعد از هزینه» ولی روی داده‌ی گذشته‌اند؛ تضمین آینده نیستند.

---

## عیب‌یابی

| مشکل | راه‌حل |
|---|---|
| نوار قرمز «JS error» | اسکرین‌شات بگیرید و اپ را کامل ببندید و باز کنید؛ اگر ماند، متن خطا را گزارش کنید |
| داده نمی‌آید / «داده‌ای نیامد» | VPN/DNS؛ OKX در بعضی شبکه‌ها فیلتر است. اپ خودکار Bybit/Gate را امتحان می‌کند |
| خطای 429 در AI | سهمیه‌ی رایگان تمام شده؛ کمی صبر یا مدل/کلید دیگر. جست‌وجوی وب را خاموش کنید |
| ربات «آخرین اجرا» قرمز | Actions را چک کنید (ممکن است GitHub اجرای زمان‌بندی‌شده را موقتاً متوقف کرده باشد → Run workflow دستی) |
| ریست شدن ربات | `state.json` بازنویسی شده → از History برگردانید (بالا) |
| آپدیت نمی‌آید | اپ را کامل ببندید و باز کنید؛ در Chrome: تنظیمات سایت → پاک کردن داده‌ی ذخیره‌شده (قبلش بکاپ JSON بگیرید) |

---

کتابخانه‌های شخص ثالث و مجوزها: `THIRD_PARTY.md`.

## v127 — 🎓 Trading Academy
- New header button 🎓 (next to 📓 journal) → `#page-learn`. Curriculum in `src/learn_data1..3.js` (9 modules, 38 lessons, 55 exercises: local quizzes, AI-graded exercises, hands-on tasks in Backtest Studio / Paper Exchange / Journal). Reference library (22 books) and the tutor skill prompt `LEARN_SKILL` live in `learn_data3.js`; it embeds the app's own research evidence (TEP/VAB/ICHI stats, negative results).
- UI/logic in `src/learn.js`: progress in `localStorage.fc_learn_prog` (done / quiz % / tutor grade), lesson view with markdown-lite, Socratic hints, "explain simpler / go deeper", free tutor chat.
- Separate **Tutor AI** settings card (`fc_tut_prov/base/key/model`): OpenAI, OpenRouter, Anthropic (messages API, browser CORS header), Gemini (generateContent with systemInstruction), DeepSeek, **AvalAI** (`https://api.avalai.ir/v1`, OpenAI-compatible, Iran), custom. Host preset dropdown, model datalist, list-models, test. Falls back to the chat OpenAI/Gemini key when empty.
- Tests: `tests/learn_check.js` (jsdom e2e: render, quiz, grading → progress, provider URL/headers for AvalAI/Anthropic/Gemini, chat).

## v128 — 🏪 Market-making lab
- Bot tab now has a segment [🤖 ربات | 🏪 مارکت‌میکینگ]. The MM card (`src/mmui.js`) reads `mm.json` from the VPS-hosted `mm-lab` (`mm-lab/mm.js`, see `mm-lab/README.md`): sim (pessimistic queue model) or OKX demo mode; ADAPTIVE vs FIXED baseline; PnL split spread/fees/inventory; 10 s adverse-selection metric; equity sparklines; params + metric guide.
- lens-bot workflow fetches `http://<vps>:8787/mm.json` into `public/mm.json` each run.

## v129 — 📐 Honest-stats toolkit, scorecard indicators, multi-chart
- **`src/quant.js`** (new, bundled before `lens.js`, also inside `engine.js` for the bot): GARCH(1,1) MLE (Nelder-Mead), GARCH σ-forecast stop, weekly-clustered t-stat, Benjamini-Hochberg FDR across strategy variants, Kelly (binary + continuous from R-multiples), and a built-in `plantedEdgeTest()` (one planted edge among noise variants must be the only approval — asserted in `tests/run.js`).
- **Backtest Studio**: stop mode ATR | GARCH; **Stops** tab (ATR vs GARCH, MAE/MFE in ATR units); **Factors** tab (avg R with/without volume / regime / extended / HTF / session filter); **Kelly card**; **TWRB** time-window range breakout strategy (00:00 UTC & 13:30 UTC presets).
- **Lens strategy lab**: `t_clustered`, `p_value`, `fdr_approved` per strategy; `EDGE` → `EDGE_UNCONFIRMED` when BH-FDR (q=0.1) does not approve; `strategies._fdr` summary; lab card shows it.
- **Calculator**: half-Kelly card from journal/ledger closed trades (n≥10) vs current risk %.
- **Indicators** (`ind2.js` + `indhelp.js`): **SDZ** (2-candle supply/demand boxes), **SCORE** (0–6 setup scorecard, plan, ✓/✗, on-chart stats, provisional last bar), **LVLT** (level power 1–5 + nearest-strongest table).
- **Multi-symbol scan**: universe floor (min $vol avg20, min ATR%, persisted `fc_ms_uni`) + **🧭 All scans** card dashboard.
- **Chart page**: `src/multichart.js` — collapsible 🗂 multi-chart grid of the watchlist (≤8 SVG mini-charts, EMA20/50, Δ%, nearest unbroken S/R), shared timeframe, tap → main chart. No external libs.
- **Academy**: m5l1 adds the 6th family (market making: spread edge, adverse selection + inventory, mm-lab result), Black-Litterman paragraph, Polymarket 0.99 / absorption examples; m6l2 adds the "correct stat, zero edge" NQ inside-bar example; QuantJourney (quants.md) in LEARN_BOOKS; two-row academy home buttons.
- **Bot** (`lens-bot`): `judgeShadow:true` (judge also scores shadow-only cards while ≥50 % of the daily LLM budget remains, `judgeShadowMinBudgetFrac`); judge v2 asks for a calibrated `p_t1` and `judgeReport.calibration` reports Brier score vs base-rate, skill and 5 calibration buckets; the research `<evidence>` block is now part of SKILL_TXT → `skill.txt`. SWEEP and chase/extended entries were already shadow-only via `liveStrategies`/`chaseShadow` (applies to scan and watch sources alike).
- Tests: `node tests/run.js` → 71 pass; `cd tests && node learn_check.js` green.

## v130 — 🎨 Drawing layers, STP/PLAN/DIP indicators, anti-repaint
- **Chart engine (`lwchart.js`)**: `_barColors` (per-bar candle colour from an indicator), `fill` shape kind (polygon between two series, per-segment colour), and a `~` prefix on indicator markers that sit on the forming candle (anti-repaint, TODO #162).
- **`src/ind3.js`** (new): **STPSR** (swing S/R 100 → STP / STP PB / ✗ failed), **MAFILL** (state-coloured EMA21 + price fill + double ribbon fill, coloured candles), **DIP** (Ichimoku cloud + Supertrend 10/2 & 20/4 + stepped pivots + EMA50/200, DIP marker), **STRONG** (strong buy/sell 3-of-4 + ⚡ momentum), **PLAN** (ENTRY/STOP/TARGET1-3 from the last SCORE≥4 signal, risk/reward boxes, active window). **ATRTS** upgraded in place (coloured candles + fill).
- **ind2 patches**: WOLFE → TP3 apex, broadening targets W×0.618/1/1.618, weak-R:R warning; FVG → opening gaps (OG). All have `indhelp.js` entries.
- **Auto-watch**: opt-in SMC alerts (`awSmc`, key `fc_aw_smc`): new order block (VOB) / price inside an open FVG, closed candles only.
- **Bot**: `judgeShadow:true` + `judgeShadowMinBudgetFrac:0.5` (v129) is the fix for "the judge is only called after a setup passes the rules, so the free quota is never used" — the judge now also scores shadow-only cards while ≥50 % of the daily LLM budget remains, so the shadow-judge scorecard reaches n≥40 faster.
- TODO: 35 more items ticked (several were already shipped in v125–v127 and only needed verification). #140 and #220 closed by a 5-year backtest (10 OKX perps, 4H; `research/REPORT.md` §۶): retest entry destroys the VAB edge (+0.13R → +0.03R, DD ×2) and an ADX regime filter is not stable across years/symbols — neither is ported. **TODO list is now empty.**
- Tests: `node tests/run.js` → 78 pass.

## v131 — 🎯 Academy Chart Lab, LWC chart tab, UI polish
- **Chart tab**: new source **LWC** (our Lightweight-Charts engine, `loadLw` in `screener.js`): live klines via `klinesAny`, 20-s refresh (`H.push`), in-chart timeframe switch, drawings/indicators as in Backtest/Replay. TheFreeChart & FreeCharting removed (hidden buttons, code kept). Controls in one compact row; browser button is icon-only ↗.
- **Academy Chart Lab** (`src/learnchart.js`, home button 🎯 + `type:'chart'` exercises in m1l2/m1l3/m3l3/m5l5/m8l1):
  - deterministic tasks graded by the app with ATR tolerance — swing high/low, open FVG, live order block, nearest unbroken R/S, logical stop, 20-bar hidden prediction (reveals the real bars afterwards), trend-line drawing (anchors must sit on confirmed swings); the answer is drawn on the chart; score persisted in `fc_learn_prog.chartlab`;
  - **AI-authored tasks**: the tutor model gets a compact numeric description of the visible chart (`chartLab.describe`) and returns one JSON question (tap-a-price or multiple choice) plus marks to draw; the app poses, grades and draws it; **🤖 Tutor explains** sends facts + the student's answer (never a screenshot).
  - engine hook: `H.onClick({t,price,i})` in `lwchart.js` (fires only when no drawing tool is active).
- **UI**: AI-market preset-question button now matches the send button; Auto-watch's 4 fields in one row with smaller labels; daily-cap message is a quiet hint instead of a red alert.
- Fullscreen (⛶) now shows only the chart (both TradingView and LWC): the tool strip, multi-chart card and other pages are hidden; LWC in-chart ⛶ toggles the same mode.
- Tests: `node tests/run.js` → 83 pass.

## v132 — execution audit, weekly decision report, circuit breakers, Chart-Lab Elo, trade review, exams, live-1% bridge, correlation
- **#221** FreeCharting/TheFreeChart code removed for good (markup, strings, screener branches, help text). Chart sources: TradingView | LWC.
- **#222 Execution audit** (Bot tab, `execAudit`): entry slippage in **R** (slip% × entry ÷ stop distance) by symbol / UTC-hour bucket / class / TF, threshold 0.08R (VAB edge ≈ +0.13R). Bot: `slipBlock` — a symbol with n≥`slipBlockN` fills averaging > `slipBlockR` is blocked from new paper entries (`ALERT_ONLY_SLIP`, FLAG once).
- **#223 Weekly shadow→decision report** (`filterReport` in bot, card in Bot tab): for AI-judge / ADX<30 / HTF-aligned / exclude-Q4 / no-extended, WITH vs WITHOUT, last 7 days + all-time, clustered by UTC day × side; verdict (KEEP/DROP/weak/inconclusive) only with ≥`filterMinClusters` (20) clusters on both arms. Shadow records now carry `adx` and `htf`.
- **#224 Circuit breakers enforced in the Paper Exchange** (`breaker()`): 3 consecutive losses → 24 h lock; daily loss ≥ 3 % → locked till UTC midnight; weekly ≥ 6 % → till Monday. Candle-time based (deterministic in catch-up). Override button exists but is logged in `S.cbOverrides` **and** as a journal entry (`PAPER ⚠️ OVERRIDE`). Config keys `cbStreak, cbLockH, cbDailyPct, cbWeeklyPct`.
- **#225 Chart Lab skill ratings**: Elo per skill (task rated 1000, K=32) stored in `fc_learn_prog.chartlab.elo`; new default task mode **🧠 Smart** picks the weakest / least-recently-practised skill; rating pills on the lab home and on each question.
- **#226 Review with tutor** (`src/review.js`, button on every closed journal trade): app fetches the candles around entry/exit and computes facts (stop vs swing in ATR, round-number stop, entry vs EMA20, MFE/MAE, R planned vs realised, best R within 20 bars after exit, session); tutor asks **3 Socratic questions** quoting those numbers; student answers; tutor returns one falsifiable rule to test on the next 20 trades + lesson to revisit. Saved on the journal entry (`x.review`).
- **#227 Module exams + certificates** (`src/learnexam.js`): up to 12 questions drawn from the module's lesson quizzes, reshuffled per attempt, pass ≥ 80 %; per-module SVG certificate (downloadable) and an Academy completion certificate when all modules are passed. Offline.
- **#228 Live 1 % bridge** (`lens-bot/live.js`, Bot-tab card): mirrors paper opens/closes to **OKX USDT-M swaps** only when every gate passes — `live.enabled`, three GitHub secrets, ≥20 independent shadow clusters, paper n≥30 with avg R>0 & PF>1; risk = `riskPct` (1 %) of OKX equity, notional ≤ `maxNotionalUSD` (50), `maxOpen` 1, lev ≤ 5, crypto only, SL/TP attached to the market order. Default `demo:true, dryRun:true` → progression dryRun → demo → real. Ships **disabled**.
- **#229 Portfolio correlation** (bot + paper): Pearson ρ of the last 30 daily log-returns vs every same-direction open position; ρ ≥ 0.8 → risk × 0.5 (`corrMax`, `corrMult`); shown as 🔗 on the position.
- Tests: `node tests/run.js` → 92 pass.
- **v132b LWC data/perf fix**: (1) OKX history pages are fetched in parallel by time window (1000 bars ≈ 0.5 s instead of 8 sequential round-trips); (2) Bitget `candles` silently capped at ~90 bars on 1D → now pages `history-candles?endTime` in parallel (540+ bars); (3) staged load — 300 bars painted first, 1000 merged in place (`H.extend`, view anchored by TIME of the right-edge bar; at-end views snap to the newest bar — fixes "chart shows the oldest 300 bars after extension"); (4) 90-s in-memory kline cache so switching back to a timeframe is instant.
- **v132c infinite history (LWC)**: dragging within 60 bars of the oldest candle lazily loads ~600 older bars (`H.onMore` → `klinesBefore`: OKX history-candles parallel pages → Bitget → Bybit → Binance), view anchored by time. The initial 1000 bars per timeframe are the same as TradingView's first page; history is now unlimited (OKX keeps 4H back to 2019).
- **v132d deeper default history**: per-timeframe background depth `LW_DEEP` (15m/1H/4H 3000 bars, 1D 2500, 1W 1000 = everything OKX has) fetched in rate-limit-friendly batches (8 parallel pages, 450 ms gap, retry once); new **⏪** toolbar button loads 600 older bars on demand (touch-friendly alternative to drag-to-edge, which now triggers 150 bars before the edge).


### v132e — SCORE indicator: lookahead fix + MIN 5
- `scoreSeries` S/R criterion now walk-forward (only pivots confirmed by the current bar, rolling 400-bar window). Previously it saw future pivots (small lookahead, ~0.01–0.03 R/trade).
- 5-year backtest (Bitget BTC/ETH/SOL 2021-11→2026-11, 0.14% round-trip cost, same exit logic): 4H +0.11 R/trade PF 1.18 (edge entirely from score 5–6; score 4 ≈ break-even), 1H PF 0.91, 15m PF 0.72 → threshold raised to **score ≥5** for markers/plan/stats; score 4 shown as a dim grey `4/6` marker only. PLAN follows the same threshold.
- Standalone re-run with MIN 5 (walk-forward): 4H pooled n879 +0.127 R/trade PF 1.20 MaxDD 24R (BTC PF 1.05, ETH 1.20, SOL 1.37); 1H n3724 +0.008 R PF 1.01 (break-even); 15m negative.
- Script: `reports/score_backtest.js` (workspace).


### v132f — Academy: photo answers
- Tutor chat and every AI / hands-on exercise have a **📷 Photo** button (camera or gallery, up to 4 images). Photos are downscaled client-side (≤1280 px JPEG q0.8) and sent inline to the tutor model: OpenAI-compatible `image_url`, Gemini `inline_data`, Anthropic `image` base64. The grading prompt tells the model to read the handwriting and flag illegible parts rather than guess.
- Exercise can be submitted with photo only (text optional). Chat history keeps images only for the last 3 messages (token budget). If the selected model has no vision, the error message says which models to pick.

## v135 — کارت «🎯 سیگنال‌ها» (ربات v135)
- بالای کارت Bot: کارت سیگنال‌ها از `bot.json` v2 (`signals[]`, `funnel`, `coverage`) با سه تب **فعال / فقط پایش / ردشده**. هدر: تازگی آخرین اسکن (سبز ≤۲۰ دقیقه، زرد ≤۹۰، قرمز)، خط **قیف** اجرای اخیر، **پوشش** (کلاس/تایم‌فریم/استراتژی/جهت کتاب زنده؛ 👁 = فقط پایش بنا به سیاست)، و **کارنامهٔ کاغذی به تفکیک استراتژی فعال** با هشدار «N معاملهٔ بسته از استراتژی‌های قبلی — شاهدِ استراتژی فعلی نیست».
- هر سیگنال: جهت، ورود/محدوده، SL/T1/T2/R، دلیل صدور، سطح ابطال، زمان انقضا (شمارش معکوس)، نتیجهٔ دفتر کاغذی (باز شد / سقف پر / مشغول / …)، HTF، نظر AI، منبع قیمت، نسخهٔ استراتژی، شناسه؛ دکمه‌های چارت و ماشین‌حساب.
- **حالت خالیِ توضیح‌دار:** «اسکن انجام شد و ستاپ معتبری نبود (+نرخ تاریخی ≈ ۶/هفته)» ≠ «دادهٔ ربات قدیمی است» ≠ «بخش بزرگی از داده نرسید» ≠ «ربات هنوز v135 نیست».
- **اعلان‌ها:** فقط برای سیگنال `ACTIVE` و منقضی‌نشده، با حذف تکرار بر اساس `id` (`fc_sig_notified`). برای bot.json قدیمی مسیر قبلی حفظ شده.
- تست: `tests/signals_check.js` (۱۲ مورد). گزارش بک‌تست قیف: `research/v135-ichi-funnel.md`.

## v134d — دو حالت در «مشورت با هوش مصنوعی دربارهٔ این چارت»
- مانند «بازار AI»: **💬 گفتگوی آزاد / آموزش** (پاسخ طبیعی، بدون قالب، دمای 0.7، نقد ترسیم‌ها و آموزش روی همین چارت) و **📋 تحلیل ساختاریافته** (SKILL + قالب اجباری ۷ بخشی: ساختار HTF→LTF، نقدینگی/سطوح، مومنتوم/مشتقات، سناریوها با تریگر، پلن معامله یا «بدون معامله»، ابطال، اطمینان؛ با اسکرین‌شات ضمیمه بخش «ترسیم‌های شما» اضافه می‌شود). انتخاب در `fc_chatmode` ذخیره می‌شود؛ متن پیش‌فرضِ ارسالِ بدون سؤال هم به حالت وابسته است.

## v134c — اسکرین‌شات LWC → تحلیل / گفتگو
- در پنجرهٔ اسکرین‌شات چارت دو دکمهٔ جدید: **🔎 ارسال برای تحلیل** (تصویر با نماد/تایم‌فریم به تب «تحلیل چارت» می‌رود و تحلیل خودکار شروع می‌شود) و **💬 ارسال به گفتگو** (تصویر با ترسیم‌ها به‌عنوان ضمیمهٔ پیام بعدیِ «مشورت با هوش مصنوعی» می‌نشیند؛ پیش‌نمایش قابل‌حذف بالای ورودی؛ ارسال بدون متن هم مجاز است). `window.chatAttachImage(b64)`.

## v134b — کندل زنده (WebSocket) + منطقهٔ زمانی چارت
- **کندل زنده:** چارت LWC علاوه بر پولینگ ۲۰ ثانیه‌ای، به وب‌سوکت عمومی OKX (`candle1m…1Wutc`) وصل می‌شود؛ هر تیک قیمت کندل جاری را به‌روز می‌کند. نقطهٔ سبز کنار شمارش‌معکوس = زنده، خاکستری = پولینگ. با تغییر نماد/تایم‌فریم اشتراک قبلی بسته و دوباره باز می‌شود؛ قطعی با backoff نمایی (تا ۶ تلاش) ترمیم می‌شود و پولینگ همیشه پشتیبان است. برای فلزات (XAU/XAG…) و تایم‌فریم‌های بدون کانال فقط پولینگ.
- **منطقهٔ زمانی (🕒 در نوار چارت):** `fc_tz` = `utc` (پیش‌فرض، هماهنگ با ربات) / `tehran` / `local` / سفارشی `±hh:mm`. فقط محور زمان، کراس‌هیر و لِجند جابه‌جا می‌شوند؛ ترسیم‌ها، share-hash، روز معاملاتی، PDH/PDL، VWAP و ربات روی UTC می‌مانند. `window.fcTz.{off,label,set}`.

## v134 — Academy full lessons
Every lesson now has a full-length section (📖 متن کامل درس) under the summary: step-by-step explanation, all formulas written out, a numeric example, one or two solved problems, and a self-check exercise with answer. Files `src/learn_full1.js … learn_full4.js` (`window.LEARN_FULL[lessonId]`). The tutor receives it as `LESSON_FULL` so "explain simpler / go deeper / grade" use the same material. Summary texts and exercises unchanged.

## v136 — «یک قرارداد» (اپ + ربات v136)
مشکل: ربات فقط ICHI SHORT 4H/1D کریپتو می‌گیرد، اپ هر چیزی را تحلیل می‌کند، صرافی دستی است — سه برچسب متفاوت برای یک ستاپ. v136 یک قرارداد می‌سازد، نه استراتژی جدید.
- **#250 قاضی سیاست در اپ** (`src/policy.js`): زیر کارت Lens هر چارت، همان predicate ربات (`shadowWhy` در bot.js، از `coverage` در bot.json) اجرا می‌شود: 🎯 ربات می‌گیرد / 👁 فقط پایش ربات / ⛔ خارج از ربات (نماد خارج از ۶۰ تا، تایم‌فریم اسکن‌نشده). نامزدی مثل ربات: LENS از event پکت + ICHI از همان strategy lab + ورود کش‌شده (maxExtAtr).
- **#251 تیکت معامله یکتا** (`botPolicy.ticketHtml`): از سیگنال ربات (دکمهٔ 🎫 در کارت سیگنال‌ها) یا تصمیم AI در Lens: Entry/SL/T1/T2، Qty و notional و اهرم حداقلی **با حساب اپ**، و برچسب سیاست؛ کپی یک‌لمسی برای OKX. تیکت غیرفعال هشدار «خارج از قرارداد» می‌گیرد.
- **#252 (ربات)** سقف ۲ جای تحلیل عمیق برای کارت‌های سایه (`maxShadowDeep`) + اولویت پایین‌تر برای سایه‌ها؛ شمارندهٔ `shadowDeferred` در قیف.
- **#253 یک حساب**: هشدار زرد اختلاف حساب دکمهٔ «🔗 حساب اپ = ربات» دارد (از `coverage.sizing`). همهٔ سایزها در اپ از `fc_acct × fc_riskpct` حساب می‌شوند.
- تست: `tests/signals_check.js` ۲۸ مورد؛ `tests/run.js` ۹۸.

## v143a — ⛶ واقعاً در تب چارت + چت بدون تصویر
- باگ: نوار LWC فقط `integrateBar().onFullscreen` را می‌دید؛ تب چارت آن را در `mount()` می‌دهد → دکمه هرگز ساخته نمی‌شد. حالا هر دو.
- چت: پیش‌فرض بدون اسکرین‌شات؛ CHART STATE + CANDLES (≤۱۲۰ کندل بستهٔ بازهٔ قابل‌مشاهده) کافی است. چیپ 📷 برای ضمیمهٔ اختیاری تصویر (`fc_chat_img`).

## v143 — 🎓 مربی AI روی چارت کاربر + ⛶ افقی
- ⛶ تمام‌صفحهٔ افقی به ابتدای نوار LWC منتقل شد (قبلاً انتهای نوار، خارج از دید موبایل).
- چت آزاد: با هر پیام اسکرین‌شات زندهٔ LWC (`H.snapshot`) + `CHART STATE` (ترسیم‌ها با ایندکس/نقاط، اندیکاتورها/پارامترها، بازهٔ قابل‌مشاهده) ارسال می‌شود؛ تاریخچه فقط تصویر آخرین پیام را نگه می‌دارد.
- chart-actions جدید: `remove{i}`, `move{i,price,price2?}`, `label{i,text}`. skill.txt در حالت آزاد هم به‌عنوان پس‌زمینهٔ متد/ریسک.
- چیپ‌های مربی (بررسی ترسیم‌ها / تکمیل چارت / درس / نمرهٔ ستاپ).

## v142a — 🐞 رفع خطای «fa is not a function» در کارت ربات (خط اندازه‌گذاری سیگنال)

## v142 — 🤖 کارت «سایهٔ AI» در تب ربات
نمایش `bot.json.aiShadow` (Lens-Bot v137g): کارنامهٔ all/long/short/score≥80، سیگنال‌های باز، تاریخچه، و حکم (COLLECTING / CANDIDATE / NOT BETTER). فقط گزارش.

## v141 — 🤖 بازوی MOM + اندازه/اهرم منفرد روی هر سیگنال
- کارت ربات (`botui.js`) خط اندازه‌گذاری هر سیگنال را نشان می‌دهد (`sizing` از bot.json: حساب، ریسک٪/$، اهرم ایزوله، مارجین، حجم، SL٪، فاصلهٔ لیکوئید، مدت نگهداری برای MOM).
- پس‌زمینه: بک‌تست ۲۰ نماد/۵ سال (`Lens-Bot/BACKTEST_v137d_comboB.md`) — ICHI SHORT + MOM بهترین سبد (+250٪ ریسک ثابت ۲٪، DD 13٪)؛ Combo B رد شد. MOM با تصمیم مالک به‌عنوان سیگنال منتشر می‌شود با وجود شواهد ضعیف (t 0.8).

## v140e — بازبینی خارجی (Antigravity) · پذیرفته‌ها
- `lensui.js`: نتیجهٔ AI بالای کارت، جزئیات فنی پیش‌فرض بسته، `term()` برای رژیم/HTF در lensDetail.
- `learn.js`: دکمهٔ مستقیم «تنظیمات مربی AI» (به `#setBtn`؛ نسخهٔ پیشنهادی به تب ناموجود اشاره می‌کرد)؛ Enter همچنان خط جدید و Ctrl/⌘+Enter ارسال (موبایل‌محور).
- `bot/skill.txt` همگام با Lens-Bot: `<method>` بازسازی‌شده (ضدهایپ، اهرم = مکانیک مارجین)، شواهد کامل، `<curriculum>`، `<signal_protocol>` با فیلد leverage.
- رد شده: `config.json` پیشنهادی (TEP/VAB در دفتر زنده با خروج ۴۰ کندلی، `strategyWeights.MOMENTUM` بدون کد)؛ ادعای look-ahead در `swingsAt` نادرست بود (j ≤ i+n ≤ L).

## v140 — 🗑 حذف مارکت‌میکینگ + رلهٔ داده روی VPS (بدون Worker)
- **قضاوت mm-lab (۵ روز شبیه‌سازی، ۲۳–۲۸ نوامبر، BTC/ETH/DOGE، میکر ۰٫۰۲٪):** هر ۶ واحد منفی — ADAPTIVE −۳۰٫۳/−۳۳٫۲/−۲۳٫۷$، FIXED −۱۷٫۵/−۶۱٫۷/−۳۸٫۸$ (هر سه با حد ضرر روزانه متوقف). spreadPnl < fees (BTC: ۳۸٫۵ در برابر ۴۰٫۷$) و adverse selection ۱۰ثانیه‌ای −۲ تا −۳ bps. بدون ریبیت/کولوکیشن لبه‌ای نیست → حذف کامل: تب 🏪 و `src/mmui.js` از اپ، `mm-lab/` و `public/mm.json` از ربات، سرویس روی VPS.
- **رلهٔ داده:** Cloudflare Worker حذف شد (WAF اوربیت Workers را بلاک می‌کند). جایگزین: `proxy/relay.js` (Node بدون وابستگی، allow-list، GET-only، کش ۱۰ ثانیه، فقط روی 127.0.0.1:8788) پشت Caddy روی `https://192.3.36.26:8443` (v140d: گواهی Let's Encrypt روی خودِ IP، پروفایل shortlived ~۶ روزه، تمدید خودکار acme.sh هر ۳ روز با توقف ~۱۵ ثانیه‌ای VpnHood؛ علت: DNS نام‌های sslip/nip از ایران ۳۰–۴۰ ثانیه گیر می‌کرد در حالی که IP خام فوری بود؛ نام‌های sslip/nip هم هنوز سرو می‌شوند) — قبلاً `https://192-3-36-26.sslip.io:8443` (پورت‌های ۸۰/۴۴۳ را VpnHood گرفته؛ گواهی Let's Encrypt با acme.sh در حالت standalone و توقف ~۱۵ ثانیه‌ای VPN، تمدید خودکار هر ۶۰ روز با همان هوک؛ نصب: `proxy/install-vps.sh`). آدرس پیش‌فرض `fc_proxy` همین است؛ قابل تغییر در اسکرینر → منبع داده.
- ⚠️ گام workflow «Fetch mm-lab report» در Lens-Bot باید توسط مالک حذف شود (#270).

## v139 — 🛢 منبع دادهٔ Ourbit (کالا / شاخص / فارکس / سهام)
- بررسی API: مستند رسمی فقط اسپات و با سرور نمی‌خواند؛ `futures.ourbit.com/api/v1/contract/*` (کلون MEXC) کامل کار می‌کند: ۷۵۶ قرارداد، kline تا ۲۰۰۰ کندل (زمان به ثانیه)، ticker/depth/funding. سفارش‌گذاری فیوچرز در API عمومی نیست. **CORS ندارد** → مرورگر مستقیم نمی‌تواند؛ پروکسی‌های عمومی (corsproxy/allorigins/codetabs) هم کار نمی‌کنند.
- ⚠️ یافتهٔ عملی: WAF اوربیت (خودش روی Cloudflare است) درخواست‌های Cloudflare Workers را بلاک می‌کند → در v140 Worker کنار گذاشته شد.
- راه‌حل: `proxy/ourbit-worker.js` (Cloudflare Worker رایگان، allow-list هاست‌های عمومی، GET-only، cache ۱۰ ثانیه). آدرس در اسکرینر → منبع داده → «آدرس پروکسی» (`fc_proxy`) + دکمهٔ تست.
- `EX.ourbit` در `screener.js` (top/klines/meta)، `symFor` → `BTC_USDT`، `chain(sym)`: نمادهای فقط-اوربیت همیشه از Ourbit؛ اگر پروکسی تنظیم نشده، Ourbit از زنجیره حذف می‌شود.
- `sympick.js`: `OURBIT_ONLY` (۲۴ نماد: BRENTOIL, NATGAS, COPPER, XAUT, SPX500, NAS100, US30, KODEX200, EUR, JPY, AUD, TRY, BRL, SAMSUNG→SMSN, TSMC, BYD, RELIANCE, DIS, UBER, EBAY, GME→GMEX, SOXS→SOXSX, TZA) + گروه «🛢 کالا/شاخص/سهام»؛ تب فارکس هم این جفت‌ها را نشان می‌دهد.
- چارت: نماد فقط-اوربیت همیشه روی LWC باز می‌شود (TradingView چنین نمادی ندارد)؛ WebSocket زندهٔ OKX برای آن‌ها غیرفعال (polling ۲۰ ثانیه).
- بدون تغییر در ربات، پوشش ۶۰ نماد و اجرای واقعی.

## v138 — ⚙ تنظیمات اندیکاتور، 👁 چشم سراسری، 💾 چیدمان‌ها (LWC)
- لجند LWC مثل TradingView: هر اندیکاتور یک سطر با نام + پارامترهای فعلی، مقدار زنده و دکمه‌های ⚙ / 👁 / ✕ (پنل‌های جدا هم).
- ⚙ سه تب: **ورودی‌ها** (جدول پارامتر با پیش‌فرض، بازه و راهنما)، **سبک** (رنگ/ضخامت/نمایش هر خط)، **راهنما**. هستهٔ کاتالوگ (`src/lwchart.js`) پارامتری شد: `params:{name:{d,min,max,step,fa,en}}` و `calc(k,P)`؛ `LWChart.paramsOf/labelOf`. تنظیمات در `fc_lw_indcfg` (مستقل از نماد). اندیکاتورهای ind2/ind3/JS بدون تغییر (فقط سبک/راهنما).
- 👁 در نوار بالا: پنهان/نمایش همهٔ اندیکاتورها بدون حذف (`H.setAllHidden`). 💾: تا ۱۰ چیدمان با نام (`fc_lw_layouts`)؛ بارگذاری/بازنویسی/تغییرنام/حذف/JSON (`src/indcfg.js`).
- اقدام‌های چارت: `{"indicator":"RSI","on":true,"params":{"len":9}}`؛ پرامپت فهرست اندیکاتورهای روشن و ورودی‌های قابل‌تنظیم را می‌دهد و مدل را به استفاده از اندیکاتورها به‌جای توصیف کلامی تشویق می‌کند. همچنان فقط پس از تأیید کاربر.
- تست: `tests/run.js` (+۶ مورد paramsOf/labelOf/calc با P).

## v137 — 🪄 اقدام‌های چارت: هوش مصنوعی روی چارت خودمان می‌نویسد
الهام از TradingView MCP (Claude Code ↔ دسکتاپ TradingView)، بدون سرور و دسکتاپ: چون چارت مال خودمان است، مدل (Gemini/GPT در «مشورت با AI دربارهٔ این چارت») در انتهای پاسخ یک بلوک `chart-actions` JSON می‌دهد و اپ آن را به‌صورت کارت پیش‌نمایش با چک‌باکس نشان می‌دهد؛ **هیچ‌چیز بدون «✅ اعمال روی چارت» انجام نمی‌شود.**
- اقدام‌ها (`src/chartact.js`): خط افقی / خط روند / پرتو / ناحیه / فیبوناچی / متن → موتور ترسیم LWC (برچسب و رنگ بنفش `AI`، دکمهٔ «🧹 حذف ترسیم‌های AI»)؛ روشن/خاموش کردن هر یک از ۸۲ اندیکاتور؛ هشدار قیمت اپ؛ تعویض نماد/تایم‌فریم؛ **اندیکاتور JS سفارشی** که مدل می‌نویسد (`indEditor.add` → همان iframe ایزولهٔ v125، ثبت به‌صورت U<n> و روشن شدن خودکار؛ کد قبل از اعمال قابل دیدن است؛ کدی با document/window/fetch/eval رد می‌شود).
- اعتبارسنجی: قیمت‌ها مثبت، زمان‌ها به نزدیک‌ترین کندل snap می‌شوند، شناسهٔ اندیکاتور باید موجود باشد، حداکثر ۱۲ اقدام.
- قرارداد v136 دست‌نخورده: ترسیم‌های AI «تحلیل آزاد»اند؛ کارت «قرارداد ربات» کنارشان می‌ماند.
- تست: `tests/chart_actions_check.js` (۱۶ مورد).
