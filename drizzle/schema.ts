import { bigint, boolean, int, mysqlEnum, mysqlTable, text, timestamp, varchar, index, uniqueIndex } from "drizzle-orm/mysql-core";

/** Legacy starter table retained unchanged to avoid a destructive migration. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  teamRole: varchar("teamRole", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const iksimUsers = mysqlTable("iksim_users", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull(),
  username: varchar("username", { length: 20 }).notNull(),
  iksimId: varchar("iksimId", { length: 24 }).notNull(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn"),
}, table => ({
  emailUnique: uniqueIndex("iksim_users_email_uq").on(table.email),
  usernameUnique: uniqueIndex("iksim_users_username_uq").on(table.username),
  iksimIdUnique: uniqueIndex("iksim_users_id_uq").on(table.iksimId),
}));
export type IksimUser = typeof iksimUsers.$inferSelect;

export const iksimUserProfiles = mysqlTable("iksim_user_profiles", {
  userId: int("userId").primaryKey().references(() => iksimUsers.id, { onDelete: "cascade" }),
  displayName: varchar("displayName", { length: 80 }).notNull(),
  bio: text("bio"),
  tier: varchar("tier", { length: 32 }).notNull().default("wanderer"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const iksimAuthSessions = mysqlTable("iksim_auth_sessions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => iksimUsers.id, { onDelete: "cascade" }),
  tokenHash: varchar("tokenHash", { length: 64 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  revokedAt: timestamp("revokedAt"),
}, table => ({
  tokenUnique: uniqueIndex("iksim_session_token_uq").on(table.tokenHash),
  userIdx: index("iksim_session_user_idx").on(table.userId),
}));

export const iksimWallets = mysqlTable("iksim_wallets", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => iksimUsers.id, { onDelete: "cascade" }),
  currency: varchar("currency", { length: 8 }).notNull().default("IU"),
  balance: bigint("balance", { mode: "number" }).notNull().default(0),
  totalEarned: bigint("totalEarned", { mode: "number" }).notNull().default(0),
  totalSpent: bigint("totalSpent", { mode: "number" }).notNull().default(0),
  pendingRewards: bigint("pendingRewards", { mode: "number" }).notNull().default(0),
  isFrozen: boolean("isFrozen").notNull().default(false),
  frozenAt: timestamp("frozenAt"),
  frozenBy: int("frozenBy").references(() => iksimUsers.id, { onDelete: "set null" }),
  freezeReason: varchar("freezeReason", { length: 240 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  userUnique: uniqueIndex("iksim_wallet_user_uq").on(table.userId),
}));

export const iksimTransactions = mysqlTable("iksim_transactions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => iksimUsers.id, { onDelete: "cascade" }),
  walletId: int("walletId").notNull().references(() => iksimWallets.id, { onDelete: "cascade" }),
  kind: mysqlEnum("kind", ["activation_reward", "credit", "debit", "adjustment"]).notNull(),
  direction: mysqlEnum("direction", ["credit", "debit"]).notNull(),
  amount: bigint("amount", { mode: "number" }).notNull(),
  currency: varchar("currency", { length: 8 }).notNull().default("IU"),
  idempotencyKey: varchar("idempotencyKey", { length: 96 }).notNull(),
  description: varchar("description", { length: 160 }).notNull(),
  reference: varchar("reference", { length: 96 }),
  metadata: text("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({
  idempotencyUnique: uniqueIndex("iksim_transaction_idempotency_uq").on(table.idempotencyKey),
  userCreatedIdx: index("iksim_transaction_user_created_idx").on(table.userId, table.createdAt),
}));

export const iksimRewardRules = mysqlTable("iksim_reward_rules", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 64 }).notNull(),
  source: varchar("source", { length: 120 }).notNull(),
  amount: bigint("amount", { mode: "number" }).notNull(),
  enabled: boolean("enabled").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  codeUnique: uniqueIndex("iksim_reward_rule_code_uq").on(table.code),
}));

export const iksimAuditLogs = mysqlTable("iksim_audit_logs", {
  id: int("id").autoincrement().primaryKey(),
  actorUserId: int("actorUserId").references(() => iksimUsers.id, { onDelete: "set null" }),
  subjectUserId: int("subjectUserId").references(() => iksimUsers.id, { onDelete: "set null" }),
  action: varchar("action", { length: 80 }).notNull(),
  outcome: mysqlEnum("outcome", ["success", "failure"]).notNull(),
  metadata: text("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({
  subjectCreatedIdx: index("iksim_audit_subject_created_idx").on(table.subjectUserId, table.createdAt),
  actionCreatedIdx: index("iksim_audit_action_created_idx").on(table.action, table.createdAt),
}));
