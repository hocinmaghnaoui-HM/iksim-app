CREATE TABLE IF NOT EXISTS "iksim_awakening_progress" (
  "id" serial PRIMARY KEY NOT NULL,
  "userId" integer NOT NULL REFERENCES "iksim_users"("id") ON DELETE cascade,
  "status" varchar(24) DEFAULT 'not_started' NOT NULL,
  "promptIndex" integer DEFAULT 0 NOT NULL,
  "responses" text DEFAULT '[]' NOT NULL,
  "primaryPath" varchar(32),
  "secondaryPath" varchar(32),
  "weights" text,
  "completedAt" timestamp,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "iksim_awakening_user_uq" ON "iksim_awakening_progress" USING btree ("userId");
CREATE INDEX IF NOT EXISTS "iksim_awakening_user_status_idx" ON "iksim_awakening_progress" USING btree ("userId", "status");
