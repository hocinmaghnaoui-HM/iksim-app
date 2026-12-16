import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";

function callerFor(role: "user" | "admin") {
  return appRouter.createCaller({
    user: { id: 7, role, email: "test@example.test", username: "tester", iksimId: "IK-TEST", passwordHash: "", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: null },
    sessionToken: "session",
    req: {} as never,
    res: {} as never,
  });
}

describe("IKSIM treasury access boundaries", () => {
  it("rejects non-admin search before touching treasury data", async () => {
    await expect(callerFor("user").treasury.search({ query: "IK-" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("rejects non-admin metrics before touching treasury data", async () => {
    await expect(callerFor("user").treasury.metrics()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("requires explicit confirmation for spending", async () => {
    await expect(callerFor("user").wallet.spend({
      amount: 5,
      description: "اختبار",
      idempotencyKey: "test-spend-1",
      confirmed: false as never,
    })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("requires explicit confirmation for admin actions", async () => {
    await expect(callerFor("admin").treasury.action({
      targetUserId: 9,
      operation: "grant",
      amount: 10,
      reason: "اختبار محاسبي",
      idempotencyKey: "test-admin-1",
      confirmed: false as never,
    })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
