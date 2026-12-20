import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.52.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const db = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://iksim.pages.dev",
  "Access-Control-Allow-Credentials": "true",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, cookie",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Vary": "Origin",
};

const SESSION_COOKIE = "iksim_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const ACTIVATION_REWARD = 100;

type User = {
  id: number;
  email: string;
  username: string;
  iksimId: string;
  passwordHash: string;
  role: "user" | "admin";
  createdAt: string;
  updatedAt: string;
  lastSignedIn: string | null;
};

type SessionContext = { user: User | null; token: string | null };
class ApiError extends Error {
  constructor(public code: string, message: string, public httpStatus = 400) { super(message); }
}

function jsonHeaders(extra: Record<string, string> = {}) {
  return { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", ...extra };
}
function json(data: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), { status, headers: jsonHeaders(extra) });
}
function nowIso() { return new Date().toISOString(); }
function toNumber(value: unknown) { const n = Number(value); return Number.isFinite(n) ? n : 0; }
function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string") return fallback;
  try { return JSON.parse(value) as T; } catch { return fallback; }
}
function randomBytes(length: number) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}
function bytesToBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
function base64UrlToBytes(value: string) {
  const padded = value.replaceAll("-", "+").replaceAll("_", "/") + "===".slice((value.length + 3) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}
async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}
async function derivePassword(password: string, salt: Uint8Array, iterations = 100_000) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, key, 256);
  return new Uint8Array(bits);
}
async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const derived = await derivePassword(password, salt);
  return `pbkdf2$100000$${bytesToBase64Url(salt)}$${bytesToBase64Url(derived)}`;
}
function equalBytes(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
async function verifyPassword(password: string, encoded: string | null | undefined) {
  if (!encoded) return false;
  const parts = encoded.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
  const iterations = Number(parts[1]);
  if (!Number.isSafeInteger(iterations) || iterations < 50_000 || iterations > 500_000) return false;
  const derived = await derivePassword(password, base64UrlToBytes(parts[2]), iterations);
  return equalBytes(derived, base64UrlToBytes(parts[3]));
}
function cookieValue(cookieHeader: string | null, name: string) {
  for (const part of (cookieHeader ?? "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}
function sessionCookie(token: string, maxAge = SESSION_TTL_MS / 1000) {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Max-Age=${Math.max(0, Math.floor(maxAge))}; Path=/; HttpOnly; Secure; SameSite=None`;
}
function publicUser(user: User) {
  return { id: user.id, email: user.email, username: user.username, iksimId: user.iksimId, role: user.role, createdAt: user.createdAt };
}
function newIksimId() { return `IK-${bytesToBase64Url(randomBytes(6)).replaceAll("-", "X").replaceAll("_", "Y").toUpperCase()}`.slice(0, 15); }

async function getUserById(userId: number): Promise<User | null> {
  const { data, error } = await db.from("iksim_users").select("*").eq("id", userId).maybeSingle();
  if (error) throw error;
  return data as User | null;
}
async function sessionContext(req: Request): Promise<SessionContext> {
  const token = cookieValue(req.headers.get("cookie"), SESSION_COOKIE);
  if (!token || token.length < 32) return { user: null, token: null };
  const tokenHash = await sha256Hex(token);
  const { data, error } = await db.from("iksim_auth_sessions").select("userId,expiresAt,revokedAt").eq("tokenHash", tokenHash).maybeSingle();
  if (error || !data || data.revokedAt || new Date(data.expiresAt).getTime() <= Date.now()) return { user: null, token };
  return { user: await getUserById(toNumber(data.userId)), token };
}
function requireUser(ctx: SessionContext) {
  if (!ctx.user) throw new ApiError("UNAUTHORIZED", "يلزم تسجيل الدخول.", 401);
  return ctx.user;
}
async function audit(userId: number | null, action: string, outcome: "success" | "failure", metadata: Record<string, unknown> = {}) {
  await db.from("iksim_audit_logs").insert({ actorUserId: userId, subjectUserId: userId, action, outcome, metadata: Object.keys(metadata).length ? JSON.stringify(metadata) : null });
}

const pathLabels: Record<string, string> = {
  wisdom: "الحكمة", innovation: "الابتكار", leadership: "القيادة", exploration: "الاستكشاف",
  perception: "الإدراك", maneuver: "المناورة", protection: "الحماية", vision: "الرؤية",
};
type Choice = { id: string; text: string; weights: Record<string, number> };
type Prompt = { id: string; sceneKey: string; text: string; choices: Choice[] };
const prompts: Prompt[] = [
  { id: "signal", sceneKey: "the-signal", text: "تصل إشارة ضعيفة من بوابة لم تُفتح منذ أجيال. ماذا تفعل أولًا؟", choices: [
    { id: "observe", text: "أفحص آثارها وأبحث عن النمط قبل الاقتراب.", weights: { perception: 3, wisdom: 1 } },
    { id: "enter", text: "أقترب وأعبر قبل أن تنطفئ الإشارة.", weights: { exploration: 3, maneuver: 1 } },
    { id: "gather", text: "أجمع من حولي وأضع خطة مشتركة.", weights: { leadership: 3, protection: 1 } },
  ] },
  { id: "bridge", sceneKey: "the-bridge", text: "ينهار جسر المعرفة، ولا يكفي الوقت لإنقاذ كل السجلات. أي أثر تحمي؟", choices: [
    { id: "future", text: "أحمي السجل الذي قد يساعد أجيالًا لم تولد بعد.", weights: { vision: 3, protection: 1 } },
    { id: "tools", text: "أعيد تركيب أدوات متاحة لصنع حل ثالث.", weights: { innovation: 3, maneuver: 1 } },
    { id: "meaning", text: "أختار السجل الذي يفسر سبب الانهيار وعواقبه.", weights: { wisdom: 3, perception: 1 } },
  ] },
  { id: "voices", sceneKey: "the-voices", text: "تختلف ثلاثة أصوات حول معنى الرمز نفسه. كيف تختبره؟", choices: [
    { id: "compare", text: "أقارن الأدلة وأحدد ما نعرفه وما نفترضه.", weights: { perception: 2, wisdom: 2 } },
    { id: "experiment", text: "أبني تجربة صغيرة تكشف أي تفسير يصمد.", weights: { innovation: 2, exploration: 2 } },
    { id: "mediate", text: "أقود حوارًا يتيح لكل صوت تعديل موقفه.", weights: { leadership: 2, protection: 2 } },
  ] },
  { id: "threshold", sceneKey: "the-threshold", text: "تفتح البوابة لحظة واحدة، لكن المسار الآمن ليس الأسرع. ما معيارك؟", choices: [
    { id: "safe", text: "أختار المسار الذي يحفظ إمكانية العودة للجميع.", weights: { protection: 3, wisdom: 1 } },
    { id: "unknown", text: "أختار المجهول، لأن المعرفة لا تبدأ من الطريق الآمن.", weights: { exploration: 3, vision: 1 } },
    { id: "adapt", text: "أدخل مع خطة تتغير مع كل إشارة جديدة.", weights: { maneuver: 3, perception: 1 } },
  ] },
];
function publicPrompt(index: number) {
  const prompt = prompts[index];
  return { id: prompt.id, sceneKey: prompt.sceneKey, text: prompt.text, choices: prompt.choices.map(({ id, text }) => ({ id, text })) };
}
async function awakening(userId: number) {
  let { data, error } = await db.from("iksim_awakening_progress").select("*").eq("userId", userId).maybeSingle();
  if (error) throw error;
  if (!data) {
    const inserted = await db.from("iksim_awakening_progress").insert({ userId }).select("*").single();
    if (inserted.error) throw inserted.error;
    data = inserted.data;
  }
  const result = data.primaryPath && data.secondaryPath ? { primaryPath: data.primaryPath, secondaryPath: data.secondaryPath, primaryLabel: pathLabels[data.primaryPath] ?? data.primaryPath, secondaryLabel: pathLabels[data.secondaryPath] ?? data.secondaryPath } : null;
  return { status: data.status, promptIndex: data.promptIndex, totalPrompts: prompts.length, prompt: data.status === "completed" ? null : publicPrompt(Math.min(data.promptIndex, prompts.length - 1)), result };
}
async function startAwakening(userId: number) {
  const { data } = await db.from("iksim_awakening_progress").select("status").eq("userId", userId).maybeSingle();
  if (data?.status === "completed") return awakening(userId);
  const result = data ? await db.from("iksim_awakening_progress").update({ status: "in_progress", updatedAt: nowIso() }).eq("userId", userId) : await db.from("iksim_awakening_progress").insert({ userId, status: "in_progress" });
  if (result.error) throw result.error;
  return awakening(userId);
}
async function answerAwakening(userId: number, promptIndex: number, choiceId: string) {
  const { data, error } = await db.from("iksim_awakening_progress").select("*").eq("userId", userId).maybeSingle();
  if (error) throw error;
  if (!data || data.status === "not_started") throw new ApiError("PRECONDITION_FAILED", "ابدأ الاختبار أولًا.", 412);
  if (data.status === "completed") return awakening(userId);
  if (toNumber(data.promptIndex) !== promptIndex) throw new ApiError("CONFLICT", "هذه الإجابة لم تعد صالحة. حدّث الاختبار وحاول مجددًا.", 409);
  const prompt = prompts[promptIndex];
  const choice = prompt?.choices.find(item => item.id === choiceId);
  if (!choice) throw new ApiError("BAD_REQUEST", "الإجابة غير صالحة.", 400);
  const responses = [...parseJson<string[]>(data.responses, []), choice.id];
  const weights = parseJson<Record<string, number>>(data.weights, {});
  for (const [key, value] of Object.entries(choice.weights)) weights[key] = (weights[key] ?? 0) + value;
  const nextIndex = promptIndex + 1;
  const patch: Record<string, unknown> = { promptIndex: nextIndex, responses: JSON.stringify(responses), weights: JSON.stringify(weights), updatedAt: nowIso() };
  if (nextIndex >= prompts.length) {
    const ranked = Object.entries(weights).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    patch.status = "completed";
    patch.primaryPath = ranked[0]?.[0] ?? "exploration";
    patch.secondaryPath = ranked[1]?.[0] ?? "wisdom";
    patch.completedAt = nowIso();
  }
  const updated = await db.from("iksim_awakening_progress").update(patch).eq("userId", userId).eq("promptIndex", promptIndex);
  if (updated.error) throw updated.error;
  return awakening(userId);
}

const missionDiscovery: Record<string, string> = { "recover-first-record": "fragmented-seal", "measure-the-bridge": "bridge-echo", "open-a-new-route": "unmapped-light", "rebuild-the-tool": "impossible-tool" };
async function awakeningPaths(userId: number) {
  const { data } = await db.from("iksim_awakening_progress").select("status,primaryPath,secondaryPath").eq("userId", userId).maybeSingle();
  if (!data || data.status !== "completed" || !data.primaryPath) throw new ApiError("PRECONDITION_FAILED", "أكمل اختبار الاستيقاظ أولًا.", 412);
  return { data, paths: [data.primaryPath, data.secondaryPath].filter(Boolean).map(path => pathLabels[path] ?? path) };
}
async function explorationOverview(userId: number) {
  let pathData;
  try { pathData = await awakeningPaths(userId); } catch (error) { if (error instanceof ApiError && error.code === "PRECONDITION_FAILED") return { ready: false, paths: [], worlds: [], missions: [], discoveries: [] }; throw error; }
  const [worlds, missions, progress, discoveries, userDiscoveries] = await Promise.all([
    db.from("iksim_worlds").select("key,name,description,status"),
    db.from("iksim_missions").select("key,worldKey,title,description,objective,requiredPath"),
    db.from("iksim_mission_progress").select("missionKey,status").eq("userId", userId),
    db.from("iksim_discoveries").select("key,worldKey,title,description,requiredPath"),
    db.from("iksim_user_discoveries").select("discoveryKey").eq("userId", userId),
  ]);
  for (const result of [worlds, missions, progress, discoveries, userDiscoveries]) if (result.error) throw result.error;
  const progressByKey = new Map((progress.data ?? []).map(item => [item.missionKey, item]));
  const discovered = new Set((userDiscoveries.data ?? []).map(item => item.discoveryKey));
  return {
    ready: true, paths: pathData.paths,
    worlds: (worlds.data ?? []).map(world => ({ key: world.key, name: world.name, description: world.description, status: world.status })),
    missions: (missions.data ?? []).filter(mission => !mission.requiredPath || pathData.paths.includes(pathLabels[mission.requiredPath] ?? mission.requiredPath)).map(mission => ({ ...mission, status: progressByKey.get(mission.key)?.status ?? "available" })),
    discoveries: (discoveries.data ?? []).filter(item => discovered.has(item.key)).map(item => ({ key: item.key, worldKey: item.worldKey, title: item.title, description: item.description })),
    discoveryCount: userDiscoveries.data?.length ?? 0,
  };
}
async function startMission(userId: number, missionKey: string) {
  const { paths } = await awakeningPaths(userId);
  const { data: mission } = await db.from("iksim_missions").select("*").eq("key", missionKey).maybeSingle();
  if (!mission || (mission.requiredPath && !paths.includes(pathLabels[mission.requiredPath] ?? mission.requiredPath))) throw new ApiError("FORBIDDEN", "هذه المهمة لا تستجيب لمسارك الحالي.", 403);
  const { data: existing } = await db.from("iksim_mission_progress").select("*").eq("userId", userId).eq("missionKey", missionKey).maybeSingle();
  if (existing?.status === "completed") return { status: "completed" };
  const result = existing ? await db.from("iksim_mission_progress").update({ status: "started", startedAt: existing.startedAt ?? nowIso(), updatedAt: nowIso() }).eq("id", existing.id) : await db.from("iksim_mission_progress").insert({ userId, missionKey, status: "started", startedAt: nowIso() });
  if (result.error) throw result.error;
  return { status: "started" };
}
async function completeMission(userId: number, missionKey: string, evidence: string[]) {
  const { paths } = await awakeningPaths(userId);
  const { data: mission } = await db.from("iksim_missions").select("*").eq("key", missionKey).maybeSingle();
  if (!mission || (mission.requiredPath && !paths.includes(pathLabels[mission.requiredPath] ?? mission.requiredPath))) throw new ApiError("FORBIDDEN", "هذه المهمة لا تستجيب لمسارك الحالي.", 403);
  const { data: progress } = await db.from("iksim_mission_progress").select("*").eq("userId", userId).eq("missionKey", missionKey).maybeSingle();
  if (!progress || progress.status !== "started") throw new ApiError("PRECONDITION_FAILED", "ابدأ المهمة قبل تسجيل إنجازها.", 412);
  const discoveryKey = missionDiscovery[missionKey];
  const updated = await db.from("iksim_mission_progress").update({ status: "completed", evidence: JSON.stringify(evidence.slice(0, 5)), completedAt: nowIso(), updatedAt: nowIso() }).eq("id", progress.id).eq("status", "started");
  if (updated.error) throw updated.error;
  if (discoveryKey) await db.from("iksim_user_discoveries").upsert({ userId, discoveryKey, interpretation: null }, { onConflict: "userId,discoveryKey", ignoreDuplicates: true });
  return { status: "completed", discoveryKey: discoveryKey ?? null };
}
async function discoverNext(userId: number) {
  const { paths } = await awakeningPaths(userId);
  const [all, owned, completed] = await Promise.all([
    db.from("iksim_discoveries").select("key,worldKey,title,description,requiredPath"),
    db.from("iksim_user_discoveries").select("discoveryKey").eq("userId", userId),
    db.from("iksim_mission_progress").select("missionKey").eq("userId", userId).eq("status", "completed"),
  ]);
  for (const result of [all, owned, completed]) if (result.error) throw result.error;
  const ownedKeys = new Set((owned.data ?? []).map(item => item.discoveryKey));
  const completedKeys = new Set((completed.data ?? []).map(item => missionDiscovery[item.missionKey]).filter(Boolean));
  const next = (all.data ?? []).find(item => completedKeys.has(item.key) && !ownedKeys.has(item.key) && (!item.requiredPath || paths.includes(pathLabels[item.requiredPath] ?? item.requiredPath)));
  if (!next) throw new ApiError("NOT_FOUND", "لا يوجد اكتشاف جديد متاح لمسارك الآن.", 404);
  const inserted = await db.from("iksim_user_discoveries").insert({ userId, discoveryKey: next.key, interpretation: null }).select("*").maybeSingle();
  if (inserted.error || !inserted.data) throw new ApiError("CONFLICT", "الاكتشاف موجود مسبقًا.", 409);
  return { key: next.key, title: next.title, description: next.description, worldKey: next.worldKey };
}

const worldDefinitions = [
  { id: "logic-mathematics", nameAr: "منطق ورياضيات", tier: "tier1", x: .18, y: .25, unlockHintAr: "أكمل اختبار الاستيقاظ لفتح البوابة." },
  { id: "culture-history", nameAr: "ثقافة وتاريخ", tier: "tier1", x: .38, y: .43, unlockHintAr: "أكمل اختبار الاستيقاظ لفتح البوابة." },
  { id: "memory-archives", nameAr: "أرشيف الذاكرة", tier: "tier1", x: .62, y: .22, unlockHintAr: "أكمل مهمة من مسارك الأساسي." },
  { id: "signal-gardens", nameAr: "حدائق الإشارة", tier: "tier1", x: .82, y: .42, unlockHintAr: "أكمل مهمة من مسارك الأساسي." },
  { id: "craft-frontier", nameAr: "حدود الصنعة", tier: "tier2", x: .16, y: .73, unlockHintAr: "أكمل مهمتين لفتح المستوى الثاني." },
  { id: "mirror-sea", nameAr: "بحر المرايا", tier: "tier2", x: .39, y: .86, unlockHintAr: "افتح اكتشافًا من المستوى الأول." },
  { id: "silent-citadel", nameAr: "القلعة الصامتة", tier: "tier2", x: .66, y: .70, unlockHintAr: "افتح اكتشافين من العالم." },
  { id: "iksim-core", nameAr: "نواة إقسم", tier: "tier2", x: .86, y: .86, unlockHintAr: "ستفتح النواة في مرحلة لاحقة من الرحلة." },
];
async function worldMap(userId: number) {
  const [user, awakeningData, missions, progress, completedMissions] = await Promise.all([
    db.from("iksim_users").select("iksimId").eq("id", userId).maybeSingle(),
    db.from("iksim_awakening_progress").select("status").eq("userId", userId).maybeSingle(),
    db.from("iksim_missions").select("worldKey,key"),
    db.from("iksim_world_node_progress").select("nodeId").eq("userId", userId),
    db.from("iksim_mission_progress").select("missionKey").eq("userId", userId).eq("status", "completed"),
  ]);
  if (user.error) throw user.error;
  const countByWorld = new Map<string, number>();
  for (const mission of missions.data ?? []) countByWorld.set(mission.worldKey, (countByWorld.get(mission.worldKey) ?? 0) + 1);
  const completedNodes = new Set((progress.data ?? []).map(item => item.nodeId));
  const completedMissionCount = completedMissions.data?.length ?? 0;
  const ready = awakeningData.data?.status === "completed";
  return { iksimId: user.data?.iksimId ?? "", rtl: true, muted: false, worlds: worldDefinitions.map(world => ({ ...world, unlocked: ready && (world.tier === "tier1" || completedMissionCount >= 2) && world.id !== "iksim-core", questCount: countByWorld.get(world.id) ?? 0, completedQuests: world.id === "logic-mathematics" ? completedMissionCount : 0, completed: completedNodes.has(world.id) })), selectedWorldId: null };
}
async function completeNode(userId: number, nodeId: string) {
  const state = await worldMap(userId);
  const node = state.worlds.find(item => item.id === nodeId);
  if (!node) throw new ApiError("NOT_FOUND", "العقدة غير موجودة.", 404);
  if (!node.unlocked) throw new ApiError("FORBIDDEN", "هذه البوابة مغلقة حاليًا.", 403);
  const result = await db.from("iksim_world_node_progress").upsert({ userId, nodeId, status: "completed" }, { onConflict: "userId,nodeId", ignoreDuplicates: true });
  if (result.error) throw result.error;
  return { nodeId, completed: true, alreadyCompleted: Boolean(node.completed) };
}

async function register(input: Record<string, unknown>) {
  const email = String(input.email ?? "").trim().toLowerCase();
  const username = String(input.username ?? "").trim().toLowerCase();
  const password = String(input.password ?? "");
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 320) throw new ApiError("BAD_REQUEST", "البريد الإلكتروني غير صالح.");
  if (!/^[a-z0-9_]{3,20}$/.test(username)) throw new ApiError("BAD_REQUEST", "استخدم 3 إلى 20 حرفًا إنجليزيًا صغيرًا أو رقمًا أو _.");
  if (password.length < 12 || password.length > 128) throw new ApiError("BAD_REQUEST", "كلمة المرور يجب ألا تقل عن 12 خانة.");
  const passwordHash = await hashPassword(password);
  const inserted = await db.from("iksim_users").insert({ email, username, iksimId: newIksimId(), passwordHash, role: "user" }).select("*").single();
  if (inserted.error) {
    if (inserted.error.code === "23505") throw new ApiError("CONFLICT", "البريد أو اسم المستخدم مستخدم بالفعل.", 409);
    throw inserted.error;
  }
  const user = inserted.data as User;
  await db.from("iksim_user_profiles").insert({ userId: user.id, displayName: username, tier: "wanderer" });
  const wallet = await db.from("iksim_wallets").insert({ userId: user.id, currency: "IU", balance: ACTIVATION_REWARD, totalEarned: ACTIVATION_REWARD, totalSpent: 0, pendingRewards: 0 }).select("id").single();
  if (wallet.error) throw wallet.error;
  await db.from("iksim_transactions").insert({ userId: user.id, walletId: wallet.data.id, kind: "activation_reward", direction: "credit", amount: ACTIVATION_REWARD, currency: "IU", idempotencyKey: `activation:${user.id}`, description: "مكافأة تفعيل الحساب" });
  await audit(user.id, "account.registered", "success", { tier: "wanderer" });
  return user;
}
async function login(input: Record<string, unknown>) {
  const email = String(input.email ?? "").trim().toLowerCase();
  const password = String(input.password ?? "");
  const result = await db.from("iksim_users").select("*").eq("email", email).maybeSingle();
  if (result.error) throw result.error;
  if (!result.data || !(await verifyPassword(password, result.data.passwordHash))) {
    await audit(null, "auth.login", "failure", { reason: "invalid_credentials" });
    throw new ApiError("UNAUTHORIZED", "بيانات الدخول غير صحيحة.", 401);
  }
  const user = result.data as User;
  const signedIn = nowIso();
  await db.from("iksim_users").update({ lastSignedIn: signedIn, updatedAt: signedIn }).eq("id", user.id);
  await audit(user.id, "auth.login", "success");
  return { ...user, lastSignedIn: signedIn } as User;
}
async function createSession(userId: number) {
  const token = bytesToBase64Url(randomBytes(32));
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  const result = await db.from("iksim_auth_sessions").insert({ userId, tokenHash: await sha256Hex(token), expiresAt });
  if (result.error) throw result.error;
  return { token, expiresAt };
}
async function dashboard(userId: number) {
  const [profile, wallet, user] = await Promise.all([
    db.from("iksim_user_profiles").select("*").eq("userId", userId).maybeSingle(),
    db.from("iksim_wallets").select("*").eq("userId", userId).maybeSingle(),
    db.from("iksim_users").select("username,iksimId,createdAt").eq("id", userId).maybeSingle(),
  ]);
  return { profile: profile.data, wallet: { ...wallet.data, balance: toNumber(wallet.data?.balance), totalEarned: toNumber(wallet.data?.totalEarned), totalSpent: toNumber(wallet.data?.totalSpent), pendingRewards: toNumber(wallet.data?.pendingRewards) }, user: user.data };
}
async function profile(userId: number) {
  const [profile, user] = await Promise.all([db.from("iksim_user_profiles").select("*").eq("userId", userId).maybeSingle(), db.from("iksim_users").select("email,username,iksimId,createdAt").eq("id", userId).maybeSingle()]);
  return { ...user.data, ...profile.data };
}
async function wallet(userId: number) {
  const result = await db.from("iksim_wallets").select("*").eq("userId", userId).maybeSingle();
  if (result.error) throw result.error;
  return { ...result.data, balance: toNumber(result.data?.balance), totalEarned: toNumber(result.data?.totalEarned), totalSpent: toNumber(result.data?.totalSpent), pendingRewards: toNumber(result.data?.pendingRewards) };
}
async function transactions(userId: number, limit = 100) {
  const result = await db.from("iksim_transactions").select("id,kind,direction,amount,currency,description,createdAt").eq("userId", userId).order("createdAt", { ascending: false }).limit(Math.min(Math.max(limit, 1), 100));
  if (result.error) throw result.error;
  return (result.data ?? []).map(item => ({ ...item, amount: toNumber(item.amount) }));
}

function inputFor(req: Request) {
  const url = new URL(req.url);
  const unwrap = (value: unknown) => {
    const item = (value && typeof value === "object" && "0" in value) ? (value as Record<string, unknown>)["0"] : value;
    return item && typeof item === "object" && "json" in item ? (item as { json: unknown }).json : item ?? {};
  };
  if (req.method === "GET") {
    const raw = url.searchParams.get("input");
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return unwrap(parsed);
  }
  return req.json().then(body => unwrap(body));
}
function procedureName(req: Request) {
  const url = new URL(req.url);
  const parts = url.pathname.split("/").filter(Boolean);
  return parts.at(-1) ?? "";
}
async function execute(procedure: string, input: Record<string, unknown>, ctx: SessionContext) {
  switch (procedure) {
    case "auth.me": return ctx.user ? publicUser(ctx.user) : null;
    case "auth.register": { const user = await register(input); const session = await createSession(user.id); return { value: { user: publicUser(user) }, cookie: sessionCookie(session.token) }; }
    case "auth.login": { const user = await login(input); const session = await createSession(user.id); return { value: { user: publicUser(user) }, cookie: sessionCookie(session.token) }; }
    case "auth.logout": {
      if (ctx.token) await db.from("iksim_auth_sessions").update({ revokedAt: nowIso() }).eq("tokenHash", await sha256Hex(ctx.token));
      return { value: { success: true }, cookie: `${SESSION_COOKIE}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=None` };
    }
    case "home.get": return dashboard(requireUser(ctx).id);
    case "profile.me": return profile(requireUser(ctx).id);
    case "wallet.me": return wallet(requireUser(ctx).id);
    case "wallet.overview": return wallet(requireUser(ctx).id);
    case "wallet.transactions": return transactions(requireUser(ctx).id, toNumber(input?.limit ?? 100));
    case "awakening.get": return awakening(requireUser(ctx).id);
    case "awakening.start": return startAwakening(requireUser(ctx).id);
    case "awakening.answer": return answerAwakening(requireUser(ctx).id, toNumber(input.promptIndex), String(input.choiceId ?? ""));
    case "exploration.overview": return explorationOverview(requireUser(ctx).id);
    case "exploration.startMission": return startMission(requireUser(ctx).id, String(input.missionKey ?? ""));
    case "exploration.completeMission": return completeMission(requireUser(ctx).id, String(input.missionKey ?? ""), Array.isArray(input.evidence) ? input.evidence.map(String) : []);
    case "exploration.discover": return discoverNext(requireUser(ctx).id);
    case "world.getMapState": return worldMap(requireUser(ctx).id);
    case "world.completeNode": return completeNode(requireUser(ctx).id, String(input.nodeId ?? ""));
    default: throw new ApiError("NOT_FOUND", `الإجراء غير موجود: ${procedure}`, 404);
  }
}
function trpcSuccess(value: unknown) { return { result: { data: { json: value } } }; }
function trpcError(error: unknown, procedure: string) {
  const apiError = error instanceof ApiError ? error : new ApiError("INTERNAL_SERVER_ERROR", "تعذر تنفيذ الطلب الآن.", 500);
  return { error: { json: { message: apiError.message, code: -32603, data: { code: apiError.code, httpStatus: apiError.httpStatus, path: procedure } } } };
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  try {
    const procedure = procedureName(req);
    const input = await inputFor(req);
    const ctx = await sessionContext(req);
    const result = await execute(procedure, input, ctx);
    const cookie = (result as { cookie?: string } | null)?.cookie;
    const value = (result as { value?: unknown } | null)?.value ?? result;
    return json([trpcSuccess(value)], 200, cookie ? { "Set-Cookie": cookie } : {});
  } catch (error) {
    const procedure = procedureName(req);
    const status = error instanceof ApiError ? error.httpStatus : 500;
    console.error(`[IKSIM] ${procedure}`, error instanceof Error ? error.message : "unknown_error");
    return json([trpcError(error, procedure)], status);
  }
});
