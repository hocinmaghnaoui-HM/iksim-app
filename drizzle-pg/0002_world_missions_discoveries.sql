CREATE TABLE IF NOT EXISTS "iksim_worlds" (
  "id" serial PRIMARY KEY NOT NULL,
  "key" varchar(64) NOT NULL,
  "name" varchar(100) NOT NULL,
  "description" text NOT NULL,
  "status" varchar(24) DEFAULT 'open' NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "iksim_world_key_uq" ON "iksim_worlds" USING btree ("key");
CREATE TABLE IF NOT EXISTS "iksim_missions" (
  "id" serial PRIMARY KEY NOT NULL,
  "key" varchar(64) NOT NULL,
  "worldKey" varchar(64) NOT NULL,
  "title" varchar(140) NOT NULL,
  "description" text NOT NULL,
  "objective" text NOT NULL,
  "requiredPath" varchar(32),
  "createdAt" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "iksim_mission_key_uq" ON "iksim_missions" USING btree ("key");
CREATE TABLE IF NOT EXISTS "iksim_mission_progress" (
  "id" serial PRIMARY KEY NOT NULL,
  "userId" integer NOT NULL REFERENCES "iksim_users"("id") ON DELETE cascade,
  "missionKey" varchar(64) NOT NULL,
  "status" varchar(24) DEFAULT 'available' NOT NULL,
  "evidence" text DEFAULT '[]' NOT NULL,
  "startedAt" timestamp,
  "completedAt" timestamp,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "iksim_user_mission_uq" ON "iksim_mission_progress" USING btree ("userId", "missionKey");
CREATE INDEX IF NOT EXISTS "iksim_user_mission_status_idx" ON "iksim_mission_progress" USING btree ("userId", "status");
CREATE TABLE IF NOT EXISTS "iksim_discoveries" (
  "id" serial PRIMARY KEY NOT NULL,
  "key" varchar(64) NOT NULL,
  "worldKey" varchar(64) NOT NULL,
  "title" varchar(140) NOT NULL,
  "description" text NOT NULL,
  "requiredPath" varchar(32),
  "createdAt" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "iksim_discovery_key_uq" ON "iksim_discoveries" USING btree ("key");
CREATE TABLE IF NOT EXISTS "iksim_user_discoveries" (
  "id" serial PRIMARY KEY NOT NULL,
  "userId" integer NOT NULL REFERENCES "iksim_users"("id") ON DELETE cascade,
  "discoveryKey" varchar(64) NOT NULL,
  "interpretation" text,
  "discoveredAt" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "iksim_user_discovery_uq" ON "iksim_user_discoveries" USING btree ("userId", "discoveryKey");
CREATE INDEX IF NOT EXISTS "iksim_user_discovery_idx" ON "iksim_user_discoveries" USING btree ("userId", "discoveredAt");
INSERT INTO "iksim_worlds" ("key", "name", "description", "status") VALUES
  ('logic-mathematics', 'منطق & رياضيات', 'عالم تتخذ فيه الأنماط شكل جسور وقواعد قابلة للاختبار.', 'open'),
  ('culture-history', 'ثقافة & تاريخ', 'أرشيف حيّ تتجاور فيه السجلات الناقصة مع الذاكرة.', 'open')
ON CONFLICT ("key") DO NOTHING;
INSERT INTO "iksim_missions" ("key", "worldKey", "title", "description", "objective", "requiredPath") VALUES
  ('recover-first-record', 'culture-history', 'استعادة السجل الأول', 'ترك التصدع صفحة ناقصة في أرشيف المدينة.', 'افحص ثلاث علامات في السجل وحدد موضع الصفحة المفقودة.', 'الإدراك'),
  ('measure-the-bridge', 'logic-mathematics', 'قياس الجسر الصامت', 'جسر قديم يستجيب لطريقة السؤال لا لقوة العبور.', 'قارن نمطين من الإشارات واختر الفرضية التي يمكن اختبارها.', 'الحكمة'),
  ('open-a-new-route', 'logic-mathematics', 'فتح مسار جديد', 'تتكرر الإشارة خارج الخرائط المعروفة.', 'اتبع الإشارة حتى نقطة التحول وسجل ما يتغير.', 'الاستكشاف'),
  ('rebuild-the-tool', 'logic-mathematics', 'إعادة تركيب الأداة', 'بقايا من حضارة الصنعة تنتظر فكرة مختلفة.', 'أعد تركيب الأجزاء دون استخدام المخطط القديم.', 'الابتكار')
ON CONFLICT ("key") DO NOTHING;
INSERT INTO "iksim_discoveries" ("key", "worldKey", "title", "description", "requiredPath") VALUES
  ('fragmented-seal', 'culture-history', 'ختم مجزأ', 'يتطابق نصف الختم مع أثر لم يُسجل في أرشيف المدينة.', 'الإدراك'),
  ('bridge-echo', 'logic-mathematics', 'صدى الجسر', 'تجيب البنية عن السؤال نفسه بطريقتين لا بطريقة واحدة.', 'الحكمة'),
  ('unmapped-light', 'logic-mathematics', 'ضوء خارج الخريطة', 'ظهر خط ضوء لا يصل إلى بوابة معروفة بعد.', 'الاستكشاف'),
  ('impossible-tool', 'logic-mathematics', 'أداة مستحيلة', 'تعمل الأداة حين تُستخدم لغرض لم يصنعه أصحابها.', 'الابتكار')
ON CONFLICT ("key") DO NOTHING;
