# مستودعات وأدوات مفتوحة المصدر لـ IKSIM

هذا الدليل يحفظ المراجع الواردة في قائمة المشروع. الروابط مراجع للاستكشاف فقط؛ لم تُنسخ شيفرة أي مشروع خارجي إلى IKSIM. يعتمد IKSIM حاليًا على React وTypeScript وVite وPhaser، لذلك تُستخدم الأدوات المتوافقة كمراجع أو أدوات إنتاج، بينما تبقى المحركات الأخرى بدائل مستقلة.

قبل إعادة استخدام شيفرة أو أصول، راجع ترخيص المستودع وإصداره الحالي، وانسب العمل لمؤلفيه عند اشتراط ذلك. لا تُضف محركًا ثانيًا إلى التطبيق لمجرد وجوده في هذه القائمة.

## أولوية عالية لمشروع IKSIM الحالي

### خرائط ومراحل ثنائية الأبعاد

- [LDtk](https://github.com/deepnight/ldtk) — محرر مراحل وخرائط ثنائية الأبعاد. مرجع محتمل لبناء خرائط العالم والمناطق.
- [Tiled](https://github.com/mapeditor/tiled) — محرر خرائط Tilemap. يصلح لتجهيز خرائط المراحل عند اعتماد هذا الأسلوب.
- [Phaser](https://github.com/phaserjs/phaser) — المحرك المستخدم بالفعل في تجربة الخريطة الحالية؛ طوّر المشاهد القائمة قبل التفكير في إضافة محرك آخر.

### الحوارات والقصص التفاعلية

- [Yarn Spinner](https://github.com/YarnSpinnerTool/YarnSpinner) — صيغة وأدوات للحوار المتشعب. مرجع لتصميم تدفق الحوارات؛ يحتاج تقييم توافق مستقل قبل دمجه مع Phaser.
- [WebGAL](https://github.com/OpenWebGAL/WebGAL) — محرك روايات مرئية للويب. ادرسه كمرجع للسرد، لا كمحرك إضافي داخل IKSIM.
- [Monogatari](https://github.com/Monogatari/Monogatari) — إطار روايات مرئية على الويب. بديل مستقل وليس جزءًا من البنية الحالية.
- [tuesday-js](https://github.com/Kirilllive/tuesday-js) — محرر ومحرك قصص تفاعلية يعمل في المتصفح؛ مرجع لأدوات تأليف المحتوى.

### الرسوم والتحريك والأصول

- [Pixelorama](https://github.com/Orama-Interactive/Pixelorama) — أداة رسم وتحريك Pixel Art.
- [Blockbench](https://github.com/JannisX11/blockbench) — أداة لإنشاء نماذج Low-poly وتحريكها.

## مراجع إضافية حسب الحاجة

### محركات الروايات والألعاب النصية

هذه مشاريع مستقلة بلغة أو بنية مختلفة. تصلح للمقارنة أو كنقطة انطلاق لمشروع منفصل، ولا تُنسخ إلى مستودع IKSIM الحالي دون قرار معماري.

- [Ren’Py](https://github.com/renpy/renpy) — محرك الروايات المرئية بلغة Python.
- [Nova](https://github.com/Lunatic-Works/Nova) — إطار روايات مرئية لـ Unity وC#.
- [avg-core](https://github.com/avgjs/avg-core) — نواة لتجارب قصصية على الويب بـ TypeScript.
- [Kinexus](https://github.com/tin2tin/Kinexus) — أداة لتأليف تجارب قصصية وأفلام تفاعلية.
- [jumbogrove](https://github.com/irskep/jumbogrove) — محرك قصص تفاعلية للويب.
- [textadv](https://github.com/kmill/textadv) — إطار ألعاب مغامرات نصية بلغة Python.

### إضافات الحوار لمحركات أخرى

- [Dialogic](https://github.com/dialogic-godot/dialogic) — إضافة حوار وروايات مرئية لـ Godot.
- [Dialogue Manager](https://github.com/nathanhoad/godot_dialogue_manager) — نظام حوار لـ Godot.
- [Yarn Spinner](https://github.com/YarnSpinnerTool/YarnSpinner) — أدوات حوار متشعب؛ يُدرج هنا أيضًا لأنه يعمل عبر أكثر من سياق تطوير.

### قوالب ومحركات ألعاب مستقلة

- [GDevelop examples](https://github.com/GDevelopApp/GDevelop-examples) — أمثلة وقوالب لمشاريع GDevelop.
- [Dialogic visual novel template](https://github.com/dialogic-godot/visual-novel-template) — قالب رواية مرئية لـ Godot وDialogic؛ تحقّق من توفر المستودع قبل الاستخدام.
- [Ren’Py template](https://github.com/remarkablegames/renpy-template) — قالب مشروع Ren’Py.
- [GDevelop](https://github.com/4ian/GDevelop) — مصدر محرك GDevelop.
- [PixiJS](https://github.com/pixijs/pixijs) — مكتبة عرض ثنائية الأبعاد للويب؛ IKSIM يستخدم Phaser حاليًا، لذا لا حاجة إلى استبدال أو إضافة PixiJS دون متطلب محدد.

## صفحات اكتشاف عامة

- [GitHub: visual novel engine](https://github.com/topics/visual-novel-engine)
- [GitHub: interactive fiction engine](https://github.com/topics/interactive-fiction-engine)
- [GitHub: visual novel editor](https://github.com/topics/visual-novel-editor)
- [GitHub: dialogue systems](https://github.com/topics/dialogue)
- [GitHub: game projects](https://github.com/topics/game)
- [GitHub: Ren’Py projects](https://github.com/topics/renpy-engine)

## سياسة إدخال موارد خارجية إلى IKSIM

- ابدأ بالأدوات التي تخدم Phaser أو إنتاج الأصول، ولا تكرر وظيفة موجودة بالفعل.
- لا تدمج شيفرة محركات Ren’Py أو Godot أو Unity أو GDevelop في تطبيق React/Phaser.
- اختبر أي مكتبة في فرع مستقل، وراجع الصيانة والأمان والترخيص وحجم الحزمة قبل اعتمادها.
- احتفظ بمصدر كل أصل أو ملف مقتبس ورابطه وترخيصه ضمن توثيق الأصول.
