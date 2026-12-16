import { useEffect } from "react";
import { ArrowDownLeft, ArrowUpLeft, Clock3, ShieldCheck, WalletCards } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import WorldShell from "@/components/WorldShell";

const kindLabel: Record<string, string> = {
  activation_reward: "مكافأة تفعيل الحساب",
  credit: "إضافة رصيد",
  debit: "خصم رصيد",
  adjustment: "تسوية رصيد",
};

export default function WalletPage() {
  const auth = useAuth();
  const [, setLocation] = useLocation();
  const wallet = trpc.wallet.overview.useQuery(undefined, { enabled: Boolean(auth.user) });
  const transactions = trpc.wallet.transactions.useQuery({ limit: 100 }, { enabled: Boolean(auth.user) });
  useEffect(() => { if (!auth.loading && !auth.user) setLocation("/login"); }, [auth.loading, auth.user, setLocation]);
  if (auth.loading || !auth.user) return <main className="loading-screen" dir="rtl"><span className="spinner" /><p>جارٍ تحميل المحفظة…</p></main>;
  return <WorldShell user={auth.user} active="wallet"><section className="page-heading"><span className="eyebrow"><span className="eyebrow-dot" /> محفظة العالم</span><h1>وحدات إقسم</h1><p>رصيد IU وسجل النشاط المسجل على حسابك.</p></section>
    {wallet.isLoading ? <div className="page-loading"><span className="spinner" /><p>جارٍ قراءة الرصيد…</p></div> : wallet.isError || !wallet.data ? <div className="notice notice-error">تعذر تحميل المحفظة.</div> : <>
      <article className="wallet-summary"><div className="wallet-summary-copy"><span className="micro-label">الرصيد الحالي</span><div className="wallet-amount">{wallet.data.balance.toLocaleString("ar-EG")} <span>IU</span></div><p>وحدات إقسم · رصيد افتراضي داخل التطبيق</p><div className="wallet-secure"><ShieldCheck size={16} /> {wallet.data.isFrozen ? "المحفظة مجمدة مؤقتًا" : "محفوظ في محفظتك الخادمية"}</div></div><div className="coin-art-frame"><img src="/assets/IKSIM_OFFICIAL_IU_COIN.png" alt="التصميم الرسمي لعملة إقسم IU" /></div></article>
      <section className="treasury-metrics wallet-metrics"><article><span>إجمالي المكتسب</span><strong>{wallet.data.totalEarned.toLocaleString("ar-EG")} IU</strong></article><article><span>إجمالي المنفق</span><strong>{wallet.data.totalSpent.toLocaleString("ar-EG")} IU</strong></article><article><span>مكافآت معلقة</span><strong>{wallet.data.pendingRewards.toLocaleString("ar-EG")} IU</strong></article></section>
      <section className="transactions-section"><div className="section-heading"><div><span className="micro-label">دفتر الرصيد</span><h2>سجل المعاملات</h2></div><span className="section-note">سجل خادمي إلحاقي للقراءة فقط</span></div>
        {transactions.isLoading ? <div className="page-loading compact"><span className="spinner" /></div> : transactions.isError ? <div className="notice notice-error">تعذر تحميل المعاملات.</div> : transactions.data?.length ? <div className="transaction-list">{transactions.data.map(item => <article className="transaction-row" key={item.id}><span className={item.direction === "credit" ? "transaction-icon credit" : "transaction-icon debit"}>{item.direction === "credit" ? <ArrowDownLeft size={18} /> : <ArrowUpLeft size={18} />}</span><span className="transaction-name"><strong>{kindLabel[item.kind] ?? "معاملة"}</strong><small><Clock3 size={13} /> {new Date(item.createdAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}</small></span><strong className={item.direction === "credit" ? "transaction-amount positive" : "transaction-amount"}>{item.direction === "credit" ? "+" : "−"}{item.amount.toLocaleString("ar-EG")} <small>IU</small></strong></article>)}</div> : <div className="empty-state"><WalletCards size={24} /><strong>لا توجد معاملات بعد</strong><p>ستظهر هنا التحركات المسجلة في محفظتك.</p></div>}
      </section>
    </>}
  </WorldShell>;
}
