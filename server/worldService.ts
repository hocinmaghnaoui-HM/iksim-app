import { and, eq } from "drizzle-orm";
import { getDb } from "./db";
import { iksimAwakeningProgress, iksimMissionProgress, iksimMissions, iksimUsers, iksimWorldNodeProgress } from "../drizzle/schema";

type Db = NonNullable<Awaited<ReturnType<typeof getDb>>>;
type Tier = "tier1" | "tier2";

type WorldDefinition = { id: string; nameAr: string; tier: Tier; x: number; y: number; unlockHintAr: string };
const WORLD_DEFINITIONS: WorldDefinition[] = [
  { id: "logic-mathematics", nameAr: "منطق ورياضيات", tier: "tier1", x: .18, y: .25, unlockHintAr: "أكمل اختبار الاستيقاظ لفتح البوابة." },
  { id: "culture-history", nameAr: "ثقافة وتاريخ", tier: "tier1", x: .38, y: .43, unlockHintAr: "أكمل اختبار الاستيقاظ لفتح البوابة." },
  { id: "memory-archives", nameAr: "أرشيف الذاكرة", tier: "tier1", x: .62, y: .22, unlockHintAr: "أكمل مهمة من مسارك الأساسي." },
  { id: "signal-gardens", nameAr: "حدائق الإشارة", tier: "tier1", x: .82, y: .42, unlockHintAr: "أكمل مهمة من مسارك الأساسي." },
  { id: "craft-frontier", nameAr: "حدود الصنعة", tier: "tier2", x: .16, y: .73, unlockHintAr: "أكمل مهمتين لفتح المستوى الثاني." },
  { id: "mirror-sea", nameAr: "بحر المرايا", tier: "tier2", x: .39, y: .86, unlockHintAr: "افتح اكتشافًا من المستوى الأول." },
  { id: "silent-citadel", nameAr: "القلعة الصامتة", tier: "tier2", x: .66, y: .70, unlockHintAr: "افتح اكتشافين من العالم." },
  { id: "iksim-core", nameAr: "نواة إقسم", tier: "tier2", x: .86, y: .86, unlockHintAr: "ستفتح النواة في مرحلة لاحقة من الرحلة." },
];
const dbOrThrow = async (): Promise<Db> => { const db = await getDb(); if (!db) throw new Error("DATABASE_UNAVAILABLE"); return db; };

export async function getWorldMapState(userId: number) {
  const db = await dbOrThrow();
  const [[user], [awakening], missions, progress] = await Promise.all([
    db.select({ iksimId: iksimUsers.iksimId }).from(iksimUsers).where(eq(iksimUsers.id, userId)).limit(1),
    db.select({ status: iksimAwakeningProgress.status }).from(iksimAwakeningProgress).where(eq(iksimAwakeningProgress.userId, userId)).limit(1),
    db.select({ worldKey: iksimMissions.worldKey, key: iksimMissions.key }).from(iksimMissions),
    db.select({ nodeId: iksimWorldNodeProgress.nodeId }).from(iksimWorldNodeProgress).where(eq(iksimWorldNodeProgress.userId, userId)),
  ]);
  if (!user) throw new Error("USER_NOT_FOUND");
  const completedMissions = await db.select({ missionKey: iksimMissionProgress.missionKey }).from(iksimMissionProgress).where(and(eq(iksimMissionProgress.userId, userId), eq(iksimMissionProgress.status, "completed")));
  const completedMissionCount = completedMissions.length;
  const awakeningReady = awakening?.status === "completed";
  const completedNodes = new Set(progress.map(item => item.nodeId));
  const questCounts = new Map<string, number>();
  missions.forEach(mission => questCounts.set(mission.worldKey, (questCounts.get(mission.worldKey) ?? 0) + 1));
  return {
    iksimId: user.iksimId,
    rtl: true,
    muted: false,
    worlds: WORLD_DEFINITIONS.map(world => {
      const unlocked = awakeningReady && (world.tier === "tier1" || completedMissionCount >= 2) && world.id !== "iksim-core";
      return { ...world, unlocked, questCount: questCounts.get(world.id) ?? 0, completedQuests: world.id === "logic-mathematics" ? completedMissionCount : 0, completed: completedNodes.has(world.id) };
    }),
    selectedWorldId: null,
  };
}

export async function completeWorldNode(userId: number, nodeId: string) {
  const state = await getWorldMapState(userId);
  const node = state.worlds.find(item => item.id === nodeId);
  if (!node) throw new Error("WORLD_NODE_NOT_FOUND");
  if (!node.unlocked) throw new Error("WORLD_NODE_LOCKED");
  const db = await dbOrThrow();
  const [record] = await db.insert(iksimWorldNodeProgress).values({ userId, nodeId, status: "completed" }).onConflictDoNothing().returning({ id: iksimWorldNodeProgress.id });
  return { nodeId, completed: Boolean(record), alreadyCompleted: !record };
}
