# تشخيص النشر — IKSIM

## التاريخ

2026-12-19

## النسخة المنشورة

- الموقع: https://iksim.pages.dev
- آخر deployment مؤكد: https://dfde8032.iksim.pages.dev
- commit: `584fe4e` — `feat: add world detail mission flow`
- Cloudflare Pages project: `iksim`
- المصدر: GitHub `hocinmaghnaoui-HM/iksim-app`, الفرع `main`

## نتيجة الفحص

الواجهة الثابتة تُحمّل بنجاح، والمسارات العامة تعمل. لكن المشروع مضبوط في Cloudflare Pages على:

```text
Build command: npm run build
Destination: dist/public
```

وهذا ينشر Vite static output فقط. خادم Express/tRPC الموجود في `server/_core/index.ts` لا يتم تشغيله داخل Pages.

التحقق من الإنتاج أعاد HTML بدلاً من JSON:

```text
GET https://iksim.pages.dev/api/health
Status: 200
Content-Type: text/html; charset=utf-8

GET https://iksim.pages.dev/api/trpc/auth.me
Status: 200
Content-Type: text/html; charset=utf-8
```

ولهذا يظهر في التسجيل:

```text
Failed to execute 'json' on 'Response': Unexpected end of JSON input
```

## القرار التقني المطلوب

يجب اختيار أحد المسارين قبل اعتبار التطبيق لعبة تعمل في الإنتاج:

1. إبقاء Cloudflare Pages للواجهة ونشر Express/tRPC كخدمة Backend منفصلة ثم ضبط عنوان API الإنتاجي.
2. نقل API إلى Cloudflare Workers/Pages Functions باستخدام Fetch adapter وتوافق قاعدة البيانات مع بيئة Edge، وهو ترحيل معماري أكبر.

لا يجوز معالجة المشكلة بإرجاع `index.html` أو بيانات وهمية من `/api`.
