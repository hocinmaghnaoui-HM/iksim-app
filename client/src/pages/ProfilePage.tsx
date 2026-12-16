import { useEffect } from "react";
import { ArrowUpLeft, BadgeCheck, CalendarDays, Fingerprint, UserRound } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import WorldShell from "@/components/WorldShell";

export default function ProfilePage() {
  const auth = useAuth();
  const [, setLocation] = useLocation();
  const query = trpc.profile.me.useQuery(undefined, { enabled: Boolean(auth.user) });
  useEffect(() => { if (!auth.loading && !auth.user) setLocation("/login"); }, [auth.loading, auth.user, setLocation]);
  if (auth.loading || !auth.user) return <main className="loading-screen" dir="rtl"><span className="spinner" /><p>جارٍ تحميل الملف…</p></main>;
  return <WorldShell user={auth.user} active="profile"><section className="page-heading"><span className="eyebrow"><span className="eyebrow-dot" /> هويتك في إقسم</span><h1>الملف الشخصي</h1><p>معلومات حسابك ورتبتك الحالية.</p></section>
    {query.isLoading ? <div className="page-loading"><span className="spinner" /><p>جارٍ تحميل بيانات الملف…</p></div> : query.isError || !query.data ? <div className="notice notice-error">تعذر تحميل بيانات الملف.</div> : <>
      <article className="profile-card"><div className="profile-avatar"><UserRound size={30} /></div><div className="profile-main"><span className="micro-label">اسم العرض</span><h2>{query.data.displayName}</h2><span className="profile-username">@{query.data.username}</span></div><span className="tier-badge"><BadgeCheck size={16} /> المسافر</span></article>
      <div className="profile-details"><article className="detail-card"><span className="detail-icon"><Fingerprint size={19} /></span><span><small>معرّف IKSIM الدائم</small><strong dir="ltr">{query.data.iksimId}</strong></span></article><article className="detail-card"><span className="detail-icon"><UserRound size={19} /></span><span><small>البريد الإلكتروني</small><strong dir="ltr">{query.data.email}</strong></span></article><article className="detail-card"><span className="detail-icon"><CalendarDays size={19} /></span><span><small>تاريخ الانضمام</small><strong>{new Date(query.data.createdAt).toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" })}</strong></span></article></div>
      <Link href="/wallet" className="inline-card-link">عرض محفظتك <ArrowUpLeft size={17} /></Link>
    </>}
  </WorldShell>;
}
