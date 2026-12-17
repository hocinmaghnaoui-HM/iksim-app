# IKSIM — NARRATIVE SCREEN FLOW

## 1. الهدف

يوضح هذا الملف ترتيب الشاشات والانتقالات في تجربة اللاعب الأولى. هو مخطط تصميمي فقط، ولا يضيف Routes أو State إلى التطبيق الحالي.

## 2. المخطط الرئيسي

```mermaid
flowchart TD
    A[Register / Login] --> B{هل اكتملت تجربة الدخول؟}
    B -- لا --> C[Intro Cinematic]
    C --> D[The Gateway]
    D --> E[Awakening Test]
    E --> F[Identity Revelation]
    F --> G[First Encounter]
    G --> H[World Discovery]
    H --> I[First Mission]
    I --> J[Main World Hub]
    B -- نعم --> J
    C -. تخطي بعد المشاهدة .-> D
    J --> K[Profile / Identity]
    J --> L[Wallet]
    J --> M[World Map]
```

إذا لم يدعم محرر العرض Mermaid، فهذا المخطط النصي هو المرجع الوظيفي نفسه.

## 3. حالات الانتقال

| الحالة | الشاشة | سبب الدخول | شرط الانتقال | حالة النظام الحالية |
|---|---|---|---|---|
| `auth` | Register/Login | حساب جديد أو جلسة منتهية | نجاح Auth | منفذ |
| `intro` | Intro Cinematic | حساب لم يشاهد المقدمة | مشاهدة أو تخطي | مقترح |
| `gateway` | The Gateway | نهاية المقدمة | تفاعل مع البوابة | مقترح |
| `awakening` | Awakening Test | لاعب جديد | إكمال المواقف | مقترح |
| `revelation` | Identity Revelation | اكتمال الاختبار | حفظ القراءة | مقترح |
| `encounter` | First Encounter | حفظ المسار | اختيار رد أو متابعة | مقترح |
| `discovery` | World Discovery | نهاية اللقاء | اختيار عالم أو متابعة المهمة | مقترح |
| `mission` | First Mission | اختيار بداية الرحلة | إكمال المهمة | مقترح |
| `hub` | Main World Hub | نهاية التأسيس أو عودة لاعب | لا يحتاج شرطًا جديدًا | Home موجودة بصيغة مختلفة |

## 4. مسار اللاعب الجديد

```text
/register
  ↓ نجاح إنشاء الحساب
Intro Cinematic
  ↓ مشاهدة أو تخطي
The Gateway
  ↓ ضغط / لمس البوابة
Awakening Test
  ↓ إكمال الاختبار
Identity Revelation
  ↓ حفظ الهوية
First Encounter
  ↓ متابعة الحوار
World Discovery
  ↓ اختيار العالم الأول
First Mission
  ↓ الإنجاز
Main World Hub
```

## 5. مسار تسجيل الدخول بعد الإكمال

```text
/login
  ↓ جلسة صالحة
Main World Hub
  ├── المهمة الحالية
  ├── آخر اكتشاف
  ├── الهوية والمسار
  ├── World Discovery
  ├── Profile
  └── Wallet
```

لا يعاد عرض المقدمة ولا الاختبار إلا عبر إجراء اختياري واضح، ولا يؤدي الإجراء إلى محو النتيجة الأصلية.

## 6. المسارات البديلة

### تخطي المقدمة

```text
Intro Cinematic
  └── Skip
       ↓
The Gateway
```

التخطي لا يتخطى The Gateway أو Awakening Test في المرة الأولى. بعد إكمال التجربة مرة، يمكن تجاوز المقدمة والبوابة والانتقال إلى Hub.

### انقطاع الاتصال

```text
أي شاشة
  ↓ انقطاع
Connection Notice
  ├── Retry
  └── Return to safe state
```

لا يحفظ العميل نتيجة أو إنجازًا دائمًا إذا لم يؤكده الخادم.

### فشل تحميل القصة

```text
Story State unavailable
  ↓
صفحة آمنة تعرض Auth/Profile الأساسية
  └── Retry
```

لا يجب أن يؤدي فشل قصة مستقبلية إلى فقدان الوصول إلى Wallet أو Profile أو تسجيل الخروج.

## 7. انتقالات الحركة

### Intro → Gateway

- تلاشي الصوت تدريجيًا.
- اقتراب الكاميرا من المدينة.
- ظهور البوابة من الضوء.
- اهتزاز خفيف عند جاهزية التفاعل.

### Gateway → Awakening

- ضغط اللاعب أو إيماءته يفعّل البوابة.
- تتجمع خطوط الضوء في نقطة واحدة.
- انتقال قصير لا يتجاوز ثانيتين على الهاتف.

### Awakening → Revelation

- توقف الحركة لحظة.
- ظهور رمز المسار تدريجيًا.
- عدم استخدام وميض قوي أو نص طويل.

### Revelation → Encounter

- تتحول علامة المسار إلى أثر يقود إلى الشخصية.
- يظهر الحوار على دفعات قصيرة.

### Discovery → Mission

- تتوسع الخريطة من عالم إلى بوابة محددة.
- يظل العالم الآخر مغلقًا بصريًا دون جعله يبدو مفقودًا.

### Mission → Hub

- تحفظ نتيجة المهمة.
- يفتح Main World Hub مع إبراز المهمة التالية.

## 8. العلاقة مع Routes الحالية

### Routes منفذة

- `/`
- `/login`
- `/register`
- `/profile`
- `/wallet`
- `/treasury`
- `/404`

### Routes المقترحة

لا تتم إضافتها الآن. عند التنفيذ يمكن استخدام Route داخل `/` أو مسارات منفصلة مثل:

- `/intro`
- `/awakening`
- `/identity`
- `/worlds`
- `/missions`

القرار النهائي يعتمد على حفظ الحالة وسهولة الرجوع. لا ينبغي إضافة Routes قبل إنشاء حالة خادمية واضحة.

## 9. حالات الحفظ المطلوبة مستقبلًا

```ts
type FirstExperienceState = {
  status: "not_started" | "intro_seen" | "awakening_complete" | "hub_unlocked";
  introSeenAt: string | null;
  awakeningCompletedAt: string | null;
  activeEncounter: string | null;
  firstMissionId: string | null;
  completedAt: string | null;
};
```

هذا نموذج مقترح فقط. لا توجد هذه الحقول في قاعدة البيانات الحالية.

## 10. قواعد UX

- كل شاشة لها إجراء أساسي واحد.
- لا تظهر أكثر من رسالة قصصية طويلة في وقت واحد.
- يمكن العودة إلى المعلومات السابقة عبر Archive.
- لا يختفي زر التخطي خلف نص صغير.
- لا تعتمد القصة على الصوت وحده.
- لا يستخدم الإكمال التلقائي لخلق إنجازات غير مؤكدة.
