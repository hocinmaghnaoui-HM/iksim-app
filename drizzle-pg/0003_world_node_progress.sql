CREATE TABLE IF NOT EXISTS "iksim_world_node_progress" (
  "id" serial PRIMARY KEY NOT NULL,
  "userId" integer NOT NULL REFERENCES "iksim_users"("id") ON DELETE cascade,
  "nodeId" varchar(64) NOT NULL,
  "status" varchar(24) DEFAULT 'completed' NOT NULL,
  "completedAt" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "iksim_user_world_node_uq" ON "iksim_world_node_progress" USING btree ("userId", "nodeId");
CREATE INDEX IF NOT EXISTS "iksim_user_world_node_idx" ON "iksim_world_node_progress" USING btree ("userId", "completedAt");
