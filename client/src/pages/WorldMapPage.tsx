import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Crosshair,
  LockKeyhole,
  MapPinned,
  Minus,
  Plus,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Link } from "wouter";
import WorldShell from "@/components/WorldShell";
import { gameEventBus } from "@/game/eventBus";
import { trpc } from "@/lib/trpc";
import IksimViewport from "@/game/IksimViewport";
import { playGameSfx, readGameAudioMuted, saveGameAudioMuted } from "@/game/audio";
import type { WorldMapPayload } from "@/game/types";

function Loading() {
  return <div className="page-loading"><span className="spinner" /><p>جارٍ رسم خريطة العوالم…</p></div>;
}

export default function WorldMapPage() {
  const me = trpc.auth.me.useQuery(undefined, { retry: false });
  const map = trpc.world.getMapState.useQuery(undefined, { enabled: Boolean(me.data) });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mapNotice, setMapNotice] = useState<string | null>(null);
  const [muted, setMuted] = useState(readGameAudioMuted);
  const completeNode = trpc.world.completeNode.useMutation({
    onSuccess: ({ alreadyCompleted }) => {
      setMapNotice(alreadyCompleted ? "هذا الاكتشاف مثبت مسبقاً." : "تم تثبيت الاكتشاف بنجاح.");
      if (!alreadyCompleted) playGameSfx("discovery", muted);
      map.refetch();
    },
    onError: () => setMapNotice("تعذر تثبيت الاكتشاف الآن. حاول مرة أخرى بعد قليل."),
  });
  const selected = useMemo(() => map.data?.worlds.find(world => world.id === selectedId) ?? null, [map.data, selectedId]);

  if (me.isLoading) return <Loading />;
  if (!me.data) return <main className="auth-required" dir="rtl"><h1>خريطة إقسم</h1><p>سجّل الدخول لاستكشاف العوالم.</p><Link className="button" href="/login">دخول المدينة</Link></main>;
  if (map.isLoading || !map.data) return <WorldShell user={me.data} active="home"><Loading /></WorldShell>;

  const payload: WorldMapPayload = { ...map.data, selectedWorldId: selectedId, muted };
  const handleWorldSelect = (worldId: string) => {
    setMapNotice(null);
    setSelectedId(worldId);
  };
  const handleLockedClick = (worldId: string, hint: string) => {
    setSelectedId(worldId);
    setMapNotice(hint);
  };
  const toggleMuted = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    saveGameAudioMuted(nextMuted);
    gameEventBus.emit("audio:set-muted", { muted: nextMuted });
  };
  const selectedProgress = selected ? (selected.questCount ? Math.min(100, selected.completedQuests / selected.questCount * 100) : 0) : 0;
  const remainingQuests = selected ? Math.max(0, selected.questCount - selected.completedQuests) : 0;
  const canComplete = Boolean(selected?.unlocked && selected.questCount > 0 && selected.completedQuests >= selected.questCount && !selected.completed);

  return <WorldShell user={me.data} active="home">
    <main className="world-map-page">
      <header className="world-map-header">
        <div>
          <Link href="/" className="awakening-back"><ArrowRight size={16} /> العودة إلى المركز</Link>
          <span className="eyebrow"><span className="eyebrow-dot" /> World Map · خريطة الرحلة</span>
          <h1>عوالم إقسم</h1>
          <p>اسحب الخريطة، كبّر بإصبعيك أو بالأزرار، واختر بوابتك التالية.</p>
        </div>
        <button
          className="map-sound-button"
          type="button"
          onClick={toggleMuted}
          aria-label={muted ? "تشغيل المؤثرات الصوتية" : "كتم المؤثرات الصوتية"}
          aria-pressed={muted}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          <span>{muted ? "المؤثرات مكتومة" : "المؤثرات مفعّلة"}</span>
        </button>
      </header>
      {mapNotice && <div className="world-map-notice" role="status" aria-live="polite"><LockKeyhole size={16} /><span>{mapNotice}</span></div>}
      <section className="world-map-layout">
        <div className="world-map-viewport-card">
          <IksimViewport payload={payload} onWorldSelect={handleWorldSelect} onLockedClick={handleLockedClick} />
          <div className="map-zoom-controls" role="group" aria-label="أدوات تكبير الخريطة">
            <button type="button" aria-label="تكبير الخريطة" title="تكبير" onClick={() => gameEventBus.emit("map:zoom", { direction: "in" })}><Plus size={17} /></button>
            <button type="button" aria-label="تصغير الخريطة" title="تصغير" onClick={() => gameEventBus.emit("map:zoom", { direction: "out" })}><Minus size={17} /></button>
            <button type="button" aria-label="إعادة تمركز الخريطة" title="إعادة التمركز" onClick={() => gameEventBus.emit("map:zoom", { direction: "reset" })}><Crosshair size={16} /></button>
          </div>
          <div className="map-controls">
            <span><MapPinned size={14} /> {map.data.worlds.filter(world => world.unlocked).length} بوابات مفتوحة</span>
            <span><LockKeyhole size={14} /> {map.data.worlds.filter(world => !world.unlocked).length} مغلقة</span>
          </div>
        </div>
        <aside className="world-map-panel">
          {selected ? <div className={`world-map-detail ${selected.unlocked ? "is-open" : "is-locked"}`}>
            <div className="world-map-detail-heading">
              <div className="world-map-detail-icon" aria-hidden="true">{selected.unlocked ? <Compass size={20} /> : <LockKeyhole size={20} />}</div>
              <div><span className="micro-label">البوابة المحددة</span><h2>{selected.nameAr}</h2></div>
            </div>
            <div className="world-map-detail-meta">
              <span className={`world-map-status ${selected.unlocked ? "is-open" : "is-locked"}`}>{selected.unlocked ? "بوابة مفتوحة" : "بوابة مقفلة"}</span>
              <span className="world-map-tier">{selected.tier === "tier1" ? "المستوى الأول" : "المستوى الثاني"}</span>
            </div>
            <p className="world-map-detail-copy">{selected.unlocked ? "هذه البوابة تستجيب لمسارك الحالي. أكمل المهام ثم ثبّت اكتشافك ليتقدم سجل الرحلة." : "هذه البوابة لم تستجب بعد. راجع شرط الفتح التالي قبل العودة إليها:"}</p>
            {!selected.unlocked && <div className="world-map-unlock-hint"><LockKeyhole size={16} /><span>{selected.unlockHintAr}</span></div>}
            {selected.unlocked && <div className="world-map-progress">
              <div className="world-map-progress-heading"><span>تقدم الاستكشاف</span><strong>{selected.completedQuests} / {selected.questCount}</strong></div>
              <div className="world-map-progress-track" role="progressbar" aria-label={`تقدم استكشاف ${selected.nameAr}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={selectedProgress}><i style={{ width: `${selectedProgress}%` }} /></div>
              <small>{selected.completed ? "اكتشاف محفوظ في سجل الرحلة" : remainingQuests > 0 ? `تبقى ${remainingQuests} ${remainingQuests === 1 ? "مهمة" : "مهام"} قبل التثبيت` : "اكتملت المهام ويمكنك تثبيت الاكتشاف"}</small>
            </div>}
            <div className="world-map-detail-actions">
              {selected.unlocked ? <>
                <Link className="button button-secondary" href={`/world/${selected.id}`}>استكشاف العالم <ArrowLeft size={16} /></Link>
                <button className={`button ${selected.completed ? "is-complete" : ""}`} disabled={completeNode.isPending || selected.completed || !canComplete} onClick={() => completeNode.mutate({ nodeId: selected.id })}>
                  {completeNode.isPending ? <><span className="spinner spinner-inline" /> جارٍ التثبيت…</> : selected.completed ? <><CheckCircle2 size={16} /> الاكتشاف مثبت</> : canComplete ? <><Sparkles size={16} /> تثبيت الاكتشاف</> : <><Compass size={16} /> {selected.questCount === 0 ? "لا توجد مهام بعد" : `أكمل ${remainingQuests} ${remainingQuests === 1 ? "مهمة" : "مهام"} أولاً`}</>}
                </button>
              </> : <button className="button is-locked" type="button" disabled><LockKeyhole size={16} /> البوابة مقفلة حالياً</button>}
            </div>
          </div> : <div className="world-map-empty"><MapPinned size={25} /><h2>اختر بوابة</h2><p>اضغط على أي عالم لمعرفة حالته ومساره.</p></div>}
        </aside>
      </section>
    </main>
  </WorldShell>;
}
