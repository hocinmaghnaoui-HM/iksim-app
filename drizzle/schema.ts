import { bigint, boolean, integer, pgEnum, pgTable, serial, text, timestamp, varchar, index, uniqueIndex } from "drizzle-orm/pg-core";

const userRole = pgEnum("user_role", ["user", "admin"]);
const transactionKind = pgEnum("transaction_kind", ["activation_reward", "credit", "debit", "adjustment"]);
const transactionDirection = pgEnum("transaction_direction", ["credit", "debit"]);
const auditOutcome = pgEnum("audit_outcome", ["success", "failure"]);

/** Legacy starter table retained to preserve the existing application contract. */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  teamRole: varchar("teamRole", { length: 64 }),
  role: userRole("role").default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const iksimUsers = pgTable("iksim_users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 320 }).notNull(),
  username: varchar("username", { length: 20 }).notNull(),
  iksimId: varchar("iksimId", { length: 24 }).notNull(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  role: userRole("role").default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn"),
}, table => ({
  emailUnique: uniqueIndex("iksim_users_email_uq").on(table.email),
  usernameUnique: uniqueIndex("iksim_users_username_uq").on(table.username),
  iksimIdUnique: uniqueIndex("iksim_users_id_uq").on(table.iksimId),
}));
export type IksimUser = typeof iksimUsers.$inferSelect;

export const iksimUserProfiles = pgTable("iksim_user_profiles", {
  userId: integer("userId").primaryKey().references(() => iksimUsers.id, { onDelete: "cascade" }),
  displayName: varchar("displayName", { length: 80 }).notNull(),
  bio: text("bio"),
  tier: varchar("tier", { length: 32 }).notNull().default("wanderer"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const iksimAuthSessions = pgTable("iksim_auth_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => iksimUsers.id, { onDelete: "cascade" }),
  tokenHash: varchar("tokenHash", { length: 64 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  revokedAt: timestamp("revokedAt"),
}, table => ({
  tokenUnique: uniqueIndex("iksim_session_token_uq").on(table.tokenHash),
  userIdx: index("iksim_session_user_idx").on(table.userId),
}));

export const iksimWallets = pgTable("iksim_wallets", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => iksimUsers.id, { onDelete: "cascade" }),
  currency: varchar("currency", { length: 8 }).notNull().default("IU"),
  balance: bigint("balance", { mode: "number" }).notNull().default(0),
  totalEarned: bigint("totalEarned", { mode: "number" }).notNull().default(0),
  totalSpent: bigint("totalSpent", { mode: "number" }).notNull().default(0),
  pendingRewards: bigint("pendingRewards", { mode: "number" }).notNull().default(0),
  isFrozen: boolean("isFrozen").notNull().default(false),
  frozenAt: timestamp("frozenAt"),
  frozenBy: integer("frozenBy").references(() => iksimUsers.id, { onDelete: "set null" }),
  freezeReason: varchar("freezeReason", { length: 240 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, table => ({
  userUnique: uniqueIndex("iksim_wallet_user_uq").on(table.userId),
}));

export const iksimTransactions = pgTable("iksim_transactions", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => iksimUsers.id, { onDelete: "cascade" }),
  walletId: integer("walletId").notNull().references(() => iksimWallets.id, { onDelete: "cascade" }),
  kind: transactionKind("kind").notNull(),
  direction: transactionDirection("direction").notNull(),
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

export const iksimRewardRules = pgTable("iksim_reward_rules", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 64 }).notNull(),
  source: varchar("source", { length: 120 }).notNull(),
  amount: bigint("amount", { mode: "number" }).notNull(),
  enabled: boolean("enabled").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, table => ({
  codeUnique: uniqueIndex("iksim_reward_rule_code_uq").on(table.code),
}));

export const iksimAuditLogs = pgTable("iksim_audit_logs", {
  id: serial("id").primaryKey(),
  actorUserId: integer("actorUserId").references(() => iksimUsers.id, { onDelete: "set null" }),
  subjectUserId: integer("subjectUserId").references(() => iksimUsers.id, { onDelete: "set null" }),
  action: varchar("action", { length: 80 }).notNull(),
  outcome: auditOutcome("outcome").notNull(),
  metadata: text("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({
  subjectCreatedIdx: index("iksim_audit_subject_created_idx").on(table.subjectUserId, table.createdAt),
  actionCreatedIdx: index("iksim_audit_action_created_idx").on(table.action, table.createdAt),
}));

export const iksimAwakeningProgress = pgTable("iksim_awakening_progress", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => iksimUsers.id, { onDelete: "cascade" }),
  status: varchar("status", { length: 24 }).notNull().default("not_started"),
  promptIndex: integer("promptIndex").notNull().default(0),
  responses: text("responses").notNull().default("[]"),
  primaryPath: varchar("primaryPath", { length: 32 }),
  secondaryPath: varchar("secondaryPath", { length: 32 }),
  weights: text("weights"),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, table => ({
  userUnique: uniqueIndex("iksim_awakening_user_uq").on(table.userId),
  userStatusIdx: index("iksim_awakening_user_status_idx").on(table.userId, table.status),
}));

export const iksimWorlds = pgTable("iksim_worlds", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 64 }).notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description").notNull(),
  status: varchar("status", { length: 24 }).notNull().default("open"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ keyUnique: uniqueIndex("iksim_world_key_uq").on(table.key) }));

export const iksimMissions = pgTable("iksim_missions", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 64 }).notNull(),
  worldKey: varchar("worldKey", { length: 64 }).notNull(),
  title: varchar("title", { length: 140 }).notNull(),
  description: text("description").notNull(),
  objective: text("objective").notNull(),
  requiredPath: varchar("requiredPath", { length: 32 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ keyUnique: uniqueIndex("iksim_mission_key_uq").on(table.key) }));

export const iksimMissionProgress = pgTable("iksim_mission_progress", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => iksimUsers.id, { onDelete: "cascade" }),
  missionKey: varchar("missionKey", { length: 64 }).notNull(),
  status: varchar("status", { length: 24 }).notNull().default("available"),
  evidence: text("evidence").notNull().default("[]"),
  startedAt: timestamp("startedAt"),
  completedAt: timestamp("completedAt"),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, table => ({
  userMissionUnique: uniqueIndex("iksim_user_mission_uq").on(table.userId, table.missionKey),
  userStatusIdx: index("iksim_user_mission_status_idx").on(table.userId, table.status),
}));

export const iksimDiscoveries = pgTable("iksim_discoveries", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 64 }).notNull(),
  worldKey: varchar("worldKey", { length: 64 }).notNull(),
  title: varchar("title", { length: 140 }).notNull(),
  description: text("description").notNull(),
  requiredPath: varchar("requiredPath", { length: 32 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ keyUnique: uniqueIndex("iksim_discovery_key_uq").on(table.key) }));

export const iksimUserDiscoveries = pgTable("iksim_user_discoveries", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => iksimUsers.id, { onDelete: "cascade" }),
  discoveryKey: varchar("discoveryKey", { length: 64 }).notNull(),
  interpretation: text("interpretation"),
  discoveredAt: timestamp("discoveredAt").defaultNow().notNull(),
}, table => ({
  userDiscoveryUnique: uniqueIndex("iksim_user_discovery_uq").on(table.userId, table.discoveryKey),
  userDiscoveryIdx: index("iksim_user_discovery_idx").on(table.userId, table.discoveredAt),
}));

export const iksimWorldNodeProgress = pgTable("iksim_world_node_progress", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => iksimUsers.id, { onDelete: "cascade" }),
  nodeId: varchar("nodeId", { length: 64 }).notNull(),
  status: varchar("status", { length: 24 }).notNull().default("completed"),
  completedAt: timestamp("completedAt").defaultNow().notNull(),
}, table => ({
  userNodeUnique: uniqueIndex("iksim_user_world_node_uq").on(table.userId, table.nodeId),
  userNodeIdx: index("iksim_user_world_node_idx").on(table.userId, table.completedAt),
}));
