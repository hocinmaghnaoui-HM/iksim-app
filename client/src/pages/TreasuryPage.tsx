import { useEffect, useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, LockKeyhole, Search, ShieldCheck, UnlockKeyhole } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import WorldShell from "@/components/WorldShell";
import { trpc } from "@/lib/trpc";
import OfficialIU from "@/components/OfficialIU";

const number = (value: number | null | undefined) => (value ?? 0).toLocaleString("ar-EG");

export default function TreasuryPage() {
  const auth = useAuth();
  const [, setLocation] = useLocation();
  const [query, setQuery] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState("");
  const utils = trpc.useUtils();
  const metrics = trpc.treasury.metrics.useQuery(undefined, { enabled: auth.user?.role === "admin" });
  const search = trpc.treasury.search.useQuery({ query }, { enabled: auth.user?.role === "admin" && query.trim().length > 0 });
  const selected = trpc.treasury.user.useQuery({ userId: selectedUserId! }, { enabled: Boolean(selectedUserId) && auth.user?.role === "admin" });
  const action = trpc.treasury.action.useMutation({ onSuccess: async () => { await Promise.all([utils.treasury.user.invalidate(), utils.treasury.search.invalidate(), utils.treasury.metrics.invalidate()]); setReason(""); setAmount(""); } });

  useEffect(() => {
    if (!auth.loading && (!auth.user || auth.user.role !== "admin")) setLocation("/");
  }, [auth.loading, auth.user, setLocation]);

  if (auth.loading || !auth.user || auth.user.role !== "admin") return <main className="loading-screen" dir="rtl"><span className="spinner" /><p>جارٍ التحقق من الصلاحيات…</p></main>;

  const run = (operation: "grant" | "deduct" | "adjustment" | "freeze" | "unfreeze") => {
    if (!selectedUserId || reason.trim().length < 5 || (operation !== "freeze" && operation !== "unfreeze" && (!amount || Number(amount) <= 0))) return;
    action.mutate({ targetUserId: selectedUserId, operation, amount: operation === "freeze" || operation === "unfreeze" ? undefined : Number(amount), reason, idempotencyKey: `admin-${operation}-${selectedUserId}-${Date.now()}`, confirmed: true });
  };

  return <WorldShell user={auth.user} active="treasury"><section className="page-heading"><span className="eyebrow"><span className="eyebrow-dot" /> مركز التحكم</span><h1>خزينة إقسم</h1><p>إدارة محاسبية محمية لكل حركة IU، مع سجل لا يُحذف.</p></section>
    <section className="treasury-metrics">
      <article><span>إجمالي الإصدار</span><OfficialIU amount={metrics.data?.totalIssued ?? 0} size="compact" /></article>
      <article><span>إجمالي الإنفاق</span><OfficialIU amount={metrics.data?.totalSpent ?? 0} size="compact" /></article>
      <article><span>المتداول حاليًا</span><OfficialIU amount={metrics.data?.totalCirculating ?? 0} size="compact" /></article>
      <article><span>التسويات الإدارية</span><OfficialIU amount={metrics.data?.adjustments ?? 0} size="compact" /></article>
    </section>
    <section className="treasury-panel"><div className="section-heading"><div><span className="micro-label">حسابات العالم</span><h2>البحث عن مستخدم</h2></div><ShieldCheck size={22} /></div>
      <label className="treasury-search"><Search size={17} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="IKSIM ID أو اسم المستخدم أو البريد" /></label>
      {search.data?.length ? <div className="treasury-results">{search.data.map(user => <button type="button" key={user.id} className={selectedUserId === user.id ? "treasury-user selected" : "treasury-user"} onClick={() => setSelectedUserId(user.id)}><span><strong>{user.displayName || user.username}</strong><small>{user.iksimId} · {user.email}</small></span><b>{number(user.balance)} IU</b></button>)}</div> : query.trim() ? <p className="muted-copy">لا توجد نتائج مطابقة.</p> : <p className="muted-copy">ابدأ بالبحث لعرض الحسابات.</p>}
    </section>
    {selected.data && <section className="treasury-panel"><div className="section-heading"><div><span className="micro-label">الحساب المحدد</span><h2>{selected.data.user.displayName || selected.data.user.username}</h2><p className="section-note">{selected.data.user.iksimId} · {selected.data.user.email}</p></div><div className={selected.data.user.isFrozen ? "status-pill frozen" : "status-pill"}>{selected.data.user.isFrozen ? "المحفظة مجمدة" : "نشطة"}</div></div>
      <div className="treasury-balance"><OfficialIU size="standard" showAmount={false} /><div><span>الرصيد الحالي</span><OfficialIU amount={selected.data.user.balance ?? 0} size="standard" /><small>مكتسب: {number(selected.data.user.totalEarned)} · مُنفق: {number(selected.data.user.totalSpent)}</small></div></div>
      <div className="treasury-form"><label>المبلغ<input type="number" min="1" value={amount} onChange={event => setAmount(event.target.value)} placeholder="IU" /></label><label>السبب الإلزامي<textarea value={reason} onChange={event => setReason(event.target.value)} placeholder="اكتب سببًا محاسبيًا واضحًا (5 أحرف على الأقل)" /></label><div className="treasury-actions"><button type="button" onClick={() => run("grant")} disabled={action.isPending}><ArrowDownToLine size={16} /> إضافة IU</button><button type="button" onClick={() => run("deduct")} disabled={action.isPending}><ArrowUpFromLine size={16} /> خصم IU</button><button type="button" onClick={() => run("adjustment")} disabled={action.isPending}>تسوية موثقة</button><button type="button" onClick={() => run(selected.data.user.isFrozen ? "unfreeze" : "freeze")} disabled={action.isPending}>{selected.data.user.isFrozen ? <UnlockKeyhole size={16} /> : <LockKeyhole size={16} />} {selected.data.user.isFrozen ? "إلغاء التجميد" : "تجميد المحفظة"}</button></div>{action.error && <p className="notice notice-error">{action.error.message}</p>}</div>
      <div className="transactions-section"><div className="section-heading"><h2>السجل الكامل</h2></div>{selected.data.transactions.map(item => <article className="transaction-row" key={item.id}><span className={item.direction === "credit" ? "transaction-icon credit" : "transaction-icon debit"}>{item.direction === "credit" ? "+" : "−"}</span><span className="transaction-name"><strong>{item.description}</strong><small>{new Date(item.createdAt).toLocaleString("ar-EG")}</small></span><OfficialIU amount={item.amount} size="compact" signed={item.direction === "credit" ? "positive" : "negative"} /></article>)}</div>
    </section>}
  </WorldShell>;
}
