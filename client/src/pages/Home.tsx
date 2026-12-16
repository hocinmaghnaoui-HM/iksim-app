import { ArrowLeft, ArrowUpLeft, Compass, LockKeyhole, Sparkles, WalletCards, Zap } from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import WorldShell from "@/components/WorldShell";
import type { PublicIksimUser } from "@/lib/iksimTypes";
import OfficialIU from "@/components/OfficialIU";

function LoadingView() {
  return <main className="loading-screen" dir="rtl"><span className="spinner" /><p>جارٍ فتح عالم إقسم…</p></main>;
}

function Landing() {
  return (
    <div className="landing-page landing-game" dir="rtl">
      <div className="landing-grid" aria-hidden="true" />
      <header className="landing-header">
        <Link href="/" className="brand-lockup"><img src="/assets/icons/iksim-192.png" alt="" className="brand-mark large" /><span><strong>IKSIM</strong><small>العالم الرقمي المستقل</small></span></Link>
        <div className="landing-actions"><Link href="/login" className="text-link">تسجيل الدخول</Link><Link href="/register" className="button button-small">ابدأ اللعب <ArrowLeft size={16} /></Link></div>
      </header>
      <main className="landing-hero game-hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> الفصل الأول · التأسيس</div>
          <h1>ادخل إلى<br /><em>عالم إقسم.</em></h1>
          <p className="hero-lede">كوّن هويتك، افتح محفظتك، وابدأ رحلتك داخل عالم رقمي ينمو معك.</p>
          <div className="hero-buttons"><Link href="/register" className="button">إنشاء هويتي <ArrowLeft size={18} /></Link><Link href="/login" className="button button-secondary">لديّ حساب</Link></div>
          <div className="hero-trust"><LockKeyhole size={15} /> هوية ومحفظة آمنتان على الخادم</div>
        </div>
        <div className="hero-art game-hero-art" aria-label="رمز IKSIM وعملة IU الرسمية">
          <div className="hero-scanline" /><div className="orbital orbital-one" /><div className="orbital orbital-two" />
          <div className="hero-emblem-wrap"><span className="emblem-ring" /><img className="hero-emblem" src="/assets/icons/iksim-512.png" alt="أيقونة تطبيق IKSIM الرسمية" /></div>
          <div className="hero-coin-card"><OfficialIU size="standard" showAmount={false} /><div><span>عملة العالم</span><strong>IU <small>وحدة إقسم</small></strong></div></div>
          <span className="floating-star star-a">✦</span><span className="floating-star star-b">✧</span>
        </div>
      </main>
      <section className="landing-footer-row game-stats"><div><span className="micro-label">هويتك</span><strong>معرّف دائم</strong><p>يعرّفك داخل العالم.</p></div><div><span className="micro-label">رتبتك</span><strong>المسافر</strong><p>كل رحلة تبدأ من هنا.</p></div><div><span className="micro-label">بداية الرحلة</span><strong>100 IU</strong><p>مكافأة التفعيل المؤهلة.</p></div></section>
      <footer className="landing-bottom"><span>© IKSIM</span><span>بوابة الدخول إلى العالم</span></footer>
    </div>
  );
}

function Dashboard({ user }: { user: PublicIksimUser }) {
  const { data, isLoading, isError, refetch } = trpc.home.get.useQuery();
  if (isLoading) return <WorldShell user={user} active="home"><div className="page-loading"><span className="spinner" /><p>جارٍ تحميل بياناتك…</p></div></WorldShell>;
  if (isError || !data) return <WorldShell user={user} active="home"><div className="notice notice-error" role="alert"><p>تعذر تحميل بيانات الحساب.</p><button className="button button-secondary" onClick={() => refetch()}>حاول مجددًا</button></div></WorldShell>;

  const balance = data.wallet.balance.toLocaleString("ar-EG");
  return <WorldShell user={user} active="home">
    <section className="player-command-center">
      <div className="command-backdrop" aria-hidden="true"><span /><span /><span /></div>
      <div className="command-copy"><span className="eyebrow"><span className="eyebrow-dot" /> متصل الآن · بوابة العالم</span><h1>مرحبًا، {data.profile.displayName}</h1><p>رحلتك مستمرة. هذه هي بوابتك إلى إقسم.</p><div className="player-id"><img src="/assets/icons/iksim-192.png" alt="" /><span><small>IKSIM ID</small><strong>{data.user.iksimId}</strong></span></div></div>
      <div className="command-coin"><div className="coin-halo" /><OfficialIU size="hero" showAmount={false} /><span>رصيدك الحالي</span><strong>{balance} <small>IU</small></strong><Link href="/wallet" className="command-link">فتح المحفظة <ArrowUpLeft size={15} /></Link></div>
    </section>

    <section className="mission-row"><div><span className="micro-label">مهمتك الحالية</span><h2>استكشف عالمك</h2><p>أكمل هويتك وراقب نمو محفظتك داخل النظام.</p></div><div className="rank-chip"><span className="rank-icon"><Sparkles size={17} /></span><span><small>الرتبة الحالية</small><strong>{data.profile.tier === "wanderer" ? "المسافر" : data.profile.tier}</strong></span><b>01</b></div></section>

    <section className="world-actions"><div className="section-heading"><div><span className="micro-label">بواباتك</span><h2>الوصول السريع</h2></div><span className="section-note">اختر وجهتك</span></div><div className="portal-grid"><Link href="/wallet" className="portal portal-wallet"><span className="portal-number">01</span><OfficialIU size="standard" showAmount={false} /><span className="portal-copy"><strong>محفظة IU</strong><small>رصيدك وسجل معاملاتك</small></span><ArrowLeft className="portal-arrow" size={18} /></Link><Link href="/profile" className="portal portal-profile"><span className="portal-number">02</span><span className="portal-symbol"><Compass size={24} /></span><span className="portal-copy"><strong>هويتي</strong><small>ملفك ورتبتك داخل إقسم</small></span><ArrowLeft className="portal-arrow" size={18} /></Link>{user.role === "admin" && <Link href="/treasury" className="portal portal-treasury"><span className="portal-number">03</span><span className="portal-symbol"><Zap size={24} /></span><span className="portal-copy"><strong>الخزينة</strong><small>إدارة دورة IU</small></span><ArrowLeft className="portal-arrow" size={18} /></Link>}</div></section>

    <section className="roadmap-strip"><div><span className="micro-label">خريطة العالم</span><h2>رحلتك تبدأ الآن</h2></div><div className="roadmap-steps"><span className="road-step active"><b>01</b><small>التأسيس</small></span><i /><span className="road-step locked"><b>02</b><small>قيد البناء</small></span><i /><span className="road-step locked"><b>03</b><small>المجتمع</small></span></div></section>
    <div className="dashboard-footnote"><LockKeyhole size={13} /> الميزات المستقبلية ستفتح تدريجيًا بعد اعتماد كل مرحلة.</div>
  </WorldShell>;
}

export default function Home() {
  const me = trpc.auth.me.useQuery(undefined, { retry: false });
  if (me.isLoading) return <LoadingView />;
  if (!me.data) return <Landing />;
  return <Dashboard user={me.data} />;
}
