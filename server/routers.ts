import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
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
import type { IksimUser } from "../drizzle/schema";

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
    transactions: protectedProcedure.query(({ ctx }) => getTransactions(ctx.user.id)),
  }),
});

export type AppRouter = typeof appRouter;
