import { ArrowRight, Check, CheckCircle2, Compass, LockKeyhole, Orbit, Sparkles, Target } from "lucide-react";
import { Link, useParams } from "wouter";
import { useState } from "react";
import WorldShell from "@/components/WorldShell";
import { trpc } from "@/lib/trpc";
import type { PublicIksimUser } from "@/lib/iksimTypes";

function Loading() {
  return <div className="page-loading"><span className="spinner" /><p>جارٍ فتح تفاصيل العالم…</p></div>;
}

const missionLabels: Record<string, string> = {
  available: "متاحة",
  started: "قيد التنفيذ",
  completed: "مكتملة",
};

type Overview = {
  ready: boolean;
  paths: string[];
  worlds: Array<{ key: string; name: string; description: string; status: string }>;
  missions: Array<{ key: string; worldKey: string; title: string; description: string; objective: string; requiredPath?: string | null; status: string }>;
  discoveries: Array<{ key: string; worldKey: string; title: string; description: string }>;
};

export default function WorldDetailPage() {
  const { worldKey } = useParams<{ worldKey: string }>();
  const me = trpc.auth.me.useQuery(undefined, { retry: false });
  const overview = trpc.exploration.overview.useQuery(undefined, { enabled: Boolean(me.data) });
  const utils = trpc.useUtils();
  const [notice, setNotice] = useState<string | null>(null);
  const start = trpc.exploration.startMission.useMutation({
    onSuccess: () => { setNotice("بدأت المهمة. نفّذ الهدف ثم سجّل إنجازها."); utils.exploration.overview.invalidate(); },
    onError: error => setNotice(error.message || "تعذر بدء المهمة الآن."),
  });
  const complete = trpc.exploration.completeMission.useMutation({
    onSuccess: () => { setNotice("اكتملت المهمة وأضيف أثرها إلى سجل العالم."); utils.exploration.overview.invalidate(); },
    onError: error => setNotice(error.message || "تعذر تسجيل إنجاز المهمة."),
  });

  if (me.isLoading) return <Loading />;
  if (!me.data) return <main className="auth-required" dir="rtl"><h1>تفاصيل العالم</h1><p>سجّل الدخول لمتابعة مهامك.</p><Link className="button" href="/login">دخول المدينة</Link></main>;
  return <WorldDetailContent user={me.data} worldKey={worldKey} overview={overview.data as Overview | undefined} loading={overview.isLoading} error={overview.isError} notice={notice} setNotice={setNotice} start={start} complete={complete} />;
}

type ContentProps = {
  user: PublicIksimUser;
  worldKey?: string;
  overview?: Overview;
  loading: boolean;
  error: boolean;
  notice: string | null;
  setNotice: (value: string | null) => void;
  start: ReturnType<typeof trpc.exploration.startMission.useMutation>;
  complete: ReturnType<typeof trpc.exploration.completeMission.useMutation>;
};

function WorldDetailContent({ user, worldKey, overview, loading, error, notice, setNotice, start, complete }: ContentProps) {
  if (loading) return <WorldShell user={user} active="home"><Loading /></WorldShell>;
  if (error || !overview) return <WorldShell user={user} active="home"><div className="notice notice-error"><p>تعذر تحميل تفاصيل العالم.</p><button className="button button-secondary" type="button" onClick={() => window.location.reload()}>حاول مجدداً</button></div></WorldShell>;
  if (!overview.ready) return <WorldShell user={user} active="home"><section className="world-detail-empty"><div className="exploration-icon"><LockKeyhole size={26} /></div><span className="micro-label">المسار غير مستيقظ</span><h1>افتح بوابة الاستكشاف أولاً</h1><p>أكمل <strong>The Awakening Trial</strong> حتى تظهر مهام العالم المناسبة لمسارك.</p><Link href="/awakening" className="button">ابدأ اختبار الاستيقاظ <ArrowRight size={17} /></Link></section></WorldShell>;

  const world = overview.worlds.find(item => item.key === worldKey);
  if (!world) return <WorldShell user={user} active="home"><section className="world-detail-empty"><div className="exploration-icon"><Compass size={26} /></div><span className="micro-label">العالم غير موجود</span><h1>لم نعثر على هذه البوابة</h1><p>اختر عالماً من خريطة العوالم للمتابعة.</p><Link href="/world-map" className="button">العودة إلى الخريطة <ArrowRight size={17} /></Link></section></WorldShell>;

  const missions = overview.missions.filter(mission => mission.worldKey === world.key);
  const discoveries = overview.discoveries.filter(discovery => discovery.worldKey === world.key);
  const completedCount = missions.filter(mission => mission.status === "completed").length;
  const progress = missions.length ? Math.round((completedCount / missions.length) * 100) : 0;
  const activeMutation = start.isPending || complete.isPending;

  return <WorldShell user={user} active="home"><main className="world-detail-page">
    <Link href="/world-map" className="awakening-back"><ArrowRight size={16} /> العودة إلى خريطة العوالم</Link>
    <header className="world-detail-hero"><div><span className="eyebrow"><span className="eyebrow-dot" /> World Detail · تفاصيل العالم</span><h1>{world.name}</h1><p>{world.description}</p></div><div className="world-detail-orb" aria-hidden="true"><Orbit size={31} /><small>{world.status === "open" ? "عالم مفتوح" : "قيد الاكتشاف"}</small></div></header>
    <section className="world-detail-stats" aria-label="ملخص العالم"><div><span>المهام</span><strong>{missions.length}</strong></div><div><span>المكتملة</span><strong>{completedCount}</strong></div><div><span>التقدم</span><strong>{progress}%</strong></div><div><span>الاكتشافات</span><strong>{discoveries.length}</strong></div></section>
    {notice && <div className="world-detail-notice" role="status" aria-live="polite"><Sparkles size={16} /><span>{notice}</span><button type="button" aria-label="إغلاق الإشعار" onClick={() => setNotice(null)}>×</button></div>}
    <section className="world-detail-section"><div className="section-heading"><div><span className="micro-label">الخطوة التالية</span><h2>مهام هذا العالم</h2></div><Target size={22} /></div>{missions.length === 0 ? <div className="world-detail-no-missions"><Compass size={21} /><p>لا توجد مهام مرتبطة بهذا العالم لمسارك الحالي بعد.</p></div> : <div className="world-detail-missions">{missions.map(mission => <article className={`world-detail-mission mission-${mission.status}`} key={mission.key}><div className="world-detail-mission-top"><span className="mission-state">{missionLabels[mission.status] ?? "متاحة"}</span>{mission.status === "completed" ? <CheckCircle2 size={18} /> : <Sparkles size={18} />}</div><h3>{mission.title}</h3><p>{mission.description}</p><div className="world-detail-objective"><span>الهدف</span><strong>{mission.objective}</strong></div>{mission.requiredPath && <small className="world-detail-path">مسار مؤهل: {mission.requiredPath}</small>}{mission.status === "available" && <button className="button button-small" type="button" disabled={activeMutation} onClick={() => start.mutate({ missionKey: mission.key })}>ابدأ المهمة <ArrowRight size={15} /></button>}{mission.status === "started" && <button className="button button-small" type="button" disabled={activeMutation} onClick={() => complete.mutate({ missionKey: mission.key, evidence: ["تم تنفيذ الهدف داخل رحلة العالم"] })}>{complete.isPending ? "جارٍ التسجيل…" : "سجّل الإنجاز"} <Check size={15} /></button>}{mission.status === "completed" && <span className="completed-note"><Check size={15} /> أُضيف أثرها إلى سجل العالم</span>}</article>)}</div>}</section>
    <section className="world-detail-section world-detail-discoveries"><div className="section-heading"><div><span className="micro-label">ما تم كشفه</span><h2>آثار العالم</h2></div><span className="discovery-count">{discoveries.length}</span></div>{discoveries.length === 0 ? <div className="world-detail-no-missions"><Sparkles size={21} /><p>أكمل مهام هذا العالم حتى تظهر الاكتشافات المرتبطة به هنا.</p></div> : <div className="world-detail-discovery-list">{discoveries.map(discovery => <article key={discovery.key}><span><Sparkles size={16} /></span><div><h3>{discovery.title}</h3><p>{discovery.description}</p></div></article>)}</div>}</section>
  </main></WorldShell>;
}
