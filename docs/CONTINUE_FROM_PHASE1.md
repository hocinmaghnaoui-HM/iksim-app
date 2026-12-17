# IKSIM — CONTINUATION GUIDE FROM PHASE 1

## نقطة التوقف

تم تنفيذ وحفظ **Phase 1: The First Echo & The Gateway**.

الفرع الرئيسي هو `main` والمستودع هو:

```text
https://github.com/hocinmaghnaoui-HM/iksim-app
```

الرابط الإنتاجي المتوقع:

```text
https://iksim.pages.dev
```

## ما تم تنفيذه

- `The First Echo` كمقدمة سينمائية متحركة Mobile-first.
- `The Gateway` كبوابة تفاعلية بعد المقدمة.
- مشاهد الضوء والنجوم والمدارات والتصدع والنواة.
- زر تخطي المقدمة.
- زر تشغيل وكتم الصوت.
- دعم `prefers-reduced-motion`.
- انتقال التسجيل الجديد إلى `/?welcome=1`.
- تسجيل الدخول للمستخدم الحالي يبقى على Home مباشرة.
- استئناف حالة البوابة محليًا إذا أعاد المستخدم فتح الصفحة أثناء المرحلة.
- استخدام الأصول الرسمية الحالية دون إعادة رسمها.

## الملفات المهمة

```text
client/src/components/FirstEchoExperience.tsx
client/src/pages/AuthPage.tsx
client/src/pages/Home.tsx
client/src/index.css
```

وثائق المرجع:

```text
docs/world/
docs/experience/
```

## تشغيل المشروع محليًا

```bash
pnpm install
pnpm check
pnpm test
pnpm build
pnpm dev
```

للمعاينة الثابتة فقط:

```bash
pnpm dev:static
```

## طريقة تجربة Phase 1

1. افتح `/register`.
2. أنشئ حسابًا جديدًا.
3. بعد نجاح التسجيل ينتقل التطبيق إلى `/?welcome=1`.
4. شاهد `The First Echo` أو اضغط `تخطي المقدمة`.
5. تفاعل مع `The Gateway`.
6. اضغط «اقترب من البوابة».
7. حاليًا تعود التجربة إلى Home لأن `Awakening Test` لم يُنفذ بعد.

## حالة الحفظ الحالية

لا توجد Story Flags خادمية بعد. الحالة الحالية تستخدم `localStorage` بمفتاح مرتبط بمعرّف المستخدم:

```text
iksim:first-echo:<user.id>
```

القيم الحالية:

```text
gateway
completed
```

هذا حفظ مؤقت على مستوى المتصفح والجهاز فقط. لا يجوز اعتباره دليلًا موثوقًا على إنجاز اللاعب، ولا يضمن الاستمرارية بين الأجهزة أو بعد حذف بيانات المتصفح.

## ما لم يتم تنفيذه بعد

- `Awakening Test`.
- حفظ Story Flags في Backend.
- Identity Revelation.
- NPCs وDialogue.
- World Discovery والخريطة القابلة للتفاعل.
- First Mission وQuest Log.
- سجل Achievements وDiscoveries.
- إعادة مشاهدة المقدمة من Settings أو Archive.
- Audio assets نهائية من `jsfxr` أو `kenney-ui-audio`.

## الخطوة التالية المقترحة

قبل تنفيذ أي مرحلة جديدة:

1. مراجعة تجربة `The First Echo` و`The Gateway` بصريًا على الهاتف.
2. اعتماد تصميم `Awakening Test` نصيًا وتفاعليًا.
3. تصميم Story State خادمية قبل إضافة أي نتيجة دائمة.
4. إضافة جدول أو نموذج حفظ لاختبار الاستيقاظ فقط بعد الموافقة.
5. تنفيذ اختبار الاستيقاظ دون تعديل Wallet أو IU أو Social Tiers.
6. ربط نتيجة الاختبار مستقبلًا بـProfile بعد اعتماد الحقول.

## قواعد لا يجوز كسرها

- لا تجعل شراء IU شرطًا للقصة أو فتح العوالم.
- لا تمنح الدفع أفضلية تنافسية.
- لا تغير الأيقونة أو الشعار أو عملة IU الرسمية.
- لا تعيد رسم الأصول الرسمية أو تخلط وجهي عملة IU كقطعتين.
- لا تعدّل Wallet أو Treasury أو Social Tiers ضمن قصة الدخول.
- لا تعتبر `localStorage` مصدر حقيقة خادميًا.
- لا تضف إنجازات أو مكافآت لحسابات لم تنفذ الفعل فعلًا.
- لا تجعل NPC أو Bot يبدو لاعبًا بشريًا حقيقيًا.
- لا تبدأ Phase 3 Social Tiers قبل مراجعة واعتماد المرحلة السابقة.

## التحقق قبل أي Commit جديد

```bash
pnpm check
pnpm test
pnpm build
git diff --check
git status --short
```

يجب مراجعة `git diff` وعدم إدخال تغييرات على Backend أو Schema إلا بعد موافقة صريحة وتصميم مستقل.

## النشر

النشر الحالي مرتبط عادةً بالفرع `main` في Cloudflare Pages. بعد رفع Commit جديد:

1. راقب Build في Cloudflare Pages.
2. افتح `https://iksim.pages.dev`.
3. اختبر مستخدمًا جديدًا ومستخدمًا حاليًا.
4. افحص Console وNetwork وHorizontal Overflow.
5. لا تعتبر النشر ناجحًا قبل التحقق من Auth وHome وWallet وProfile.
