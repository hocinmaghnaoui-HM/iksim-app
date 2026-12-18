import { Compass, LockKeyhole, Orbit, Sparkles, Target, Check, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import WorldShell from "@/components/WorldShell";
import { trpc } from "@/lib/trpc";
import type { PublicIksimUser } from "@/lib/iksimTypes";

function Loading() { return <div className="page-loading"><span className="spinner" /><p>جارٍ قراءة خريطة العالم…</p></div>; }

export default function ExplorationPage() {
  const me = trpc.auth.me.useQuery(undefined, { retry: false });
  const overview = trpc.exploration.overview.useQuery(undefined, { enabled: Boolean(me.data) });
  const utils = trpc.useUtils();
  const start = trpc.exploration.startMission.useMutation({ onSuccess: () => utils.exploration.overview.invalidate() });
  const complete = trpc.exploration.completeMission.useMutation({ onSuccess: () => utils.exploration.overview.invalidate() });
  const discover = trpc.exploration.discover.useMutation({ onSuccess: () => utils.exploration.overview.invalidate() });

  if (me.isLoading) return <Loading />;
  if (!me.data) return <main className="auth-required" dir="rtl"><h1>بوابة الاستكشاف</h1><p>سجّل الدخول لمتابعة مسارك.</p><Link className="button" href="/login">دخول المدينة</Link></main>;
  return <ExplorationContent user={me.data} overview={overview.data} loading={overview.isLoading} error={overview.isError} start={start} complete={complete} discover={discover} />;
}

type Props = { user: PublicIksimUser; overview?: any; loading: boolean; error: boolean; start: ReturnType<typeof trpc.exploration.startMission.useMutation>; complete: ReturnType<typeof trpc.exploration.completeMission.useMutation>; discover: ReturnType<typeof trpc.exploration.discover.useMutation> };
function ExplorationContent({ user, overview, loading, error, start, complete, discover }: Props) {
  if (loading) return <WorldShell user={user} active="home"><Loading /></WorldShell>;
  if (error) return <WorldShell user={user} active="home"><div className="notice notice-error"><p>تعذر تحميل خريطة الاستكشاف.</p><button className="button button-secondary" onClick={() => window.location.reload()}>حاول مجددًا</button></div></WorldShell>;
  if (!overview?.ready) return <WorldShell user={user} active="home"><section className="exploration-empty"><div className="exploration-icon"><LockKeyhole size={26} /></div><span className="micro-label">البوابة الأولى</span><h1>المسار لم يستيقظ بعد</h1><p>أكمل <strong>The Awakening Trial</strong> حتى تتشكل المهام المناسبة لطريقتك في رؤية العالم.</p><Link href="/awakening" className="button">ابدأ اختبار الاستيقاظ <ArrowRight size={17} /></Link></section></WorldShell>;
  return <WorldShell user={user} active="home"><main className="exploration-page">
    <header className="exploration-hero"><div><span className="eyebrow"><span className="eyebrow-dot" /> خريطة الرحلة</span><h1>المهام والاكتشاف</h1><p>كل إنجاز يفتح أثرًا جديدًا، دون أن يغيّر رصيدك أو يمنح IU تلقائيًا.</p></div><div className="path-orb"><Orbit size={28} /><small>مسارك المستيقظ</small><strong>{overview.paths.join(" · ")}</strong></div></header>
    <section className="exploration-section"><div className="section-heading"><div><span className="micro-label">العوالم المتاحة</span><h2>بواباتك الحالية</h2></div><Compass size={22} /></div><div className="world-card-grid">{overview.worlds.map((world: any) => <article className="world-card" key={world.key}><span className="world-status">{world.status === "open" ? "مفتوح" : "قيد الاكتشاف"}</span><h3>{world.name}</h3><p>{world.description}</p><small>{overview.missions.filter((mission: any) => mission.worldKey === world.key).length} مهام مرتبطة بمسارك</small></article>)}</div></section>
    <section className="exploration-section"><div className="section-heading"><div><span className="micro-label">الخطوة التالية</span><h2>مهامك المؤهلة</h2></div><Target size={22} /></div><div className="mission-card-grid">{overview.missions.map((mission: any) => <article className={`exploration-mission mission-${mission.status}`} key={mission.key}><div className="mission-card-top"><span className="mission-state">{mission.status === "completed" ? "مكتملة" : mission.status === "started" ? "قيد التنفيذ" : "متاحة"}</span><Sparkles size={18} /></div><h3>{mission.title}</h3><p>{mission.description}</p><div className="mission-objective"><span>الهدف</span><strong>{mission.objective}</strong></div>{mission.status === "available" && <button className="button button-small" disabled={start.isPending} onClick={() => start.mutate({ missionKey: mission.key })}>ابدأ المهمة</button>}{mission.status === "started" && <button className="button button-small" disabled={complete.isPending} onClick={() => complete.mutate({ missionKey: mission.key, evidence: ["تم تنفيذ الهدف داخل رحلة الاستكشاف"] })}>سجّل الإنجاز <Check size={15} /></button>}{mission.status === "completed" && <span className="completed-note"><Check size={15} /> أُضيف أثرها إلى سجل العالم</span>}</article>)}</div></section>
    <section className="exploration-section discovery-section"><div className="section-heading"><div><span className="micro-label">سجل العالم</span><h2>الاكتشافات</h2></div><span className="discovery-count">{overview.discoveryCount ?? overview.discoveries.length}</span></div>{overview.discoveries.length === 0 ? <p className="muted-copy">لا توجد اكتشافات محفوظة بعد. أكمل مهمة مؤهلة لفتح أول أثر.</p> : <div className="discovery-list">{overview.discoveries.map((item: any) => <article key={item.key}><span><Sparkles size={16} /></span><div><h3>{item.title}</h3><p>{item.description}</p></div></article>)}</div>}{overview.missions.some((mission: any) => mission.status === "completed") && <button className="button button-secondary" disabled={discover.isPending} onClick={() => discover.mutate()}>فحص أثر جديد <Orbit size={15} /></button>}</section>
  </main></WorldShell>;
}
