import { and, asc, desc, eq, gte, like, or, sql } from "drizzle-orm";
import { getDb } from "./db";
import {
  iksimAuditLogs,
  iksimRewardRules,
  iksimTransactions,
  iksimUserProfiles,
  iksimUsers,
  iksimWallets,
} from "../drizzle/schema";

const CURRENCY = "IU" as const;

type Db = NonNullable<Awaited<ReturnType<typeof getDb>>>;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

type Metadata = Record<string, string | number | boolean | null>;

function affectedRows(result: unknown): number {
  const value = (result as { rowCount?: unknown } | null)?.rowCount;
  return typeof value === "number" ? value : Number(value ?? 0);
}

function positiveAmount(amount: number): number {
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error("INVALID_IU_AMOUNT");
  return amount;
}

function safeMetadata(metadata: Metadata): string {
  return JSON.stringify(metadata);
}

export class TreasuryForbiddenError extends Error { constructor() { super("TREASURY_FORBIDDEN"); } }
export class WalletFrozenError extends Error { constructor() { super("WALLET_FROZEN"); } }
export class InsufficientBalanceError extends Error { constructor() { super("INSUFFICIENT_BALANCE"); } }
export class RewardNotEligibleError extends Error { constructor() { super("REWARD_NOT_ELIGIBLE"); } }

async function dbOrThrow(): Promise<Db> {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  return db;
}

async function insertAudit(tx: Tx, input: {
  actorUserId: number | null;
  subjectUserId: number | null;
  action: string;
  outcome: "success" | "failure";
  metadata?: Metadata;
}) {
  await tx.insert(iksimAuditLogs).values({
    actorUserId: input.actorUserId,
    subjectUserId: input.subjectUserId,
    action: input.action,
    outcome: input.outcome,
    metadata: input.metadata ? safeMetadata(input.metadata) : null,
  });
}

export async function getWalletOverview(userId: number) {
  const db = await dbOrThrow();
  const [[wallet], transactions] = await Promise.all([
    db.select().from(iksimWallets).where(eq(iksimWallets.userId, userId)).limit(1),
    db.select({ amount: iksimTransactions.amount, direction: iksimTransactions.direction })
      .from(iksimTransactions).where(eq(iksimTransactions.userId, userId)),
  ]);
  if (!wallet) throw new Error("WALLET_NOT_FOUND");
  const earned = transactions.filter(item => item.direction === "credit").reduce((sum, item) => sum + item.amount, 0);
  const spent = transactions.filter(item => item.direction === "debit").reduce((sum, item) => sum + item.amount, 0);
  return { ...wallet, totalEarned: wallet.totalEarned || earned, totalSpent: wallet.totalSpent || spent };
}

export async function listWalletTransactions(userId: number, limit = 100) {
  const db = await dbOrThrow();
  return db.select({
    id: iksimTransactions.id,
    kind: iksimTransactions.kind,
    direction: iksimTransactions.direction,
    amount: iksimTransactions.amount,
    currency: iksimTransactions.currency,
    description: iksimTransactions.description,
    reference: iksimTransactions.reference,
    metadata: iksimTransactions.metadata,
    createdAt: iksimTransactions.createdAt,
  }).from(iksimTransactions).where(eq(iksimTransactions.userId, userId))
    .orderBy(desc(iksimTransactions.createdAt), desc(iksimTransactions.id)).limit(limit);
}

export async function issueReward(input: {
  userId: number;
  ruleCode: string;
  idempotencyKey: string;
  actorUserId?: number | null;
  metadata?: Metadata;
}) {
  const db = await dbOrThrow();
  positiveAmount(input.idempotencyKey.length > 0 ? 1 : 0);
  const [rule] = await db.select().from(iksimRewardRules)
    .where(and(eq(iksimRewardRules.code, input.ruleCode), eq(iksimRewardRules.enabled, true))).limit(1);
  if (!rule || rule.amount <= 0) throw new RewardNotEligibleError();
  try {
    return await db.transaction(async tx => {
      const [wallet] = await tx.select().from(iksimWallets).where(eq(iksimWallets.userId, input.userId)).limit(1);
      if (!wallet) throw new Error("WALLET_NOT_FOUND");
      if (wallet.isFrozen) throw new WalletFrozenError();
      const updated = await tx.update(iksimWallets).set({
        balance: sql`${iksimWallets.balance} + ${rule.amount}`,
        totalEarned: sql`${iksimWallets.totalEarned} + ${rule.amount}`,
      }).where(and(eq(iksimWallets.id, wallet.id), eq(iksimWallets.isFrozen, false)));
      if (affectedRows(updated) !== 1) throw new WalletFrozenError();
      const [transaction] = await tx.insert(iksimTransactions).values({
        userId: input.userId,
        walletId: wallet.id,
        kind: "credit",
        direction: "credit",
        amount: rule.amount,
        currency: CURRENCY,
        idempotencyKey: input.idempotencyKey,
        description: rule.source,
        reference: input.ruleCode,
        metadata: input.metadata ? safeMetadata(input.metadata) : null,
      }).returning({ id: iksimTransactions.id });
      await insertAudit(tx, {
        actorUserId: input.actorUserId ?? null,
        subjectUserId: input.userId,
        action: "treasury.reward_issued",
        outcome: "success",
        metadata: { ruleCode: input.ruleCode, amount: rule.amount, idempotencyKey: input.idempotencyKey },
      });
      return { applied: true, transactionId: transaction?.id ?? null, amount: rule.amount };
    });
  } catch (error) {
    if ((error as { code?: string })?.code === "ER_DUP_ENTRY" || (error as { code?: string })?.code === "23505" || (error as { errno?: number })?.errno === 1062) {
      const [existing] = await db.select({ id: iksimTransactions.id, amount: iksimTransactions.amount })
        .from(iksimTransactions).where(eq(iksimTransactions.idempotencyKey, input.idempotencyKey)).limit(1);
      if (existing) return { applied: false, transactionId: existing.id, amount: existing.amount };
    }
    throw error;
  }
}

export async function spendIU(input: {
  userId: number;
  amount: number;
  idempotencyKey: string;
  description: string;
  reference?: string;
  metadata?: Metadata;
}) {
  const amount = positiveAmount(input.amount);
  const db = await dbOrThrow();
  try {
    return await db.transaction(async tx => {
      const [wallet] = await tx.select().from(iksimWallets).where(eq(iksimWallets.userId, input.userId)).limit(1);
      if (!wallet) throw new Error("WALLET_NOT_FOUND");
      if (wallet.isFrozen) throw new WalletFrozenError();
      const updated = await tx.update(iksimWallets).set({
        balance: sql`${iksimWallets.balance} - ${amount}`,
        totalSpent: sql`${iksimWallets.totalSpent} + ${amount}`,
      }).where(and(
        eq(iksimWallets.id, wallet.id),
        eq(iksimWallets.isFrozen, false),
        gte(iksimWallets.balance, amount),
      ));
      if (affectedRows(updated) !== 1) throw new InsufficientBalanceError();
      const [transaction] = await tx.insert(iksimTransactions).values({
        userId: input.userId,
        walletId: wallet.id,
        kind: "debit",
        direction: "debit",
        amount,
        currency: CURRENCY,
        idempotencyKey: input.idempotencyKey,
        description: input.description.slice(0, 160),
        reference: input.reference ?? null,
        metadata: input.metadata ? safeMetadata(input.metadata) : null,
      }).returning({ id: iksimTransactions.id });
      await insertAudit(tx, {
        actorUserId: input.userId,
        subjectUserId: input.userId,
        action: "treasury.spend",
        outcome: "success",
        metadata: { amount, idempotencyKey: input.idempotencyKey, reference: input.reference ?? null },
      });
      return { applied: true, transactionId: transaction?.id ?? null, amount, remainingBalance: wallet.balance - amount };
    });
  } catch (error) {
    if ((error as { code?: string })?.code === "ER_DUP_ENTRY" || (error as { code?: string })?.code === "23505" || (error as { errno?: number })?.errno === 1062) {
      const [existing] = await db.select({ id: iksimTransactions.id, amount: iksimTransactions.amount })
        .from(iksimTransactions).where(eq(iksimTransactions.idempotencyKey, input.idempotencyKey)).limit(1);
      if (existing) {
        const overview = await getWalletOverview(input.userId);
        return { applied: false, transactionId: existing.id, amount: existing.amount, remainingBalance: overview.balance };
      }
    }
    throw error;
  }
}

export async function searchTreasuryUsers(query: string) {
  const db = await dbOrThrow();
  const term = `%${query.trim().slice(0, 80)}%`;
  return db.select({
    id: iksimUsers.id,
    email: iksimUsers.email,
    username: iksimUsers.username,
    iksimId: iksimUsers.iksimId,
    role: iksimUsers.role,
    displayName: iksimUserProfiles.displayName,
    walletId: iksimWallets.id,
    balance: iksimWallets.balance,
    totalEarned: iksimWallets.totalEarned,
    totalSpent: iksimWallets.totalSpent,
    isFrozen: iksimWallets.isFrozen,
  }).from(iksimUsers)
    .leftJoin(iksimUserProfiles, eq(iksimUserProfiles.userId, iksimUsers.id))
    .leftJoin(iksimWallets, eq(iksimWallets.userId, iksimUsers.id))
    .where(or(like(iksimUsers.iksimId, term), like(iksimUsers.username, term), like(iksimUsers.email, term)))
    .orderBy(asc(iksimUsers.id)).limit(25);
}

export async function getTreasuryUser(userId: number) {
  const db = await dbOrThrow();
  const [user] = await db.select({
    id: iksimUsers.id, email: iksimUsers.email, username: iksimUsers.username,
    iksimId: iksimUsers.iksimId, role: iksimUsers.role,
    displayName: iksimUserProfiles.displayName,
    walletId: iksimWallets.id, balance: iksimWallets.balance,
    totalEarned: iksimWallets.totalEarned, totalSpent: iksimWallets.totalSpent,
    pendingRewards: iksimWallets.pendingRewards, isFrozen: iksimWallets.isFrozen,
    freezeReason: iksimWallets.freezeReason,
  }).from(iksimUsers).leftJoin(iksimUserProfiles, eq(iksimUserProfiles.userId, iksimUsers.id))
    .leftJoin(iksimWallets, eq(iksimWallets.userId, iksimUsers.id)).where(eq(iksimUsers.id, userId)).limit(1);
  if (!user) throw new Error("USER_NOT_FOUND");
  return { user, transactions: await listWalletTransactions(userId, 100) };
}

export async function adminWalletAction(input: {
  actorUserId: number;
  targetUserId: number;
  operation: "grant" | "deduct" | "adjustment" | "freeze" | "unfreeze";
  amount?: number;
  reason: string;
  idempotencyKey: string;
}) {
  if (input.reason.trim().length < 5) throw new Error("REASON_REQUIRED");
  const db = await dbOrThrow();
  const amount = input.operation === "freeze" || input.operation === "unfreeze" ? 0 : positiveAmount(input.amount ?? 0);
  try {
    return await db.transaction(async tx => {
      const [wallet] = await tx.select().from(iksimWallets).where(eq(iksimWallets.userId, input.targetUserId)).limit(1);
      if (!wallet) throw new Error("WALLET_NOT_FOUND");
      if (input.operation !== "freeze" && input.operation !== "unfreeze" && wallet.isFrozen) throw new WalletFrozenError();
      const previousBalance = wallet.balance;
      let nextBalance = previousBalance;
      if (input.operation === "grant") nextBalance += amount;
      if (input.operation === "deduct" || input.operation === "adjustment") nextBalance -= amount;
      if (nextBalance < 0) throw new InsufficientBalanceError();
      if (input.operation === "freeze" || input.operation === "unfreeze") {
        await tx.update(iksimWallets).set({
          isFrozen: input.operation === "freeze",
          frozenAt: input.operation === "freeze" ? new Date() : null,
          frozenBy: input.operation === "freeze" ? input.actorUserId : null,
          freezeReason: input.operation === "freeze" ? input.reason.trim().slice(0, 240) : null,
        }).where(eq(iksimWallets.id, wallet.id));
      } else {
        const updated = await tx.update(iksimWallets).set({
          balance: nextBalance,
          totalEarned: input.operation === "grant" ? sql`${iksimWallets.totalEarned} + ${amount}` : sql`${iksimWallets.totalEarned}`,
          totalSpent: input.operation === "deduct" ? sql`${iksimWallets.totalSpent} + ${amount}` : sql`${iksimWallets.totalSpent}`,
        }).where(and(
          eq(iksimWallets.id, wallet.id),
          eq(iksimWallets.isFrozen, false),
          eq(iksimWallets.balance, previousBalance),
        ));
        if (affectedRows(updated) !== 1) throw new WalletFrozenError();
        await tx.insert(iksimTransactions).values({
          userId: input.targetUserId, walletId: wallet.id,
          kind: input.operation === "adjustment" ? "adjustment" : input.operation === "grant" ? "credit" : "debit",
          direction: input.operation === "grant" ? "credit" : "debit", amount, currency: CURRENCY,
          idempotencyKey: input.idempotencyKey, description: input.reason.trim().slice(0, 160),
          reference: `admin:${input.operation}`, metadata: safeMetadata({ adminId: input.actorUserId, previousBalance, newBalance: nextBalance, reason: input.reason.trim() }),
        });
      }
      await insertAudit(tx, { actorUserId: input.actorUserId, subjectUserId: input.targetUserId, action: `treasury.admin.${input.operation}`, outcome: "success", metadata: { amount, previousBalance, newBalance: nextBalance, reason: input.reason.trim(), transactionReference: input.idempotencyKey } });
      return { success: true, previousBalance, newBalance: nextBalance, frozen: input.operation === "freeze" ? true : input.operation === "unfreeze" ? false : wallet.isFrozen };
    });
  } catch (error) {
    if ((error as { code?: string })?.code === "ER_DUP_ENTRY" || (error as { code?: string })?.code === "23505" || (error as { errno?: number })?.errno === 1062) {
      const [existing] = await db.select({ id: iksimTransactions.id }).from(iksimTransactions).where(eq(iksimTransactions.idempotencyKey, input.idempotencyKey)).limit(1);
      if (existing) return { success: true, duplicate: true };
    }
    throw error;
  }
}

export async function getTreasuryMetrics() {
  const db = await dbOrThrow();
  const [rows] = await db.select({
    totalIssued: sql<number>`coalesce(sum(case when ${iksimTransactions.direction} = 'credit' then ${iksimTransactions.amount} else 0 end), 0)`,
    totalSpent: sql<number>`coalesce(sum(case when ${iksimTransactions.direction} = 'debit' then ${iksimTransactions.amount} else 0 end), 0)`,
    totalCirculating: sql<number>`coalesce(sum(${iksimWallets.balance}), 0)`,
    adjustments: sql<number>`coalesce(sum(case when ${iksimTransactions.kind} = 'adjustment' then ${iksimTransactions.amount} else 0 end), 0)`,
  }).from(iksimTransactions).innerJoin(iksimWallets, eq(iksimTransactions.walletId, iksimWallets.id));
  return rows ?? { totalIssued: 0, totalSpent: 0, totalCirculating: 0, adjustments: 0 };
}
