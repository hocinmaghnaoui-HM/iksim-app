import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../../server/routers";

type RouterOutputs = inferRouterOutputs<AppRouter>;
export type PublicIksimUser = NonNullable<RouterOutputs["auth"]["me"]>;
export type DashboardData = RouterOutputs["home"]["get"];
export type ProfileData = RouterOutputs["profile"]["me"];
