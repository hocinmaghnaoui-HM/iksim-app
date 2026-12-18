import { ArrowLeft, ArrowUpLeft, Compass, LockKeyhole, Sparkles, WalletCards, Zap } from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import WorldShell from "@/components/WorldShell";
import type { PublicIksimUser } from "@/lib/iksimTypes";
import OfficialIU from "@/components/OfficialIU";
import FirstEchoExperience from "@/components/FirstEchoExperience";
import { useLocation } from "wouter";

function LoadingView() {
  return <main className="loading-screen" dir="rtl"><span className="spinner" /><p>جارٍ فتح عالم إقسم…</p></main>;
}

function Landing() {
  const handleSceneMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    event.currentTarget.style.setProperty("--scene-x", `${x * 10}px`);
    event.currentTarget.style.setProperty("--scene-y", `${y * 8}px`);
  };

  const resetScene = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty("--scene-x", "0px");
    event.currentTarget.style.setProperty("--scene-y", "0px");
  };

  return (
    <div className="landing-page landing-game city-world" dir="rtl" onPointerMove={handleSceneMove} onPointerLeave={resetScene}>
      <div className="landing-grid" aria-hidden="true" />
      <div className="landing-ambient" aria-hidden="true"><img src="/assets/icons/iksim-512.png" alt="" /><span /><span /><span /></div>
      <header className="landing-header">
        <Link href="/" className="brand-lockup"><img src="/assets/icons/iksim-192.png" alt="" className="brand-mark large" /><span><strong>IKSIM</strong><small>مدينة إقسم الرقمية</small></span></Link>
        <div className="landing-actions"><Link href="/login" className="text-link">دخول المدينة</Link><Link href="/register" className="button button-small">أنشئ هويتك <ArrowLeft size={16} /></Link></div>
      </header>
      <main className="landing-hero game-hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> بوابة المدينة · متاحة الآن</div>
          <h1>مدينتك<br /><em>تبدأ هنا.</em></h1>
          <p className="hero-lede">ادخل إلى إقسم، ابنِ هويتك الرقمية، واكتشف مدينة تنمو مع كل مسافر جديد.</p>
          <div className="hero-buttons"><Link href="/register" className="button">دخول المدينة <ArrowLeft size={18} /></Link><Link href="/login" className="button button-secondary">لديّ هوية</Link></div>
          <div className="hero-trust"><LockKeyhole size={15} /> هويتك ومحفظتك محميتان داخل المدينة</div>
        </div>
        <div className="hero-art game-hero-art" aria-label="رمز IKSIM وعملة IU الرسمية">
          <div className="hero-scanline" /><div className="orbital orbital-one" /><div className="orbital orbital-two" />
          <div className="hero-emblem-wrap"><span className="emblem-ring" /><img className="hero-emblem" src="/assets/icons/iksim-512.png" alt="أيقونة تطبيق IKSIM الرسمية" /></div>
          <div className="hero-coin-card"><OfficialIU size="standard" showAmount={false} /><div><span>عملة المدينة</span><strong>IU <small>قوة اقتصادك</small></strong></div></div>
          <span className="floating-star star-a">✦</span><span className="floating-star star-b">✧</span>
        </div>
      </main>
      <section className="landing-footer-row game-stats"><div><span className="micro-label">بوابتك</span><strong>مدينة نابضة</strong><p>مركز عالمك الجديد.</p></div><div><span className="micro-label">مسارك</span><strong>المسافر</strong><p>اختر طريقك داخل إقسم.</p></div><div><span className="micro-label">رصيد البداية</span><strong>100 IU</strong><p>انطلاقتك الأولى في المدينة.</p></div></section>
      <footer className="landing-bottom"><span>© IKSIM</span><span>بوابة مدينة إقسم</span></footer>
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

    <section className="world-actions"><div className="section-heading"><div><span className="micro-label">بواباتك</span><h2>الوصول السريع</h2></div><span className="section-note">اختر وجهتك</span></div><div className="portal-grid"><Link href="/world-map" className="portal portal-world-map"><span className="portal-number">01</span><span className="portal-symbol"><Compass size={24} /></span><span className="portal-copy"><strong>خريطة العوالم</strong><small>افتح بوابات إقسم الثمانية</small></span><ArrowLeft className="portal-arrow" size={18} /></Link><Link href="/awakening" className="portal portal-awakening"><span className="portal-number">02</span><span className="portal-symbol"><Sparkles size={24} /></span><span className="portal-copy"><strong>اختبار الاستيقاظ</strong><small>اكتشف أول مسارك الفكري</small></span><ArrowLeft className="portal-arrow" size={18} /></Link><Link href="/exploration" className="portal portal-exploration"><span className="portal-number">03</span><span className="portal-symbol"><Compass size={24} /></span><span className="portal-copy"><strong>المهام والاستكشاف</strong><small>تابع مسارك وافتح آثار العالم</small></span><ArrowLeft className="portal-arrow" size={18} /></Link><Link href="/wallet" className="portal portal-wallet"><span className="portal-number">04</span><OfficialIU size="standard" showAmount={false} /><span className="portal-copy"><strong>محفظة IU</strong><small>رصيدك وسجل معاملاتك</small></span><ArrowLeft className="portal-arrow" size={18} /></Link><Link href="/profile" className="portal portal-profile"><span className="portal-number">05</span><span className="portal-symbol"><Compass size={24} /></span><span className="portal-copy"><strong>هويتي</strong><small>ملفك ورتبتك داخل إقسم</small></span><ArrowLeft className="portal-arrow" size={18} /></Link>{user.role === "admin" && <Link href="/treasury" className="portal portal-treasury"><span className="portal-number">06</span><span className="portal-symbol"><Zap size={24} /></span><span className="portal-copy"><strong>الخزينة</strong><small>إدارة دورة IU</small></span><ArrowLeft className="portal-arrow" size={18} /></Link>}</div></section>

    <section className="roadmap-strip"><div><span className="micro-label">خريطة العالم</span><h2>رحلتك تبدأ الآن</h2></div><div className="roadmap-steps"><span className="road-step active"><b>01</b><small>التأسيس</small></span><i /><span className="road-step locked"><b>02</b><small>قيد البناء</small></span><i /><span className="road-step locked"><b>03</b><small>المجتمع</small></span></div></section>
    <div className="dashboard-footnote"><LockKeyhole size={13} /> الميزات المستقبلية ستفتح تدريجيًا بعد اعتماد كل مرحلة.</div>
  </WorldShell>;
}

export default function Home() {
  const me = trpc.auth.me.useQuery(undefined, { retry: false });
  const [location] = useLocation();
  if (me.isLoading) return <LoadingView />;
  if (!me.data) return <Landing />;
  const isWelcomeFlow = new URLSearchParams(location.split("?")[1] ?? "").get("welcome") === "1";
  const firstEchoKey = `iksim:first-echo:${me.data.id}`;
  const localProgress = typeof window !== "undefined" ? window.localStorage.getItem(firstEchoKey) : null;
  if (isWelcomeFlow && localProgress !== "completed") {
    return <FirstEchoExperience user={me.data} initialStage={localProgress === "gateway" ? "gateway" : "echo"} />;
  }
  return <Dashboard user={me.data} />;
}
