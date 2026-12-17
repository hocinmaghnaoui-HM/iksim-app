import { ArrowRight, Eye, KeyRound, Mail, UserRound } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import OfficialIU from "@/components/OfficialIU";

type AuthMode = "login" | "register";

export default function AuthPage({ mode }: { mode: AuthMode }) {
  const isRegister = mode === "register";
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const me = trpc.auth.me.useQuery(undefined, { retry: false });
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const register = trpc.auth.register.useMutation();
  const login = trpc.auth.login.useMutation();
  const pending = register.isPending || login.isPending;

  useEffect(() => {
    if (!me.isLoading && me.data) setLocation("/");
  }, [me.data, me.isLoading, setLocation]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (isRegister && password !== confirmPassword) {
      setError("كلمتا المرور غير متطابقتين.");
      return;
    }
    try {
      if (isRegister) await register.mutateAsync({ email, username, password });
      else await login.mutateAsync({ email, password });
      await utils.auth.me.invalidate();
      setLocation(isRegister ? "/?welcome=1" : "/");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذر إكمال العملية. حاول مجددًا.");
    }
  }

  return (
    <main className="auth-page" dir="rtl">
      <div className="auth-top"><Link href="/" className="brand-lockup"><img src="/assets/icons/iksim-192.png" alt="" className="brand-mark" /><span><strong>IKSIM</strong><small>عالم إقسم المستقل</small></span></Link><Link href="/" className="back-link"><ArrowRight size={16} /> الرئيسية</Link></div>
      <section className="auth-layout">
        <div className="auth-aside"><span className="eyebrow"><span className="eyebrow-dot" /> {isRegister ? "بوابتك الأولى" : "مرحبًا بعودتك"}</span><h1>{isRegister ? "ابدأ رحلتك." : "تابع رحلتك."}</h1><p>{isRegister ? "كوّن هويتك الدائمة في عالم إقسم، وانطلق برتبتك الأولى ومحفظتك." : "سجّل الدخول للوصول إلى هويتك ومحفظة IU."}</p><img src="/assets/icons/iksim-512.png" alt="أيقونة IKSIM الرسمية" className="auth-emblem" /></div>
        <div className="auth-card">
          <div className="auth-card-heading"><span className="auth-symbol"><KeyRound size={20} /></span><span><h2>{isRegister ? "إنشاء حساب" : "تسجيل الدخول"}</h2><p>{isRegister ? "الحقول المطلوبة لتأسيس هويتك" : "أدخل بيانات حسابك للمتابعة"}</p></span></div>
          <form onSubmit={submit} className="auth-form" noValidate>
            <label className="field-label" htmlFor="email">البريد الإلكتروني</label>
            <div className="input-wrap"><Mail size={17} /><input id="email" type="email" autoComplete="email" inputMode="email" maxLength={320} required value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com" dir="ltr" /></div>
            {isRegister && <><label className="field-label" htmlFor="username">اسم المستخدم</label><div className="input-wrap"><UserRound size={17} /><input id="username" type="text" autoComplete="username" minLength={3} maxLength={20} required value={username} onChange={e => setUsername(e.target.value)} placeholder="username_01" dir="ltr" /></div><small className="field-hint">3–20 حرفًا إنجليزيًا صغيرًا أو رقمًا أو شرطة سفلية.</small></>}
            <label className="field-label" htmlFor="password">كلمة المرور</label>
            <div className="input-wrap"><KeyRound size={17} /><input id="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} minLength={isRegister ? 12 : 1} maxLength={128} required value={password} onChange={e => setPassword(e.target.value)} placeholder={isRegister ? "12 خانة على الأقل" : "كلمة المرور"} dir="auto" /></div>
            {isRegister && <><label className="field-label" htmlFor="confirm-password">تأكيد كلمة المرور</label><div className="input-wrap"><Eye size={17} /><input id="confirm-password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="أعد كتابة كلمة المرور" dir="auto" /></div></>}
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="button auth-submit" type="submit" disabled={pending}>{pending ? "جارٍ التحقق…" : isRegister ? "إنشاء هويتي" : "دخول إلى إقسم"}<ArrowRight size={18} /></button>
          </form>
          {isRegister && <div className="reward-note"><OfficialIU size="standard" showAmount={false} label="عملة IU الرسمية ذات الوجهين" /><span>الحساب المؤهل يحصل على <strong>100 IU</strong> مرة واحدة عند التفعيل.</span></div>}
          <p className="auth-switch">{isRegister ? "لديك حساب؟" : "مستخدم جديد؟"} <Link href={isRegister ? "/login" : "/register"}>{isRegister ? "سجّل الدخول" : "أنشئ حسابًا"}</Link></p>
          <p className="auth-legal">المرحلة الأولى لا تتضمن توثيق البريد أو استعادة كلمة المرور.</p>
        </div>
      </section>
    </main>
  );
}
