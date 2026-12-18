import { useEffect, useMemo } from "react";
import { ArrowLeft, Check, Compass, Eye, LockKeyhole, Sparkles } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import WorldShell from "@/components/WorldShell";

const pathCopy: Record<string, { title: string; description: string }> = {
  "الحكمة": { title: "قارئ العواقب", description: "تمنح المعنى وقتًا كافيًا قبل أن تمنح القرار." },
  "الابتكار": { title: "صانع الممكن", description: "ترى أداة جديدة داخل كل قيد قديم." },
  "القيادة": { title: "جامع الإرادات", description: "تحوّل اختلاف الأصوات إلى اتجاه قابل للحركة." },
  "الاستكشاف": { title: "فاتح الآفاق", description: "تتقدم نحو المجهول دون أن تدّعي امتلاكه." },
  "الإدراك": { title: "قارئ الآثار", description: "تلاحظ ما تخفيه التفاصيل بين السطور." },
  "المناورة": { title: "متكيف المسارات", description: "تجد منفذًا جديدًا حين يتغير شكل الطريق." },
  "الحماية": { title: "حارس الذاكرة", description: "تحفظ ما يستحق البقاء دون أن تغلق باب التغيير." },
  "الرؤية": { title: "ناظر الاحتمالات", description: "تصل اللحظة بما يمكن أن تصبحه لاحقًا." },
};

export default function AwakeningPage() {
  const auth = useAuth();
  const [, setLocation] = useLocation();
  const trial = trpc.awakening.get.useQuery(undefined, { enabled: Boolean(auth.user), retry: false });
  const utils = trpc.useUtils();
  const start = trpc.awakening.start.useMutation({ onSuccess: result => utils.awakening.get.setData(undefined, result) });
  const answer = trpc.awakening.answer.useMutation({ onSuccess: result => utils.awakening.get.setData(undefined, result) });
  useEffect(() => { if (!auth.loading && !auth.user) setLocation("/login"); }, [auth.loading, auth.user, setLocation]);

  const data = trial.data;
  const progress = useMemo(() => data ? Math.min(100, Math.round((data.promptIndex / data.totalPrompts) * 100)) : 0, [data]);
  if (auth.loading || !auth.user) return <main className="loading-screen" dir="rtl"><span className="spinner" /><p>جارٍ فتح البوابة…</p></main>;
  return <WorldShell user={auth.user} active="home"><main className="awakening-page" dir="rtl">
    <header className="awakening-header"><button className="awakening-back" type="button" onClick={() => setLocation("/")}><ArrowLeft size={16} /> العودة إلى المدينة</button><span className="awakening-mark"><Sparkles size={15} /> THE AWAKENING TRIAL</span></header>
    {trial.isLoading ? <div className="page-loading"><span className="spinner" /><p>تستجيب البوابة لصوتك…</p></div> : trial.isError || !data ? <div className="notice notice-error">تعذر تحميل الاختبار. حاول مرة أخرى.</div> : data.status === "completed" && data.result ? <ResultView result={data.result} onContinue={() => setLocation("/profile")} /> : data.status === "not_started" ? <IntroView onStart={() => start.mutate()} busy={start.isPending} /> : data.prompt ? <QuestionView data={{ prompt: data.prompt, promptIndex: data.promptIndex, totalPrompts: data.totalPrompts }} progress={progress} onAnswer={(choiceId) => answer.mutate({ promptIndex: data.promptIndex, choiceId })} busy={answer.isPending} error={answer.error?.message} /> : null}
  </main></WorldShell>;
}

function IntroView({ onStart, busy }: { onStart: () => void; busy: boolean }) {
  return <section className="awakening-intro"><div className="awakening-orb"><span /><span /><span /><Compass size={39} /></div><span className="awakening-eyebrow">بوابة الاستيقاظ · 01</span><h1>لا تبحث عن إجابة صحيحة.</h1><p>تستمع البوابة إلى طريقة اقترابك من السؤال. ستظهر لك أربعة مواقف، وفي كل موقف اختر ما يمثلك الآن. لن ترى الأوزان، ولن تكون النتيجة رتبة أو حكمًا عليك.</p><div className="awakening-rules"><span><Eye size={15} /> القرار أهم من السرعة</span><span><LockKeyhole size={15} /> النتيجة لا تُشترى</span></div><button className="button awakening-start" type="button" onClick={onStart} disabled={busy}>{busy ? "جارٍ فتح البوابة…" : "ابدأ اختبار الاستيقاظ"}<ArrowLeft size={17} /></button></section>;
}

function QuestionView({ data, progress, onAnswer, busy, error }: { data: { prompt: { text: string; choices: { id: string; text: string }[] }; promptIndex: number; totalPrompts: number }; progress: number; onAnswer: (choiceId: string) => void; busy: boolean; error?: string }) {
  return <section className="awakening-question"><div className="awakening-progress-row"><span>أصداء متبقية: {data.totalPrompts - data.promptIndex}</span><span>{data.promptIndex + 1} / {data.totalPrompts}</span></div><div className="awakening-progress"><span style={{ width: `${progress}%` }} /></div><div className="question-orbit" aria-hidden="true"><i /><i /><i /></div><div className="question-copy"><span className="awakening-eyebrow">الموقف {String(data.promptIndex + 1).padStart(2, "0")} · استمع إلى الأثر</span><h1>{data.prompt.text}</h1><p>لا توجد إجابة تكشف هويتك وحدها. اختر المسار الذي ستسلكه الآن.</p></div><div className="awakening-choices">{data.prompt.choices.map((choice, index) => <button type="button" key={choice.id} onClick={() => onAnswer(choice.id)} disabled={busy}><span className="choice-index">{String.fromCharCode(1571 + index)}</span><span>{choice.text}</span><ArrowLeft size={17} /></button>)}</div>{error && <p className="awakening-error">{error}</p>}</section>;
}

function ResultView({ result, onContinue }: { result: { primaryLabel: string; secondaryLabel: string }; onContinue: () => void }) {
  const primary = pathCopy[result.primaryLabel] ?? pathCopy["الاستكشاف"];
  const secondary = pathCopy[result.secondaryLabel] ?? pathCopy["الحكمة"];
  return <section className="awakening-result"><div className="result-spark"><Check size={25} /></div><span className="awakening-eyebrow">تم حفظ الأثر · IDENTITY REVELATION</span><h1>البوابة عرفت أول مسارك.</h1><p className="result-lede">هذه ليست إجابة نهائية، بل أول اتجاه استجابت له النواة. سيتغير مع ما تفعله في العالم.</p><article className="path-card path-primary"><span>المسار الظاهر</span><strong>{primary.title}</strong><small>{primary.description}</small><em>{result.primaryLabel}</em></article><div className="path-secondary"><span>الصدى الثانوي</span><strong>{secondary.title}</strong><small>{secondary.description}</small></div><button className="button awakening-start" type="button" onClick={onContinue}>تابع إلى هويتك <ArrowLeft size={17} /></button></section>;
}
