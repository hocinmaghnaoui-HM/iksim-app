import { createHash, randomBytes } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { createContext } from "./_core/context";
import { getDb } from "./db";
import {
  iksimAuditLogs,
  iksimAuthSessions,
  iksimTransactions,
  iksimUserProfiles,
  iksimUsers,
  iksimWallets,
} from "../drizzle/schema";

const integrationEnabled = process.env.MANUS_WEBDEV_TEST_ACTIVE === "1" && Boolean(process.env.DATABASE_URL);
const createdUserIds: number[] = [];
const PASSWORD = "CorrectHorseBatteryStaple!123";

type CapturedCookie = {
  name: string;
  value: string;
  options: Record<string, unknown>;
};

function makeAccountInput() {
  const suffix = randomBytes(6).toString("hex");
  return {
    email: `phase1-${suffix}@example.test`,
    username: `u_${suffix}`,
    password: PASSWORD,
  };
}

async function getTestDb() {
  const db = await getDb();
  if (!db) throw new Error("Expected an isolated test database");
  return db;
}

async function makeCaller(sessionToken?: string) {
  const cookies: CapturedCookie[] = [];
  const clearedCookies: Array<{ name: string; options: Record<string, unknown> }> = [];
  const req = {
    headers: { cookie: sessionToken ? `iksim_session=${sessionToken}` : "" },
    get: (name: string) => name.toLowerCase() === "x-forwarded-proto" ? "https" : undefined,
  };
  const res = {
    cookie: (name: string, value: string, options: Record<string, unknown>) => {
      cookies.push({ name, value, options });
    },
    clearCookie: (name: string, options: Record<string, unknown>) => {
      clearedCookies.push({ name, options });
    },
  };
  const ctx = await createContext({ req, res } as never);
  return { caller: appRouter.createCaller(ctx), cookies, clearedCookies };
}

async function registerAccount() {
  const input = makeAccountInput();
  const exchange = await makeCaller();
  const result = await exchange.caller.auth.register(input);
  createdUserIds.push(result.user.id);
  const cookie = exchange.cookies.find(item => item.name === "iksim_session");
  if (!cookie) throw new Error("Registration did not create the session cookie");
  return { input, result, token: cookie.value, cookie };
}

afterEach(async () => {
  if (!integrationEnabled || createdUserIds.length === 0) return;
  const db = await getTestDb();
  await db.delete(iksimUsers).where(inArray(iksimUsers.id, createdUserIds));
  createdUserIds.length = 0;
});

describe.skipIf(!integrationEnabled)("IKSIM phase-one database integration", () => {
  it("creates a safe account, Wanderer profile, persistent session, and one 100 IU reward", async () => {
    const db = await getTestDb();
    const account = await registerAccount();
    const user = account.result.user;

    expect(user).toMatchObject({ username: account.input.username, iksimId: expect.stringMatching(/^IK-[A-F0-9]{12}$/) });
    expect(user).not.toHaveProperty("passwordHash");
    expect(account.cookie.options).toMatchObject({ httpOnly: true, secure: true, sameSite: "none", path: "/" });

    const [storedUser] = await db.select().from(iksimUsers).where(eq(iksimUsers.id, user.id)).limit(1);
    const [profile] = await db.select().from(iksimUserProfiles).where(eq(iksimUserProfiles.userId, user.id)).limit(1);
    const [wallet] = await db.select().from(iksimWallets).where(eq(iksimWallets.userId, user.id)).limit(1);
    const transactions = await db.select().from(iksimTransactions).where(eq(iksimTransactions.userId, user.id));
    const [session] = await db.select().from(iksimAuthSessions).where(eq(iksimAuthSessions.userId, user.id)).limit(1);

    expect(storedUser?.passwordHash).toMatch(/^scrypt\$32768\$8\$1\$/);
    expect(storedUser?.passwordHash).not.toBe(account.input.password);
    expect(profile).toMatchObject({ displayName: account.input.username, tier: "wanderer" });
    expect(wallet).toMatchObject({ currency: "IU", balance: 100 });
    expect(transactions).toHaveLength(1);
    expect(transactions[0]).toMatchObject({ kind: "activation_reward", direction: "credit", amount: 100, currency: "IU", idempotencyKey: `activation:${user.id}` });
    expect(session?.tokenHash).toBe(createHash("sha256").update(account.token).digest("hex"));
    expect(session?.tokenHash).not.toBe(account.token);

    const resumed = await makeCaller(account.token);
    await expect(resumed.caller.auth.me()).resolves.toMatchObject({ id: user.id, username: account.input.username, iksimId: user.iksimId });
    const dashboard = await resumed.caller.home.get();
    expect(dashboard.profile.tier).toBe("wanderer");
    expect(dashboard.wallet.balance).toBe(100);
  });

  it("rejects duplicate and invalid registration without creating another reward", async () => {
    const db = await getTestDb();
    const account = await registerAccount();
    const caller = await makeCaller();

    await expect(caller.caller.auth.register({ ...account.input, username: `other_${randomBytes(4).toString("hex")}` }))
      .rejects.toMatchObject({ code: "CONFLICT" });
    await expect(caller.caller.auth.register({ ...account.input, email: `other-${randomBytes(4).toString("hex")}@example.test` }))
      .rejects.toMatchObject({ code: "CONFLICT" });
    await expect(caller.caller.auth.register({ ...account.input, email: "not-an-email" }))
      .rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(caller.caller.auth.register({ ...account.input, username: "x" }))
      .rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(caller.caller.auth.register({ ...account.input, password: "short" }))
      .rejects.toMatchObject({ code: "BAD_REQUEST" });

    const [wallet] = await db.select().from(iksimWallets).where(eq(iksimWallets.userId, account.result.user.id)).limit(1);
    const transactions = await db.select().from(iksimTransactions).where(eq(iksimTransactions.userId, account.result.user.id));
    expect(wallet?.balance).toBe(100);
    expect(transactions.filter(row => row.kind === "activation_reward")).toHaveLength(1);
  });

  it("enforces unique permanent IKSIM identities and handles concurrent duplicate submissions once", async () => {
    const first = await registerAccount();
    const second = await registerAccount();
    expect(first.result.user.iksimId).not.toBe(second.result.user.iksimId);

    const sharedInput = makeAccountInput();
    const attempts = await Promise.all([
      makeCaller().then(exchange => exchange.caller.auth.register(sharedInput)),
      makeCaller().then(exchange => exchange.caller.auth.register(sharedInput)),
    ].map(async operation => {
      try {
        const user = await operation;
        createdUserIds.push(user.user.id);
        return { status: "fulfilled" as const, user: user.user };
      } catch (error) {
        return { status: "rejected" as const, error };
      }
    }));

    expect(attempts.filter(result => result.status === "fulfilled")).toHaveLength(1);
    expect(attempts.filter(result => result.status === "rejected")).toHaveLength(1);
    const successfulUser = attempts.find(result => result.status === "fulfilled");
    if (!successfulUser || successfulUser.status !== "fulfilled") throw new Error("Expected exactly one successful registration");

    const db = await getTestDb();
    const wallets = await db.select().from(iksimWallets).where(eq(iksimWallets.userId, successfulUser.user.id));
    const rewards = await db.select().from(iksimTransactions).where(and(
      eq(iksimTransactions.userId, successfulUser.user.id),
      eq(iksimTransactions.kind, "activation_reward"),
    ));
    expect(wallets).toHaveLength(1);
    expect(wallets[0]?.balance).toBe(100);
    expect(rewards).toHaveLength(1);
  });

  it("persists login across requests, rejects wrong passwords, revokes logout sessions, and stores safe audit details", async () => {
    const db = await getTestDb();
    const account = await registerAccount();
    const loginCaller = await makeCaller();

    await expect(loginCaller.caller.auth.login({ email: account.input.email, password: "incorrect-password" }))
      .rejects.toMatchObject({ code: "UNAUTHORIZED" });
    const [failedAudit] = await db.select().from(iksimAuditLogs)
      .where(and(eq(iksimAuditLogs.action, "auth.login"), eq(iksimAuditLogs.outcome, "failure")))
      .limit(1);
    expect(failedAudit?.metadata).not.toContain(account.input.email);
    expect(failedAudit?.metadata).not.toContain("incorrect-password");

    const login = await loginCaller.caller.auth.login({ email: account.input.email, password: account.input.password });
    expect(login.user.id).toBe(account.result.user.id);
    const loginCookie = loginCaller.cookies.find(item => item.name === "iksim_session");
    if (!loginCookie) throw new Error("Login did not create a session cookie");

    const persisted = await makeCaller(loginCookie.value);
    await expect(persisted.caller.auth.me()).resolves.toMatchObject({ id: account.result.user.id, username: account.input.username });

    const sessionHash = createHash("sha256").update(loginCookie.value).digest("hex");
    const logout = await persisted.caller.auth.logout();
    expect(logout).toEqual({ success: true });
    expect(persisted.clearedCookies[0]).toMatchObject({ name: "iksim_session", options: { httpOnly: true, secure: true, sameSite: "none", path: "/" } });
    await expect((await makeCaller(loginCookie.value)).caller.auth.me()).resolves.toBeNull();

    const [revokedSession] = await db.select().from(iksimAuthSessions).where(eq(iksimAuthSessions.tokenHash, sessionHash)).limit(1);
    expect(revokedSession?.revokedAt).toBeInstanceOf(Date);
  });
});
