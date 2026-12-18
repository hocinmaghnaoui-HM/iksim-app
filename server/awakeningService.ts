import { and, eq } from "drizzle-orm";
import { getDb } from "./db";
import { iksimAwakeningProgress } from "../drizzle/schema";

type PathKey = "wisdom" | "innovation" | "leadership" | "exploration" | "perception" | "maneuver" | "protection" | "vision";
type Choice = { id: string; text: string; weights: Partial<Record<PathKey, number>> };
type Prompt = { id: string; sceneKey: string; text: string; choices: Choice[] };

const pathLabels: Record<PathKey, string> = {
  wisdom: "الحكمة", innovation: "الابتكار", leadership: "القيادة", exploration: "الاستكشاف",
  perception: "الإدراك", maneuver: "المناورة", protection: "الحماية", vision: "الرؤية",
};

const prompts: Prompt[] = [
  { id: "signal", sceneKey: "the-signal", text: "تصل إشارة ضعيفة من بوابة لم تُفتح منذ أجيال. ماذا تفعل أولًا؟", choices: [
    { id: "observe", text: "أفحص آثارها وأبحث عن النمط قبل الاقتراب.", weights: { perception: 3, wisdom: 1 } },
    { id: "enter", text: "أقترب وأعبر قبل أن تنطفئ الإشارة.", weights: { exploration: 3, maneuver: 1 } },
    { id: "gather", text: "أجمع من حولي وأضع خطة مشتركة.", weights: { leadership: 3, protection: 1 } },
  ]},
  { id: "bridge", sceneKey: "the-bridge", text: "ينهار جسر المعرفة، ولا يكفي الوقت لإنقاذ كل السجلات. أي أثر تحمي؟", choices: [
    { id: "future", text: "أحمي السجل الذي قد يساعد أجيالًا لم تولد بعد.", weights: { vision: 3, protection: 1 } },
    { id: "tools", text: "أعيد تركيب أدوات متاحة لصنع حل ثالث.", weights: { innovation: 3, maneuver: 1 } },
    { id: "meaning", text: "أختار السجل الذي يفسر سبب الانهيار وعواقبه.", weights: { wisdom: 3, perception: 1 } },
  ]},
  { id: "voices", sceneKey: "the-voices", text: "تختلف ثلاثة أصوات حول معنى الرمز نفسه. كيف تختبره؟", choices: [
    { id: "compare", text: "أقارن الأدلة وأحدد ما نعرفه وما نفترضه.", weights: { perception: 2, wisdom: 2 } },
    { id: "experiment", text: "أبني تجربة صغيرة تكشف أي تفسير يصمد.", weights: { innovation: 2, exploration: 2 } },
    { id: "mediate", text: "أقود حوارًا يتيح لكل صوت تعديل موقفه.", weights: { leadership: 2, protection: 2 } },
  ]},
  { id: "threshold", sceneKey: "the-threshold", text: "تفتح البوابة لحظة واحدة، لكن المسار الآمن ليس الأسرع. ما معيارك؟", choices: [
    { id: "safe", text: "أختار المسار الذي يحفظ إمكانية العودة للجميع.", weights: { protection: 3, wisdom: 1 } },
    { id: "unknown", text: "أختار المجهول، لأن المعرفة لا تبدأ من الطريق الآمن.", weights: { exploration: 3, vision: 1 } },
    { id: "adapt", text: "أدخل مع خطة تتغير مع كل إشارة جديدة.", weights: { maneuver: 3, perception: 1 } },
  ]},
];

function dbOrThrow() { return getDb().then(db => { if (!db) throw new Error("DATABASE_UNAVAILABLE"); return db; }); }
function safeResponses(value: string): string[] { try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed.filter(item => typeof item === "string") : []; } catch { return []; } }
function publicPrompt(index: number) { const prompt = prompts[index]; return { id: prompt.id, sceneKey: prompt.sceneKey, text: prompt.text, choices: prompt.choices.map(({ id, text }) => ({ id, text })) }; }
function publicResult(progress: typeof iksimAwakeningProgress.$inferSelect) {
  return progress.primaryPath && progress.secondaryPath ? {
    primaryPath: progress.primaryPath,
    secondaryPath: progress.secondaryPath,
    primaryLabel: pathLabels[progress.primaryPath as PathKey],
    secondaryLabel: pathLabels[progress.secondaryPath as PathKey],
  } : null;
}

export async function getAwakening(userId: number) {
  const db = await dbOrThrow();
  let [progress] = await db.select().from(iksimAwakeningProgress).where(eq(iksimAwakeningProgress.userId, userId)).limit(1);
  if (!progress) {
    [progress] = await db.insert(iksimAwakeningProgress).values({ userId }).returning();
  }
  return {
    status: progress.status,
    promptIndex: progress.promptIndex,
    totalPrompts: prompts.length,
    prompt: progress.status === "completed" ? null : publicPrompt(Math.min(progress.promptIndex, prompts.length - 1)),
    result: publicResult(progress),
  };
}

export async function startAwakening(userId: number) {
  const db = await dbOrThrow();
  const [existing] = await db.select().from(iksimAwakeningProgress).where(eq(iksimAwakeningProgress.userId, userId)).limit(1);
  if (existing?.status === "completed") return getAwakening(userId);
  if (!existing) await db.insert(iksimAwakeningProgress).values({ userId, status: "in_progress" });
  else await db.update(iksimAwakeningProgress).set({ status: "in_progress", updatedAt: new Date() }).where(eq(iksimAwakeningProgress.userId, userId));
  return getAwakening(userId);
}

export async function answerAwakening(userId: number, promptIndex: number, choiceId: string) {
  const db = await dbOrThrow();
  const [progress] = await db.select().from(iksimAwakeningProgress).where(eq(iksimAwakeningProgress.userId, userId)).limit(1);
  if (!progress || progress.status === "not_started") throw new Error("AWAKENING_NOT_STARTED");
  if (progress.status === "completed") return getAwakening(userId);
  if (progress.promptIndex !== promptIndex) throw new Error("AWAKENING_STALE_PROMPT");
  const prompt = prompts[promptIndex];
  if (!prompt) throw new Error("AWAKENING_COMPLETE");
  const choice = prompt.choices.find(item => item.id === choiceId);
  if (!choice) throw new Error("AWAKENING_INVALID_CHOICE");
  const responses = [...safeResponses(progress.responses), choice.id];
  const weights: Record<string, number> = progress.weights ? JSON.parse(progress.weights) : {};
  Object.entries(choice.weights).forEach(([key, value]) => { weights[key] = (weights[key] || 0) + (value || 0); });
  const nextIndex = promptIndex + 1;
  if (nextIndex < prompts.length) {
    await db.update(iksimAwakeningProgress).set({ promptIndex: nextIndex, responses: JSON.stringify(responses), weights: JSON.stringify(weights), updatedAt: new Date() }).where(and(eq(iksimAwakeningProgress.userId, userId), eq(iksimAwakeningProgress.promptIndex, promptIndex)));
    return getAwakening(userId);
  }
  const ranked = Object.entries(weights).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const primaryPath = (ranked[0]?.[0] || "exploration") as PathKey;
  const secondaryPath = (ranked[1]?.[0] || "wisdom") as PathKey;
  await db.update(iksimAwakeningProgress).set({ status: "completed", promptIndex: nextIndex, responses: JSON.stringify(responses), weights: JSON.stringify(weights), primaryPath, secondaryPath, completedAt: new Date(), updatedAt: new Date() }).where(and(eq(iksimAwakeningProgress.userId, userId), eq(iksimAwakeningProgress.promptIndex, promptIndex)));
  return getAwakening(userId);
}
