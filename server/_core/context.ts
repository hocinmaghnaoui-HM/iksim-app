import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { authenticateRequest } from "../iksimService";
import type { IksimUser } from "../../drizzle/schema";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: IksimUser | null;
  sessionToken: string | null;
};

export async function createContext(opts: CreateExpressContextOptions): Promise<TrpcContext> {
  const auth = await authenticateRequest(opts.req);
  return {
    req: opts.req,
    res: opts.res,
    user: auth.user,
    sessionToken: auth.sessionToken,
  };
}
