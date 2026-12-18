# ملاحظة التسليم التالية — IKSIM

## حالة الإقفال

تم حفظ إعدادات دورة عمل الوكلاء داخل:

```text
docs/IKSIM_AGENT_WORKFLOW.md
```

الأصول المرجعية الأصلية ما زالت محفوظة خارج Git داخل:

```text
/home/ubuntu/iksim-reference/
```

لم يتم نسخ تطبيق Agency Agents أو Tauri أو Rust أو Svelte إلى Runtime اللعبة.

## حالة المستودع

- المشروع: `/home/ubuntu/iksim-app`
- الفرع: `main`
- الواجهة: React + Vite + TypeScript
- المشهد التفاعلي: Phaser 3
- الحالة والبيانات: Express + tRPC + Drizzle + PostgreSQL
- الاتجاه: Arabic RTL وMobile-first
- الاقتصاد: Wallet وIU وTreasury منفصلة عن القصة والاستكشاف

## ما تم نشره في هذه الخطوة

- إضافة وثيقة فريق الوكلاء ومسار الموافقات إلى `docs/IKSIM_AGENT_WORKFLOW.md`.
- إضافة هذه الملاحظة إلى `docs/NEXT_HANDOFF_AR.md`.
- لا توجد تغييرات على منطق Wallet أو IU أو Treasury.
- لا توجد أصول جديدة مدمجة في `client/public`.

## الخطوة التالية

ابدأ من الميزة المحددة في وثيقة الوكلاء:

```text
World Map Node Detail
```

المطلوب عند تنفيذها:

1. تثبيت عقدة `Feature Brief`.
2. تحويل لوحة التفاصيل الحالية إلى تجربة تفصيل واضحة على الهاتف، أو إضافة Modal إذا أثبت الاختبار الحاجة إليه.
3. استبدال `window.alert` برسالة واجهة RTL قابلة للوصول عند النقر على بوابة مقفلة.
4. الحفاظ على `world.getMapState` و`world.completeNode` كمصدر الخادم.
5. عدم منح IU أو تعديل Wallet عند إكمال العقدة.
6. اختيار نسخة واحدة فقط من خلفيات الخريطة المكررة قبل إدخال أصول جديدة.
7. تشغيل:

```bash
pnpm check
pnpm test
pnpm build
 git diff --check
```

8. فحص Desktop وMobile وRTL ثم تشغيل Code Review وReality Check.

## قواعد النشر

بعد أي تعديل لاحق:

```bash
pnpm check
pnpm test
pnpm build
git diff --check
git status --short
git add <files>
git commit -m "<message>"
git push origin main
```

بعد الرفع، تحقق من:

```text
https://iksim.pages.dev
```

اختبر على الأقل تسجيل الدخول، Home، Awakening، Exploration، Wallet، Profile، وWorld Map. لا تعتبر النشر ناجحاً قبل التأكد من عدم وجود أخطاء Console أو Horizontal Overflow على الهاتف.
