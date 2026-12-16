import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";
import { parse as parseCookieHeader } from "cookie";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "./db";
import {
  iksimAuditLogs,
  iksimAuthSessions,
  iksimTransactions,
  iksimUserProfiles,
  iksimUsers,
  iksimWallets,
  type IksimUser,
} from "../drizzle/schema";

const SESSION_COOKIE = "iksim_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const SCRYPT_N = 32768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEY_BYTES = 64;
const SCRYPT_MAXMEM = 128 * 1024 * 1024;

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, SCRYPT_KEY_BYTES, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
      maxmem: SCRYPT_MAXMEM,
    }, (error, key) => error ? reject(error) : resolve(key as Buffer));
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await deriveKey(password, salt);
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("hex")}$${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, encoded: string | null | undefined): Promise<boolean> {
  if (!encoded) {
    await deriveKey(password, Buffer.alloc(16, 1));
    return false;
  }
  const parts = encoded.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt" || parts[1] !== String(SCRYPT_N) || parts[2] !== String(SCRYPT_R) || parts[3] !== String(SCRYPT_P)) {
    await deriveKey(password, Buffer.alloc(16, 1));
    return false;
  }
  const salt = Buffer.from(parts[4], "hex");
  const expected = Buffer.from(parts[5], "hex");
  if (salt.length !== 16 || expected.length !== SCRYPT_KEY_BYTES) return false;
  const actual = await deriveKey(password, salt);
  return timingSafeEqual(actual, expected);
}

function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function readSessionToken(req: Request): string | null {
  const cookies = parseCookieHeader(req.headers.cookie ?? "");
  const token = cookies[SESSION_COOKIE];
  return typeof token === "string" && token.length >= 32 && token.length <= 128 ? token : null;
}

function isPublicHttps(req: Request): boolean {
  const forwarded = req.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  return forwarded === "https";
}

function sessionCookieOptions(req: Request) {
  const secure = isPublicHttps(req);
  return {
    httpOnly: true,
    secure,
    sameSite: secure ? "none" as const : "lax" as const,
    path: "/",
  };
}

export function setSessionCookie(req: Request, res: Response, token: string, expiresAt: Date): void {
  res.cookie(SESSION_COOKIE, token, {
    ...sessionCookieOptions(req),
    maxAge: Math.max(0, expiresAt.getTime() - Date.now()),
  });
}

export function clearSessionCookie(req: Request, res: Response): void {
  res.clearCookie(SESSION_COOKIE, sessionCookieOptions(req));
}

function insertId(result: unknown): number {
  const header = Array.isArray(result) ? result[0] : result;
  const value = (header as { insertId?: unknown } | null)?.insertId;
  const id = typeof value === "number" ? value : Number(value);
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("ACCOUNT_INSERT_ID_UNAVAILABLE");
  return id;
}

function isDuplicateKey(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth++) {
    const item = current as { code?: unknown; errno?: unknown; cause?: unknown };
    if (item.code === "ER_DUP_ENTRY" || item.errno === 1062) return true;
    current = item.cause;
  }
  return false;
}

export class DuplicateAccountError extends Error {
  constructor() { super("ACCOUNT_ALREADY_EXISTS"); }
}

function newIksimId(): string {
  return `IK-${randomBytes(6).toString("hex").toUpperCase()}`;
}

function activationReward(): number {
  const raw = process.env.IKSIM_ACTIVATION_REWARD_IU;
  if (raw === undefined || raw.trim() === "") return 100;
  const amount = Number(raw);
  return Number.isSafeInteger(amount) && amount >= 0 ? amount : 100;
}

export async function recordAudit(
  action: string,
  outcome: "success" | "failure",
  userId: number | null,
  metadata: Record<string, string | number | boolean> = {},
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  await db.insert(iksimAuditLogs).values({
    actorUserId: userId,
    subjectUserId: userId,
    action,
    outcome,
    metadata: Object.keys(metadata).length ? JSON.stringify(metadata) : null,
  });
}

export async function registerAccount(input: {
  email: string;
  username: string;
  password: string;
}): Promise<IksimUser> {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  const passwordHash = await hashPassword(input.password);
  const reward = activationReward();

  for (let attempt = 0; attempt < 4; attempt++) {
    const iksimId = newIksimId();
    try {
      const userId = await db.transaction(async tx => {
        const created = await tx.insert(iksimUsers).values({
          email: input.email,
          username: input.username,
          iksimId,
          passwordHash,
          role: "user",
        });
        const id = insertId(created);
        await tx.insert(iksimUserProfiles).values({
          userId: id,
          displayName: input.username,
          tier: "wanderer",
        });
        const walletResult = await tx.insert(iksimWallets).values({ userId: id, currency: "IU", balance: 0, totalEarned: 0, totalSpent: 0, pendingRewards: 0 });
        const walletId = insertId(walletResult);
        if (reward > 0) {
          await tx.insert(iksimTransactions).values({
            userId: id,
            walletId,
            kind: "activation_reward",
            direction: "credit",
            amount: reward,
            currency: "IU",
            idempotencyKey: `activation:${id}`,
            description: "مكافأة تفعيل الحساب",
          });
          await tx.update(iksimWallets).set({ balance: reward, totalEarned: reward }).where(eq(iksimWallets.id, walletId));
        }
        await tx.insert(iksimAuditLogs).values({
          actorUserId: id,
          subjectUserId: id,
          action: "account.registered",
          outcome: "success",
          metadata: JSON.stringify({ tier: "wanderer" }),
        });
        if (reward > 0) {
          await tx.insert(iksimAuditLogs).values({
            actorUserId: id,
            subjectUserId: id,
            action: "wallet.activation_reward_granted",
            outcome: "success",
            metadata: JSON.stringify({ currency: "IU", amount: reward }),
          });
        }
        return id;
      });
      const [user] = await db.select().from(iksimUsers).where(eq(iksimUsers.id, userId)).limit(1);
      if (!user) throw new Error("ACCOUNT_READBACK_FAILED");
      return user;
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;
      const existing = await db.select({ id: iksimUsers.id }).from(iksimUsers)
        .where(eq(iksimUsers.email, input.email)).limit(1);
      const usernameMatch = await db.select({ id: iksimUsers.id }).from(iksimUsers)
        .where(eq(iksimUsers.username, input.username)).limit(1);
      if (existing.length || usernameMatch.length) throw new DuplicateAccountError();
    }
  }
  throw new Error("IDENTITY_GENERATION_FAILED");
}

export async function createSession(userId: number): Promise<{ token: string; expiresAt: Date }> {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.insert(iksimAuthSessions).values({ userId, tokenHash: hashSessionToken(token), expiresAt });
  return { token, expiresAt };
}

export async function revokeSession(token: string | null): Promise<void> {
  if (!token) return;
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  await db.update(iksimAuthSessions).set({ revokedAt: new Date() })
    .where(and(eq(iksimAuthSessions.tokenHash, hashSessionToken(token)), isNull(iksimAuthSessions.revokedAt)));
}

export async function authenticateRequest(req: Request): Promise<{
  user: IksimUser | null;
  sessionToken: string | null;
}> {
  const sessionToken = readSessionToken(req);
  if (!sessionToken) return { user: null, sessionToken: null };
  const db = await getDb();
  if (!db) return { user: null, sessionToken };
  const [row] = await db.select({
    id: iksimUsers.id,
    email: iksimUsers.email,
    username: iksimUsers.username,
    iksimId: iksimUsers.iksimId,
    passwordHash: iksimUsers.passwordHash,
    role: iksimUsers.role,
    createdAt: iksimUsers.createdAt,
    updatedAt: iksimUsers.updatedAt,
    lastSignedIn: iksimUsers.lastSignedIn,
  }).from(iksimAuthSessions)
    .innerJoin(iksimUsers, eq(iksimAuthSessions.userId, iksimUsers.id))
    .where(and(
      eq(iksimAuthSessions.tokenHash, hashSessionToken(sessionToken)),
      isNull(iksimAuthSessions.revokedAt),
      gt(iksimAuthSessions.expiresAt, new Date()),
    )).limit(1);
  return { user: row ?? null, sessionToken };
}

export async function loginAccount(email: string, password: string): Promise<IksimUser> {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  const [user] = await db.select().from(iksimUsers).where(eq(iksimUsers.email, email)).limit(1);
  const valid = await verifyPassword(password, user?.passwordHash);
  if (!user || !valid) {
    await recordAudit("auth.login", "failure", null, { reason: "invalid_credentials" });
    throw new Error("INVALID_CREDENTIALS");
  }
  const now = new Date();
  await db.update(iksimUsers).set({ lastSignedIn: now }).where(eq(iksimUsers.id, user.id));
  await recordAudit("auth.login", "success", user.id);
  return { ...user, lastSignedIn: now };
}

export async function getDashboard(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  const [[profile], [wallet], [user]] = await Promise.all([
    db.select().from(iksimUserProfiles).where(eq(iksimUserProfiles.userId, userId)).limit(1),
    db.select().from(iksimWallets).where(eq(iksimWallets.userId, userId)).limit(1),
    db.select({ username: iksimUsers.username, iksimId: iksimUsers.iksimId, createdAt: iksimUsers.createdAt })
      .from(iksimUsers).where(eq(iksimUsers.id, userId)).limit(1),
  ]);
  if (!profile || !wallet || !user) throw new Error("ACCOUNT_DATA_INCOMPLETE");
  return { profile, wallet, user };
}

export async function getProfile(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  const [[profile], [user]] = await Promise.all([
    db.select().from(iksimUserProfiles).where(eq(iksimUserProfiles.userId, userId)).limit(1),
    db.select({ email: iksimUsers.email, username: iksimUsers.username, iksimId: iksimUsers.iksimId, createdAt: iksimUsers.createdAt })
      .from(iksimUsers).where(eq(iksimUsers.id, userId)).limit(1),
  ]);
  if (!profile || !user) throw new Error("PROFILE_NOT_FOUND");
  return { ...user, ...profile };
}

export async function getWallet(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  const [wallet] = await db.select().from(iksimWallets).where(eq(iksimWallets.userId, userId)).limit(1);
  if (!wallet) throw new Error("WALLET_NOT_FOUND");
  return wallet;
}

export async function getTransactions(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  return db.select({
    id: iksimTransactions.id,
    kind: iksimTransactions.kind,
    direction: iksimTransactions.direction,
    amount: iksimTransactions.amount,
    currency: iksimTransactions.currency,
    description: iksimTransactions.description,
    createdAt: iksimTransactions.createdAt,
  }).from(iksimTransactions).where(eq(iksimTransactions.userId, userId))
    .orderBy(desc(iksimTransactions.createdAt)).limit(20);
}
