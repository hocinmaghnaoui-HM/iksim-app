import { ArrowLeft, ArrowUpLeft, Compass, LockKeyhole, Sparkles, WalletCards } from "lucide-react";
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
    <div className="landing-page" dir="rtl">
      <header className="landing-header">
        <Link href="/" className="brand-lockup">
          <img src="/assets/icons/iksim-192.png" alt="" className="brand-mark large" />
          <span><strong>IKSIM</strong><small>عالم إقسم المستقل</small></span>
        </Link>
        <div className="landing-actions">
          <Link href="/login" className="text-link">تسجيل الدخول</Link>
          <Link href="/register" className="button button-small">ابدأ رحلتك <ArrowLeft size={16} /></Link>
        </div>
      </header>
      <main className="landing-hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> عالم رقمي مستقل</div>
          <h1>هويتك تبدأ من هنا.<br /><em>وعالمك يتّسع.</em></h1>
          <p className="hero-lede">أنشئ هويتك في إقسم، وابدأ رحلتك كمسافر في عالم صُمّم لينمو مع عقول أفراده.</p>
          <div className="hero-buttons">
            <Link href="/register" className="button">إنشاء حساب <ArrowLeft size={18} /></Link>
            <Link href="/login" className="button button-secondary">لديّ حساب بالفعل</Link>
          </div>
          <div className="hero-trust"><LockKeyhole size={15} /> هوية ومحفظة تُنشآن بأمان على الخادم</div>
        </div>
        <div className="hero-art" aria-label="رمز IKSIM وعملة IU الرسمية">
          <div className="orbital orbital-one" /><div className="orbital orbital-two" />
          <img className="hero-emblem" src="/assets/icons/iksim-512.png" alt="أيقونة تطبيق IKSIM الرسمية" />
          <div className="hero-coin-card">
            <OfficialIU size="standard" showAmount={false} />
            <div><span>وحدات إقسم</span><strong>IU <small>عملة العالم</small></strong></div>
          </div>
          <span className="floating-star star-a">✦</span><span className="floating-star star-b">✧</span>
        </div>
      </main>
      <section className="landing-footer-row">
        <div><span className="micro-label">خطوتك الأولى</span><strong>هوية دائمة</strong><p>معرّف فريد يرافقك داخل إقسم.</p></div>
        <div><span className="micro-label">رتبتك الأولى</span><strong>المسافر · Wanderer</strong><p>كل رحلة تبدأ بخطوة أولى.</p></div>
        <div><span className="micro-label">محفظة التأسيس</span><strong>100 IU للحساب المؤهل</strong><p>مكافأة تفعيل واحدة تُسجّل في دفتر المعاملات.</p></div>
      </section>
      <footer className="landing-bottom"><span>© IKSIM — عالم إقسم المستقل</span><span>المرحلة الأولى · التأسيس</span></footer>
    </div>
  );
}

function Dashboard({ user }: { user: PublicIksimUser }) {
  const { data, isLoading, isError, refetch } = trpc.home.get.useQuery();
  if (isLoading) return <WorldShell user={user} active="home"><div className="page-loading"><span className="spinner" /><p>جارٍ تحميل بياناتك…</p></div></WorldShell>;
  if (isError || !data) return <WorldShell user={user} active="home"><div className="notice notice-error" role="alert"><p>تعذر تحميل بيانات الحساب.</p><button className="button button-secondary" onClick={() => refetch()}>حاول مجددًا</button></div></WorldShell>;

  const balance = data.wallet.balance.toLocaleString("ar-EG");
  return (
    <WorldShell user={user} active="home">
      <section className="world-gateway">
        <div className="gateway-atmosphere" aria-hidden="true"><span /><span /><span /></div>
        <div className="gateway-copy"><span className="eyebrow"><span className="eyebrow-dot" /> بوابة العالم</span><h1>أهلًا بك في إقسم، {data.profile.displayName}</h1><p>هويتك الدائمة ومحفظتك الخادمية جاهزتان لرحلتك داخل عالم إقسم.</p><div className="gateway-status"><span className="status-light" /> الهوية موثقة داخل النظام</div></div>
        <div className="gateway-identity"><img src="/assets/icons/iksim-512.png" alt="أيقونة IKSIM الرسمية" /><div><span>معرّف إقسم الدائم</span><strong>{data.user.iksimId}</strong><small>{data.profile.tier === "wanderer" ? "المسافر · Wanderer" : data.profile.tier}</small></div></div>
      </section>
      <section className="welcome-row">
        <div><div className="eyebrow"><span className="eyebrow-dot" /> مساحتك الشخصية</div><h1>ملخص رحلتك</h1><p>هويتك ومحفظتك وسجل IU في مكان واحد.</p></div>
        <div className="id-chip"><span>معرّفك الدائم</span><strong>{data.user.iksimId}</strong></div>
      </section>
      <section className="dashboard-grid">
        <article className="balance-card">
          <div className="card-topline"><span className="micro-label">رصيد المحفظة</span><WalletCards size={19} /></div>
          <div className="balance-content"><div><strong className="balance-number">{balance}</strong><span className="balance-code">IU</span><p>وحدات إقسم</p></div><OfficialIU size="hero" showAmount={false} /></div>
          <Link href="/wallet" className="card-link">عرض المحفظة <ArrowUpLeft size={16} /></Link>
        </article>
        <article className="tier-card">
          <div className="card-topline"><span className="micro-label">رتبتك الحالية</span><Compass size={19} /></div>
          <div className="tier-symbol"><Sparkles size={25} /></div>
          <h2>{data.profile.tier === "wanderer" ? "المسافر" : data.profile.tier}</h2>
          <p>Wanderer · بداية رحلتك في إقسم</p>
          <div className="tier-track"><span /></div>
        </article>
      </section>
      <section className="quick-section">
        <div className="section-heading"><div><span className="micro-label">مساحتك</span><h2>الوصول السريع</h2></div><span className="section-note">أساسيات المرحلة الأولى</span></div>
        <div className="quick-grid">
          <Link href="/profile" className="quick-card"><span className="quick-icon"><Compass size={20} /></span><span><strong>ملفي الشخصي</strong><small>هويتك ورتبتك في إقسم</small></span><ArrowLeft className="quick-arrow" size={17} /></Link>
          <Link href="/wallet" className="quick-card"><span className="quick-icon coin-icon"><OfficialIU size="compact" showAmount={false} /></span><span><strong>محفظة IU</strong><small>الرصيد وسجل المعاملات</small></span><ArrowLeft className="quick-arrow" size={17} /></Link>
        </div>
      </section>
      <section className="future-section">
        <div className="section-heading"><div><span className="micro-label">خارطة الطريق</span><h2>ما القادم؟</h2></div><span className="roadmap-pill">مراحل مستقبلية</span></div>
        <div className="future-grid">
          <article className="future-card"><span className="future-number">02</span><div><strong>العملة والخزينة</strong><small>قريبًا</small></div><span className="future-lock"><LockKeyhole size={15} /></span></article>
          <article className="future-card"><span className="future-number">03</span><div><strong>عوالم المجتمع</strong><small>قريبًا</small></div><span className="future-lock"><LockKeyhole size={15} /></span></article>
          <article className="future-card"><span className="future-number">04</span><div><strong>مسارات جديدة</strong><small>قريبًا</small></div><span className="future-lock"><LockKeyhole size={15} /></span></article>
        </div>
      </section>
      <div className="dashboard-footnote">هذه نسخة تأسيسية؛ لن تظهر الميزات المستقبلية على أنها متاحة قبل تنفيذها.</div>
    </WorldShell>
  );
}

export default function Home() {
  const me = trpc.auth.me.useQuery(undefined, { retry: false });
  if (me.isLoading) return <LoadingView />;
  if (!me.data) return <Landing />;
  return <Dashboard user={me.data} />;
}
