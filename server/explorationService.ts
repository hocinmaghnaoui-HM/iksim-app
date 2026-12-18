import { and, eq } from "drizzle-orm";
import { getDb } from "./db";
import {
  iksimAwakeningProgress,
  iksimDiscoveries,
  iksimMissionProgress,
  iksimMissions,
  iksimUserDiscoveries,
  iksimWorlds,
} from "../drizzle/schema";

type Db = NonNullable<Awaited<ReturnType<typeof getDb>>>;
const PATH_LABELS: Record<string, string> = {
  wisdom: "الحكمة", innovation: "الابتكار", leadership: "القيادة", exploration: "الاستكشاف",
  perception: "الإدراك", maneuver: "المناورة", protection: "الحماية", vision: "الرؤية",
};
const missionDiscovery: Record<string, string> = {
  "recover-first-record": "fragmented-seal",
  "measure-the-bridge": "bridge-echo",
  "open-a-new-route": "unmapped-light",
  "rebuild-the-tool": "impossible-tool",
};
function dbOrThrow(): Promise<Db> { return getDb().then(db => { if (!db) throw new Error("DATABASE_UNAVAILABLE"); return db; }); }
function pathNames(progress: typeof iksimAwakeningProgress.$inferSelect) { return [progress.primaryPath, progress.secondaryPath].filter(Boolean).map(path => PATH_LABELS[path as string] ?? path as string); }
async function getAwakeningPath(db: Db, userId: number) {
  const [awakening] = await db.select().from(iksimAwakeningProgress).where(eq(iksimAwakeningProgress.userId, userId)).limit(1);
  if (!awakening || awakening.status !== "completed" || !awakening.primaryPath) throw new Error("AWAKENING_REQUIRED");
  return { awakening, paths: pathNames(awakening) };
}

export async function getExplorationOverview(userId: number) {
  const db = await dbOrThrow();
  let pathData: Awaited<ReturnType<typeof getAwakeningPath>>;
  try { pathData = await getAwakeningPath(db, userId); } catch (error) { if (error instanceof Error && error.message === "AWAKENING_REQUIRED") return { ready: false, paths: [], worlds: [], missions: [], discoveries: [] }; throw error; }
  const [worlds, missions, progress, discoveries, userDiscoveries] = await Promise.all([
    db.select().from(iksimWorlds), db.select().from(iksimMissions),
    db.select().from(iksimMissionProgress).where(eq(iksimMissionProgress.userId, userId)),
    db.select().from(iksimDiscoveries), db.select().from(iksimUserDiscoveries).where(eq(iksimUserDiscoveries.userId, userId)),
  ]);
  const progressByKey = new Map(progress.map(item => [item.missionKey, item]));
  const discovered = new Set(userDiscoveries.map(item => item.discoveryKey));
  return {
    ready: true, paths: pathData.paths,
    worlds: worlds.map(world => ({ key: world.key, name: world.name, description: world.description, status: world.status })),
    missions: missions.filter(mission => !mission.requiredPath || pathData.paths.includes(mission.requiredPath)).map(mission => ({
      key: mission.key, worldKey: mission.worldKey, title: mission.title, description: mission.description, objective: mission.objective,
      requiredPath: mission.requiredPath, status: progressByKey.get(mission.key)?.status ?? "available",
    })),
    discoveries: discoveries.filter(discovery => discovered.has(discovery.key)).map(discovery => ({ key: discovery.key, worldKey: discovery.worldKey, title: discovery.title, description: discovery.description })),
    discoveryCount: userDiscoveries.length,
  };
}

export async function startMission(userId: number, missionKey: string) {
  const db = await dbOrThrow();
  const { paths } = await getAwakeningPath(db, userId);
  const [mission] = await db.select().from(iksimMissions).where(eq(iksimMissions.key, missionKey)).limit(1);
  if (!mission || (mission.requiredPath && !paths.includes(mission.requiredPath))) throw new Error("MISSION_LOCKED");
  const [existing] = await db.select().from(iksimMissionProgress).where(and(eq(iksimMissionProgress.userId, userId), eq(iksimMissionProgress.missionKey, missionKey))).limit(1);
  if (existing?.status === "completed") return { status: "completed" as const };
  if (existing) await db.update(iksimMissionProgress).set({ status: "started", startedAt: existing.startedAt ?? new Date(), updatedAt: new Date() }).where(eq(iksimMissionProgress.id, existing.id));
  else await db.insert(iksimMissionProgress).values({ userId, missionKey, status: "started", startedAt: new Date() });
  return { status: "started" as const };
}

export async function completeMission(userId: number, missionKey: string, evidence: string[]) {
  const db = await dbOrThrow();
  const { paths } = await getAwakeningPath(db, userId);
  const [mission] = await db.select().from(iksimMissions).where(eq(iksimMissions.key, missionKey)).limit(1);
  if (!mission || (mission.requiredPath && !paths.includes(mission.requiredPath))) throw new Error("MISSION_LOCKED");
  const [progress] = await db.select().from(iksimMissionProgress).where(and(eq(iksimMissionProgress.userId, userId), eq(iksimMissionProgress.missionKey, missionKey))).limit(1);
  if (!progress || progress.status !== "started") throw new Error("MISSION_NOT_STARTED");
  const discoveryKey = missionDiscovery[missionKey];
  await db.transaction(async tx => {
    await tx.update(iksimMissionProgress).set({ status: "completed", evidence: JSON.stringify(evidence.slice(0, 5)), completedAt: new Date(), updatedAt: new Date() }).where(and(eq(iksimMissionProgress.id, progress.id), eq(iksimMissionProgress.status, "started")));
    if (discoveryKey) await tx.insert(iksimUserDiscoveries).values({ userId, discoveryKey, interpretation: null }).onConflictDoNothing();
  });
  return { status: "completed" as const, discoveryKey: discoveryKey ?? null };
}

export async function discoverNext(userId: number) {
  const db = await dbOrThrow();
  const { paths } = await getAwakeningPath(db, userId);
  const [allDiscoveries, owned, completed] = await Promise.all([
    db.select().from(iksimDiscoveries), db.select({ discoveryKey: iksimUserDiscoveries.discoveryKey }).from(iksimUserDiscoveries).where(eq(iksimUserDiscoveries.userId, userId)),
    db.select({ missionKey: iksimMissionProgress.missionKey }).from(iksimMissionProgress).where(and(eq(iksimMissionProgress.userId, userId), eq(iksimMissionProgress.status, "completed"))),
  ]);
  const ownedKeys = new Set(owned.map(item => item.discoveryKey));
  const completedKeys = new Set(completed.map(item => missionDiscovery[item.missionKey]).filter(Boolean));
  const next = allDiscoveries.find(item => completedKeys.has(item.key) && !ownedKeys.has(item.key) && (!item.requiredPath || paths.includes(item.requiredPath)));
  if (!next) throw new Error("NO_DISCOVERY_AVAILABLE");
  const [record] = await db.insert(iksimUserDiscoveries).values({ userId, discoveryKey: next.key, interpretation: null }).onConflictDoNothing().returning();
  if (!record) throw new Error("DISCOVERY_ALREADY_FOUND");
  return { key: next.key, title: next.title, description: next.description, worldKey: next.worldKey };
}
