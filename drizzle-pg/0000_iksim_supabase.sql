CREATE TYPE "user_role" AS ENUM ('user', 'admin');
CREATE TYPE "transaction_kind" AS ENUM ('activation_reward', 'credit', 'debit', 'adjustment');
CREATE TYPE "transaction_direction" AS ENUM ('credit', 'debit');
CREATE TYPE "audit_outcome" AS ENUM ('success', 'failure');
--> statement-breakpoint
CREATE TABLE "iksim_audit_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"actorUserId" integer,
	"subjectUserId" integer,
	"action" varchar(80) NOT NULL,
	"outcome" "audit_outcome" NOT NULL,
	"metadata" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "iksim_auth_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"tokenHash" varchar(64) NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"expiresAt" timestamp NOT NULL,
	"revokedAt" timestamp
);
--> statement-breakpoint
CREATE TABLE "iksim_reward_rules" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" varchar(64) NOT NULL,
	"source" varchar(120) NOT NULL,
	"amount" bigint NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "iksim_transactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"walletId" integer NOT NULL,
	"kind" "transaction_kind" NOT NULL,
	"direction" "transaction_direction" NOT NULL,
	"amount" bigint NOT NULL,
	"currency" varchar(8) DEFAULT 'IU' NOT NULL,
	"idempotencyKey" varchar(96) NOT NULL,
	"description" varchar(160) NOT NULL,
	"reference" varchar(96),
	"metadata" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "iksim_user_profiles" (
	"userId" integer PRIMARY KEY NOT NULL,
	"displayName" varchar(80) NOT NULL,
	"bio" text,
	"tier" varchar(32) DEFAULT 'wanderer' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "iksim_users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" varchar(320) NOT NULL,
	"username" varchar(20) NOT NULL,
	"iksimId" varchar(24) NOT NULL,
	"passwordHash" varchar(255) NOT NULL,
	"role" "user_role" DEFAULT 'user' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"lastSignedIn" timestamp
);
--> statement-breakpoint
CREATE TABLE "iksim_wallets" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"currency" varchar(8) DEFAULT 'IU' NOT NULL,
	"balance" bigint DEFAULT 0 NOT NULL,
	"totalEarned" bigint DEFAULT 0 NOT NULL,
	"totalSpent" bigint DEFAULT 0 NOT NULL,
	"pendingRewards" bigint DEFAULT 0 NOT NULL,
	"isFrozen" boolean DEFAULT false NOT NULL,
	"frozenAt" timestamp,
	"frozenBy" integer,
	"freezeReason" varchar(240),
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"openId" varchar(64) NOT NULL,
	"name" text,
	"email" varchar(320),
	"loginMethod" varchar(64),
	"teamRole" varchar(64),
	"role" "user_role" DEFAULT 'user' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"lastSignedIn" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_openId_unique" UNIQUE("openId")
);
--> statement-breakpoint
ALTER TABLE "iksim_audit_logs" ADD CONSTRAINT "iksim_audit_logs_actorUserId_iksim_users_id_fk" FOREIGN KEY ("actorUserId") REFERENCES "public"."iksim_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "iksim_audit_logs" ADD CONSTRAINT "iksim_audit_logs_subjectUserId_iksim_users_id_fk" FOREIGN KEY ("subjectUserId") REFERENCES "public"."iksim_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "iksim_auth_sessions" ADD CONSTRAINT "iksim_auth_sessions_userId_iksim_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."iksim_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "iksim_transactions" ADD CONSTRAINT "iksim_transactions_userId_iksim_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."iksim_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "iksim_transactions" ADD CONSTRAINT "iksim_transactions_walletId_iksim_wallets_id_fk" FOREIGN KEY ("walletId") REFERENCES "public"."iksim_wallets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "iksim_user_profiles" ADD CONSTRAINT "iksim_user_profiles_userId_iksim_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."iksim_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "iksim_wallets" ADD CONSTRAINT "iksim_wallets_userId_iksim_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."iksim_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "iksim_wallets" ADD CONSTRAINT "iksim_wallets_frozenBy_iksim_users_id_fk" FOREIGN KEY ("frozenBy") REFERENCES "public"."iksim_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "iksim_audit_subject_created_idx" ON "iksim_audit_logs" USING btree ("subjectUserId","createdAt");--> statement-breakpoint
CREATE INDEX "iksim_audit_action_created_idx" ON "iksim_audit_logs" USING btree ("action","createdAt");--> statement-breakpoint
CREATE UNIQUE INDEX "iksim_session_token_uq" ON "iksim_auth_sessions" USING btree ("tokenHash");--> statement-breakpoint
CREATE INDEX "iksim_session_user_idx" ON "iksim_auth_sessions" USING btree ("userId");--> statement-breakpoint
CREATE UNIQUE INDEX "iksim_reward_rule_code_uq" ON "iksim_reward_rules" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "iksim_transaction_idempotency_uq" ON "iksim_transactions" USING btree ("idempotencyKey");--> statement-breakpoint
CREATE INDEX "iksim_transaction_user_created_idx" ON "iksim_transactions" USING btree ("userId","createdAt");--> statement-breakpoint
CREATE UNIQUE INDEX "iksim_users_email_uq" ON "iksim_users" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "iksim_users_username_uq" ON "iksim_users" USING btree ("username");--> statement-breakpoint
CREATE UNIQUE INDEX "iksim_users_id_uq" ON "iksim_users" USING btree ("iksimId");--> statement-breakpoint
CREATE UNIQUE INDEX "iksim_wallet_user_uq" ON "iksim_wallets" USING btree ("userId");
--> statement-breakpoint
INSERT INTO "iksim_reward_rules" ("code", "source", "amount", "enabled") VALUES ('activation', 'مكافأة تفعيل الحساب', 100, true);
