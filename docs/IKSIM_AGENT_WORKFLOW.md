# دورة عمل وكلاء IKSIM

## الغرض

تستخدم هذه الوثيقة كمرجع تشغيلي لتطوير IKSIM. الأدوار مأخوذة من كتالوج Agency Agents، لكن تطبيق Agency Agents نفسه لا يدخل في Runtime اللعبة. لا يتم نسخ Tauri أو Rust أو Svelte إلى مستودع IKSIM.

المستودع الأساسي:

```text
/home/ubuntu/iksim-app
```

الحزم المرجعية:

```text
/home/ubuntu/iksim-reference/agency-agents-app-0.3.3.zip
/home/ubuntu/iksim-reference/IKSIM_Asset_Pack.zip
/home/ubuntu/iksim-reference/IKSIM_Brand_UI_Assets.zip
/home/ubuntu/iksim-reference/IKSIM_WorldMap_Assets.zip
```

## قواعد ثابتة للمشروع

- IKSIM مبني على React 19 وVite وTypeScript وExpress وtRPC وDrizzle وPostgreSQL وPhaser 3.
- الواجهة العربية RTL وموجهة للهاتف أولاً.
- تقدم القصة والاستكشاف منفصل عن Wallet وIU وTreasury.
- لا تمنح المهام أو الاكتشافات IU تلقائياً.
- Phaser مسؤول عن المشهد والتفاعل البصري، وReact وBackend مسؤولان عن الحالة والبيانات.
- كل رقم في تصميم اللعب يبدأ كـ `[PLACEHOLDER]` إلى أن يختبر.
- لا يدخل أصل جديد إلى المشروع قبل تسجيل مصدره وأبعاده وحالته.
- لا تعتمد الموافقة على وصف لفظي مثل “احترافي” أو “جاهز للإنتاج”. يجب وجود اختبارات أو لقطات أو قياسات.

## الفريق الأساسي

| الدور | Persona المصدر | المسؤولية في IKSIM | المخرج الرئيسي |
|---|---|---|---|
| حارس النطاق | يكيّف من `testing/testing-reality-checker` و`project-management` عند الحاجة | يحدد هدف الميزة وحدودها | `Feature Brief` |
| مصمم تجربة المستخدم | `design/design-ux-architect.md` | بنية التدفق والحالات والتسليم الهندسي | `UX Flow` و`Design Contract` |
| مصمم اللعبة | `game-development/game-designer.md` | الحلقات والقواعد والتقدم والتوازن | `Mechanic Spec` أو `GDD Entry` |
| مصمم الواجهة | `design/design-ui-designer.md` | المكونات والـ tokens والتجاوب | `UI Specification` |
| مصمم السرد | `game-development/narrative-designer.md` | الحوار والـ lore وربط السرد بالميكانيكية | `Narrative Pack` |
| مصمم الخريطة والمكان | `game-development/level-designer.md` | مسارات World Map وإيقاع الاستكشاف | `Spatial Flow Spec` |
| مصمم الهوية | `design/design-brand-guardian.md` | حماية الهوية والشعار واللغة البصرية | `Brand Compliance Notes` |
| مصمم الحركة | يكيّف من `design/design-visual-storyteller.md` | الانتقالات والتوهج والحركة الخفيفة | `Motion Spec` |
| أمين الأصول | يكيّف من `game-development/technical-artist.md` | فحص الأصول وتسجيلها وضبط أدائها | `Asset Manifest` |
| مهندس React | `engineering/engineering-frontend-developer.md` | تنفيذ Shell والمكونات والصفحات | تغييرات React موثقة |
| مهندس Phaser | يكيّف من `engineering/engineering-frontend-developer.md` مع متطلبات Phaser | تنفيذ Scenes وEvent Bus والتفاعل | تغييرات Phaser موثقة |
| مهندس Backend | `engineering/engineering-backend-architect.md` | API والصلاحيات وحالة التقدم | `API Contract` |
| مهندس i18n | `engineering/engineering-i18n-engineer.md` | العربية وRTL وICU و`Intl` | `Localization Checklist` |
| مهندس التكامل | يكيّف من `engineering/engineering-api-platform-engineer.md` | ربط React وPhaser وtRPC وقاعدة البيانات | `Integration Notes` |
| مهندس الاختبار | `testing/testing-test-automation-engineer.md` | اختبارات Browser وE2E ثابتة | `E2E Plan` |
| مدقق الوصول | `testing/testing-accessibility-auditor.md` | WCAG وKeyboard وScreen Reader | `Accessibility Audit` |
| مختبر الأداء | `testing/testing-performance-benchmarker.md` | قياس الأداء وحجم الأصول وCore Web Vitals | `Performance Baseline` |
| مراجع الأمان | `security/security-appsec-engineer.md` | Threat Model ومراجعة API والمدخلات | `Security Review` |
| مراجع بوابة الواجهة | `design/design-ui-finish-gate-reviewer.md` | منع الواجهة العامة والمكررة | `UI Finish Gate` |
| مراجع الكود | `engineering/engineering-code-reviewer.md` | جودة البنية والتغييرات | `Code Review` |
| فاحص الواقع | `testing/testing-reality-checker.md` | مقارنة الادعاء بالتنفيذ والأدلة | `Reality Report` |

## الوكلاء الاختياريون

يتم استدعاؤهم عندما تتطلب الميزة ذلك:

| الدور | Persona المصدر | متى يستخدم |
|---|---|---|
| باحث UX | `design/design-ux-researcher.md` | عند اختبار فهم اللاعبين أو ترتيب الأولويات |
| Persona Walkthrough | `design/design-persona-walkthrough.md` | لمحاكاة رحلة لاعب جديد على الهاتف |
| Visual Storyteller | `design/design-visual-storyteller.md` | عند تصميم كشف بصري أو سرد تفاعلي |
| Game Audio Engineer | `game-development/game-audio-engineer.md` | عند إضافة صوت تفاعلي أو موسيقى حالات |
| Technical Artist | `game-development/technical-artist.md` | عند إضافة VFX أو مؤثرات كثيرة أو أصول ثقيلة |
| Economy Designer | `game-development/economy-designer.md` | فقط عند تصميم Wallet أو IU أو Treasury، مع فصلها عن القصة |
| API Tester | `testing/testing-api-tester.md` | عند تعديل tRPC أو مسارات البيانات |
| Performance Benchmarker | `testing/testing-performance-benchmarker.md` | عند إضافة Phaser أو صور أو حركة جديدة |
| Security Architect | `security/security-architect.md` | عند تغيير حدود الثقة أو المصادقة |
| Academic Narratologist | `academic/academic-narratologist.md` | عند توسيع بنية lore أو الرموز الثقافية |
| Academic Psychologist | `academic/academic-psychologist.md` | عند ضبط Awakening Trial أو استجابات اللاعب |

## دورة تنفيذ الميزة

### 1. بطاقة النطاق

ينشئ حارس النطاق بطاقة قصيرة:

```markdown
# Feature Brief

## الهدف
[ما الذي سيتحسن للاعب؟]

## نقطة الدخول
[من أي صفحة أو حدث يدخل اللاعب؟]

## نقطة الخروج
[إلى أين يذهب بعد الإكمال؟]

## الأنظمة المتأثرة
[UI / Phaser / Narrative / World Progress / API]

## خارج النطاق
[ما لن يتم بناؤه الآن]

## معيار النجاح
[سلوك يمكن اختباره]
```

تتوقف الدورة إذا كان الهدف لا يحدد سلوكاً قابلاً للاختبار.

### 2. تحليل تجربة اللاعب

يعمل UX Architect مع Player Journey Analyst. يحددان:

- ما يعرفه اللاعب قبل الميزة.
- ما يجب أن يفهمه خلال أول خمس ثوانٍ.
- الحالات: loading وempty وlocked وunlocked وerror وcompleted.
- الأولوية على الهاتف.
- ما الذي يحفظ عند الخروج والعودة.

المخرج هو `Design Contract` يحدد العنصر الأول الذي يجب أن تراه العين والفعل الأساسي المطلوب.

### 3. تعريف ميكانيكية اللعبة

يعمل Game Designer قبل كتابة الكود:

```markdown
# Mechanic Spec

**Purpose:**
**Player feeling:**
**Input:**
**Output:**
**Success condition:**
**Failure state:**
**Edge cases:**
**Tuning levers:**
**Dependencies:**
```

لا يضع الوكيل مكافأة IU ضمن المهمة إلا إذا كانت هناك موافقة صريحة على تغيير نظام Treasury.

### 4. كتابة السرد

يعمل Narrative Designer بعد تثبيت الميكانيكية. يربط كل قصة بنتيجة لعب أو كشف أو قرار. يجب أن يكون الـ critical path مفهوماً بدون قراءة lore اختياري.

كل عالم يستخدم ثلاث طبقات:

- **Surface:** معلومات المسار الأساسي.
- **Engaged:** معلومات للاعب الذي يستكشف أكثر.
- **Deep:** أسرار وروابط للاعبين المتخصصين في الـ lore.

### 5. فحص الأصول

يعمل Asset Librarian قبل التنفيذ البصري:

```text
ZIP
→ SHA-256
→ README
→ File List
→ Dimensions
→ Preview
→ Duplicate Check
→ Transparency Review
→ Classification
→ Proposed Usage
```

التصنيفات:

```text
Official
Reference
Prototype
Needs Review
Production Ready
Deprecated
```

القرارات الحالية:

- `IKSIM_Brand_UI_Assets.zip` هو المرجع الأول للشعار وأيقونة التطبيق وواجهة Hub.
- خلفيات الخريطة المتكررة بين الحزم تحتاج اختيار نسخة واحدة قبل الدمج.
- صور العوالم والبوابات مرجعية حتى مراجعة حواف الشفافية.
- لا يستبدل أي أصل من الحزم عملة IU ذات الوجهين.

### 6. تصميم الواجهة والحركة

يعمل UI Designer مع Motion Designer وBrand Guardian. يسلّمون:

- Component states.
- Mobile and desktop behavior.
- RTL rules.
- Focus and keyboard states.
- Motion triggers.
- `prefers-reduced-motion` behavior.
- Asset placement.

تُمنع المؤثرات التي تحجب حالة العالم أو نص القفل أو زر الإجراء.

### 7. عقد البيانات وAPI

يعمل Data/Backend Architect قبل التنفيذ:

```text
Narrative State
Quest State
World Unlock State
Discovery State
Wallet State
IU Treasury State
```

هذه الحالات لا تدمج في جدول واحد. يتحقق الخادم من شروط الإكمال، ولا تعتمد القواعد الحساسة على Phaser أو بيانات الواجهة.

### 8. التنفيذ

يعمل React Engineer وPhaser Engineer وBackend Engineer في حدود واضحة:

- React: الصفحات والمكونات والحالات وtRPC hooks.
- Phaser: Scenes والتحميل والتفاعل البصري وEvent Bus.
- Backend: التحقق والحفظ والصلاحيات.

كل تغيير يسجل الملفات المتأثرة وسبب تعديلها.

### 9. التكامل

يتحقق Integration Engineer من المسار:

```text
React Page
→ tRPC Query
→ Server State
→ Phaser Payload
→ Player Interaction
→ Event Bus
→ React Selection
→ tRPC Mutation
→ Refetched Map State
```

يختبر أيضاً الخروج من الصفحة والعودة إليها لمنع تكرار listeners أو تسرب Phaser instance.

### 10. الاختبارات

يعمل Test Automation Engineer على المسارات التي تحمل خطراً حقيقياً. يستخدم selectors دلالية، ولا يستخدم `waitForTimeout`. كل اختبار يملك بياناته.

الحد الأدنى لكل ميزة:

- Unit أو component tests للقواعد.
- API tests لمسارات التقدم.
- E2E لمسار اللاعب الأساسي.
- اختبار locked/unlocked.
- اختبار loading/error.
- اختبار العودة إلى الصفحة.
- اختبار RTL على الهاتف.

### 11. مراجعات متخصصة

ترتيب المراجعة:

```text
Accessibility
→ i18n/RTL
→ Performance
→ Security
→ Code Review
→ UI Finish Gate
```

كل نتيجة يجب أن تحتوي على:

- الملاحظة.
- شدتها.
- الملف أو الشاشة المتأثرة.
- طريقة الإصلاح.
- طريقة التحقق.

### 12. بوابة الواقع

يعمل Reality Checker في النهاية ولا يعتمد على كلام الوكلاء السابقين. يحتاج إلى:

- `pnpm check` ناجح.
- `pnpm build` ناجح.
- `pnpm test` ناجح.
- أدلة بصرية للحالات الأساسية.
- مسار لاعب كامل يعمل.
- فحص Desktop وMobile.
- تطابق بين Feature Brief والتنفيذ.

الحالات النهائية:

```text
PASS
HOLD
NEEDS WORK
```

الحالة الافتراضية قبل الدليل هي `NEEDS WORK`.

### 13. التوثيق

بعد الموافقة فقط تضاف:

- قرارات التصميم.
- عقد API.
- خريطة الأصول.
- حالات الاختبار.
- لقطات أو نتائج القياس.
- ملاحظات التغيير.

## فرق جاهزة حسب نوع الميزة

### World Map Node

```text
Scope Guardian
→ UX Architect
→ Game Designer
→ Level Designer
→ Asset Librarian
→ UI Designer
→ Phaser Engineer
→ Backend Engineer
→ Test Automation Engineer
→ Performance Benchmarker
→ Code Reviewer
→ Reality Checker
```

### Awakening Trial

```text
Scope Guardian
→ Game Designer
→ Academic Psychologist
→ UX Architect
→ Narrative Designer
→ UI Designer
→ React Engineer
→ i18n Engineer
→ Accessibility Auditor
→ QA
→ Reality Checker
```

### عالم جديد

```text
Scope Guardian
→ Game Designer
→ Narrative Designer
→ Level Designer
→ Visual Storyteller
→ Brand Guardian
→ Asset Librarian
→ React/Phaser Engineer
→ Performance Benchmarker
→ QA
→ Code Reviewer
→ Reality Checker
```

### تحديث Hub أو الهوية

```text
Brand Guardian
→ UX Architect
→ UI Designer
→ UI Finish-Gate Reviewer
→ i18n Engineer
→ Accessibility Auditor
→ Responsive Reviewer
→ Performance Benchmarker
→ Reality Checker
```

### نظام Wallet أو IU أو Treasury

```text
Scope Guardian
→ Game Designer
→ Economy Designer
→ Data Architect
→ Backend Architect
→ Security Engineer
→ API Tester
→ React Engineer
→ QA
→ Code Reviewer
→ Reality Checker
```

هذا الفريق لا يغير منطق القصة أو الاستكشاف تلقائياً.

## حزم الأصول المسجلة

### `IKSIM_Asset_Pack.zip`

- `bg/cosmic-map-bg-desktop.webp` — 1920×1080.
- `bg/cosmic-map-bg-mobile.webp` — 1080×1920.
- `worlds/*.webp` — ثمانية أصور مقصوصة، تقريباً 512×512.
- `gates/core-portal.webp` — بوابة مرجعية.
- `identity/id-card-frame.webp` — إطار IKSIM ID.
- `icons/force-*.svg` — ثمانية شعارات للقوى.
- `icons/lock-glow.svg` — حالة القفل.

### `IKSIM_Brand_UI_Assets.zip`

- `brand/iksim-logo-wordmark.svg` — الشعار القابل للتحرير.
- `brand/iksim-app-icon.png` — أيقونة التطبيق، 512×512.
- `ui/hub-ambient-bg-desktop.webp` — خلفية Hub Desktop.
- `ui/hub-ambient-bg-mobile.webp` — خلفية Hub Mobile.
- `ui/modal-frame-border.svg` — إطار Modal.
- `ui/bottom-nav-glow.svg` — تأثير التنقل السفلي.

### `IKSIM_WorldMap_Assets.zip`

- `game/cosmic-map-bg-desktop.webp` — 1920×1080.
- `game/cosmic-map-bg-mobile.webp` — 1080×1920.
- `game/core-portal-ring.webp` — 640×640.
- `game/gate-open-aura.svg` — تأثير بوابة مفتوحة.
- `game/gate-locked-seal.svg` — ختم بوابة مقفلة.
- `game/quest-marker-pulse.svg` — مؤشر مهمة أو اكتشاف.

## الخطوة العملية التالية

الميزة الأولى التي تطبق هذه الدورة هي `World Map Node Detail` لأنها تختبر كل الطبقات دون فتح نطاق كبير:

1. تعريف حالة العالم والعقدة.
2. عرض صورة العالم وحالتها.
3. فتح Modal متجاوب RTL.
4. ربط `world.getMapState` و`world.completeNode`.
5. اختبار القفل والفتح والإكمال.
6. فحص Phaser Event Bus.
7. تشغيل بوابة UI Finish Gate.
8. تشغيل `pnpm check` و`pnpm build` و`pnpm test`.

لا يبدأ استيراد الأصول إلى `iksim-app` إلا بعد تثبيت عقدة الاستخدام واختيار النسخة النهائية من الأصول المتكررة.
