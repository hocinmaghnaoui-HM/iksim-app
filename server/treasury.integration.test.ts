import { and, eq, inArray } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { getDb } from "./db";
import { issueReward, spendIU } from "./treasuryService";
import { iksimAuditLogs, iksimTransactions, iksimUsers, iksimWallets } from "../drizzle/schema";
import { registerAccount } from "./iksimService";

const integrationEnabled = process.env.MANUS_WEBDEV_TEST_ACTIVE === "1" && Boolean(process.env.DATABASE_URL);
const createdUserIds: number[] = [];

async function account() {
  const suffix = Math.random().toString(36).slice(2, 10);
  const user = await registerAccount({ email: `phase2-${suffix}@example.test`, username: `p2_${suffix}`, password: "CorrectHorseBatteryStaple!123" });
  createdUserIds.push(user.id);
  return user;
}

afterEach(async () => {
  if (!integrationEnabled || createdUserIds.length === 0) return;
  const db = await getDb();
  if (!db) return;
  await db.delete(iksimUsers).where(inArray(iksimUsers.id, createdUserIds));
  createdUserIds.length = 0;
});

describe.skipIf(!integrationEnabled)("IKSIM phase-two treasury integration", () => {
  it("issues a configured reward once and is idempotent on retry", async () => {
    const user = await account();
    const first = await issueReward({ userId: user.id, ruleCode: "activation", idempotencyKey: `test-reward-${user.id}` });
    const second = await issueReward({ userId: user.id, ruleCode: "activation", idempotencyKey: `test-reward-${user.id}` });
    expect(first.applied).toBe(true);
    expect(second.applied).toBe(false);
    const db = await getDb();
    if (!db) throw new Error("database unavailable");
    const [wallet] = await db.select().from(iksimWallets).where(eq(iksimWallets.userId, user.id));
    const rows = await db.select().from(iksimTransactions).where(and(eq(iksimTransactions.userId, user.id), eq(iksimTransactions.idempotencyKey, `test-reward-${user.id}`)));
    expect(wallet?.balance).toBe(200);
    expect(rows).toHaveLength(1);
  });

  it("rejects spending beyond balance and leaves wallet unchanged", async () => {
    const user = await account();
    await expect(spendIU({ userId: user.id, amount: 101, description: "اختبار", idempotencyKey: `test-spend-fail-${user.id}` })).rejects.toThrow("INSUFFICIENT_BALANCE");
    const db = await getDb();
    if (!db) throw new Error("database unavailable");
    const [wallet] = await db.select().from(iksimWallets).where(eq(iksimWallets.userId, user.id));
    expect(wallet?.balance).toBe(100);
    expect(wallet?.totalSpent).toBe(0);
  });

  it("records a successful spend atomically and writes an audit event", async () => {
    const user = await account();
    const result = await spendIU({ userId: user.id, amount: 25, description: "شراء اختبار", reference: "phase2-test", idempotencyKey: `test-spend-ok-${user.id}` });
    expect(result.remainingBalance).toBe(75);
    const db = await getDb();
    if (!db) throw new Error("database unavailable");
    const [wallet] = await db.select().from(iksimWallets).where(eq(iksimWallets.userId, user.id));
    const [audit] = await db.select().from(iksimAuditLogs).where(and(eq(iksimAuditLogs.subjectUserId, user.id), eq(iksimAuditLogs.action, "treasury.spend"))).orderBy(iksimAuditLogs.id);
    expect(wallet).toMatchObject({ balance: 75, totalSpent: 25 });
    expect(audit?.outcome).toBe("success");
  });
});
