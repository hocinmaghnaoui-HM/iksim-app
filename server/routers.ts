import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, publicProcedure, protectedProcedure, router } from "./_core/trpc";
import {
  clearSessionCookie,
  createSession,
  DuplicateAccountError,
  getDashboard,
  getProfile,
  getTransactions,
  getWallet,
  loginAccount,
  recordAudit,
  registerAccount,
  revokeSession,
  setSessionCookie,
} from "./iksimService";
import {
  adminWalletAction,
  getTreasuryMetrics,
  getTreasuryUser,
  getWalletOverview,
  InsufficientBalanceError,
  issueReward,
  listWalletTransactions,
  searchTreasuryUsers,
  spendIU,
  WalletFrozenError,
} from "./treasuryService";
import type { IksimUser } from "../drizzle/schema";
import { answerAwakening, getAwakening, startAwakening } from "./awakeningService";
import { completeMission, discoverNext, getExplorationOverview, startMission } from "./explorationService";
import { completeWorldNode, getWorldMapState } from "./worldService";

const emailSchema = z.string().trim().email().max(320).transform(value => value.toLowerCase());
const usernameSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/, "استخدم 3 إلى 20 حرفًا إنجليزيًا صغيرًا أو رقمًا أو _");
const passwordSchema = z.string().min(12, "كلمة المرور يجب ألا تقل عن 12 خانة").max(128);

function publicUser(user: IksimUser) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    iksimId: user.iksimId,
    role: user.role,
    createdAt: user.createdAt,
  };
}

const authRouter = router({
  me: publicProcedure.query(({ ctx }) => ctx.user ? publicUser(ctx.user) : null),
  register: publicProcedure.input(z.object({
    email: emailSchema,
    username: usernameSchema,
    password: passwordSchema,
  })).mutation(async ({ input, ctx }) => {
    try {
      const user = await registerAccount(input);
      const session = await createSession(user.id);
      setSessionCookie(ctx.req, ctx.res, session.token, session.expiresAt);
      return { user: publicUser(user) };
    } catch (error) {
      if (error instanceof DuplicateAccountError) {
        throw new TRPCError({ code: "CONFLICT", message: "البريد أو اسم المستخدم مستخدم بالفعل." });
      }
      console.error("[IKSIM] Registration failed");
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "تعذر إنشاء الحساب الآن. حاول مجددًا." });
    }
  }),
  login: publicProcedure.input(z.object({ email: emailSchema, password: z.string().min(1).max(128) }))
    .mutation(async ({ input, ctx }) => {
      try {
        const user = await loginAccount(input.email, input.password);
        const session = await createSession(user.id);
        setSessionCookie(ctx.req, ctx.res, session.token, session.expiresAt);
        return { user: publicUser(user) };
      } catch (error) {
        if (error instanceof Error && error.message === "INVALID_CREDENTIALS") {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "بيانات الدخول غير صحيحة." });
        }
        console.error("[IKSIM] Login failed");
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "تعذر تسجيل الدخول الآن. حاول مجددًا." });
      }
    }),
  logout: publicProcedure.mutation(async ({ ctx }) => {
    try {
      await revokeSession(ctx.sessionToken);
      if (ctx.user) await recordAudit("auth.logout", "success", ctx.user.id);
    } catch {
      console.error("[IKSIM] Logout session update failed");
    } finally {
      clearSessionCookie(ctx.req, ctx.res);
    }
    return { success: true as const };
  }),
});

export const appRouter = router({
  system: systemRouter,
  auth: authRouter,
  home: router({
    get: protectedProcedure.query(({ ctx }) => getDashboard(ctx.user.id)),
  }),
  profile: router({
    me: protectedProcedure.query(({ ctx }) => getProfile(ctx.user.id)),
  }),
  wallet: router({
    me: protectedProcedure.query(({ ctx }) => getWallet(ctx.user.id)),
    overview: protectedProcedure.query(({ ctx }) => getWalletOverview(ctx.user.id)),
    transactions: protectedProcedure.input(z.object({ limit: z.number().int().min(1).max(100).optional() }).optional())
      .query(({ ctx, input }) => listWalletTransactions(ctx.user.id, input?.limit ?? 100)),
    spend: protectedProcedure.input(z.object({
      amount: z.number().int().positive(),
      description: z.string().trim().min(1).max(160),
      reference: z.string().trim().max(96).optional(),
      idempotencyKey: z.string().trim().min(8).max(96),
      confirmed: z.literal(true),
    })).mutation(async ({ ctx, input }) => {
      try { return await spendIU({ ...input, userId: ctx.user.id }); }
      catch (error) {
        if (error instanceof WalletFrozenError) throw new TRPCError({ code: "FORBIDDEN", message: "المحفظة مجمدة مؤقتًا." });
        if (error instanceof InsufficientBalanceError) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "الرصيد غير كافٍ." });
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "تعذر تنفيذ الخصم الذري." });
      }
    }),
  }),
  awakening: router({
    get: protectedProcedure.query(({ ctx }) => getAwakening(ctx.user.id)),
    start: protectedProcedure.mutation(({ ctx }) => startAwakening(ctx.user.id)),
    answer: protectedProcedure.input(z.object({
      promptIndex: z.number().int().min(0).max(20),
      choiceId: z.string().trim().min(1).max(40),
    })).mutation(async ({ ctx, input }) => {
      try { return await answerAwakening(ctx.user.id, input.promptIndex, input.choiceId); }
      catch (error) {
        if (error instanceof Error && error.message === "AWAKENING_NOT_STARTED") throw new TRPCError({ code: "PRECONDITION_FAILED", message: "ابدأ الاختبار أولًا." });
        if (error instanceof Error && error.message === "AWAKENING_STALE_PROMPT") throw new TRPCError({ code: "CONFLICT", message: "هذه الإجابة لم تعد صالحة. حدّث الاختبار وحاول مجددًا." });
        if (error instanceof Error && error.message === "AWAKENING_INVALID_CHOICE") throw new TRPCError({ code: "BAD_REQUEST", message: "الإجابة غير صالحة." });
        throw error;
      }
    }),
  }),
  exploration: router({
    overview: protectedProcedure.query(({ ctx }) => getExplorationOverview(ctx.user.id)),
    startMission: protectedProcedure.input(z.object({ missionKey: z.string().trim().min(1).max(64) })).mutation(async ({ ctx, input }) => {
      try { return await startMission(ctx.user.id, input.missionKey); }
      catch (error) {
        if (error instanceof Error && error.message === "AWAKENING_REQUIRED") throw new TRPCError({ code: "PRECONDITION_FAILED", message: "أكمل اختبار الاستيقاظ أولًا." });
        if (error instanceof Error && error.message === "MISSION_LOCKED") throw new TRPCError({ code: "FORBIDDEN", message: "هذه المهمة لا تستجيب لمسارك الحالي." });
        throw error;
      }
    }),
    completeMission: protectedProcedure.input(z.object({ missionKey: z.string().trim().min(1).max(64), evidence: z.array(z.string().trim().min(1).max(80)).max(5) })).mutation(async ({ ctx, input }) => {
      try { return await completeMission(ctx.user.id, input.missionKey, input.evidence); }
      catch (error) {
        if (error instanceof Error && error.message === "MISSION_NOT_STARTED") throw new TRPCError({ code: "PRECONDITION_FAILED", message: "ابدأ المهمة قبل تسجيل إنجازها." });
        if (error instanceof Error && error.message === "MISSION_LOCKED") throw new TRPCError({ code: "FORBIDDEN", message: "هذه المهمة لا تستجيب لمسارك الحالي." });
        throw error;
      }
    }),
    discover: protectedProcedure.mutation(async ({ ctx }) => {
      try { return await discoverNext(ctx.user.id); }
      catch (error) {
        if (error instanceof Error && error.message === "AWAKENING_REQUIRED") throw new TRPCError({ code: "PRECONDITION_FAILED", message: "أكمل اختبار الاستيقاظ أولًا." });
        if (error instanceof Error && error.message === "NO_DISCOVERY_AVAILABLE") throw new TRPCError({ code: "NOT_FOUND", message: "لا يوجد اكتشاف جديد متاح لمسارك الآن." });
        throw error;
      }
    }),
  }),
  world: router({
    getMapState: protectedProcedure.query(({ ctx }) => getWorldMapState(ctx.user.id)),
    completeNode: protectedProcedure.input(z.object({ nodeId: z.string().trim().min(1).max(64) })).mutation(async ({ ctx, input }) => {
      try { return await completeWorldNode(ctx.user.id, input.nodeId); }
      catch (error) {
        if (error instanceof Error && error.message === "WORLD_NODE_LOCKED") throw new TRPCError({ code: "FORBIDDEN", message: "هذه البوابة مغلقة حاليًا." });
        if (error instanceof Error && error.message === "WORLD_NODE_NOT_FOUND") throw new TRPCError({ code: "NOT_FOUND", message: "العقدة غير موجودة." });
        throw error;
      }
    }),
  }),
  treasury: router({
    search: adminProcedure.input(z.object({ query: z.string().trim().min(1).max(80) })).query(({ input }) => searchTreasuryUsers(input.query)),
    user: adminProcedure.input(z.object({ userId: z.number().int().positive() })).query(({ input }) => getTreasuryUser(input.userId)),
    metrics: adminProcedure.query(() => getTreasuryMetrics()),
    action: adminProcedure.input(z.object({
      targetUserId: z.number().int().positive(),
      operation: z.enum(["grant", "deduct", "adjustment", "freeze", "unfreeze"]),
      amount: z.number().int().positive().optional(),
      reason: z.string().trim().min(5).max(240),
      idempotencyKey: z.string().trim().min(8).max(96),
      confirmed: z.literal(true),
    })).mutation(async ({ ctx, input }) => {
      try { return await adminWalletAction({ ...input, actorUserId: ctx.user.id }); }
      catch (error) {
        if (error instanceof WalletFrozenError) throw new TRPCError({ code: "FORBIDDEN", message: "المحفظة مجمدة ولا يمكن تعديلها." });
        if (error instanceof InsufficientBalanceError) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "لا يمكن أن يصبح الرصيد سالبًا." });
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "تعذر تنفيذ العملية الإدارية." });
      }
    }),
  }),
});

export type AppRouter = typeof appRouter;
