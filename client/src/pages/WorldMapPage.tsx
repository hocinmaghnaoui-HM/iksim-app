import { useMemo, useState } from "react";
import { ArrowRight, LockKeyhole, MapPinned, Volume2, VolumeX } from "lucide-react";
import { Link } from "wouter";
import WorldShell from "@/components/WorldShell";
import { trpc } from "@/lib/trpc";
import IksimViewport from "@/game/IksimViewport";
import type { WorldMapPayload } from "@/game/types";

function Loading() { return <div className="page-loading"><span className="spinner" /><p>جارٍ رسم خريطة العوالم…</p></div>; }

export default function WorldMapPage() {
  const me = trpc.auth.me.useQuery(undefined, { retry: false });
  const map = trpc.world.getMapState.useQuery(undefined, { enabled: Boolean(me.data) });
  const completeNode = trpc.world.completeNode.useMutation({ onSuccess: () => map.refetch() });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mapNotice, setMapNotice] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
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
  return <WorldShell user={me.data} active="home"><main className="world-map-page">
    <header className="world-map-header"><div><Link href="/" className="awakening-back"><ArrowRight size={16} /> العودة إلى المركز</Link><span className="eyebrow"><span className="eyebrow-dot" /> World Map · خريطة الرحلة</span><h1>عوالم إقسم</h1><p>اسحب الخريطة، كبّر المشهد، واختر بوابتك التالية.</p></div><button className="map-sound-button" type="button" onClick={() => setMuted(value => !value)} aria-label={muted ? "تشغيل الصوت" : "كتم الصوت"}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}<span>{muted ? "الصوت مكتوم" : "الصوت مفعّل"}</span></button></header>
    {mapNotice && <div className="world-map-notice" role="status" aria-live="polite"><LockKeyhole size={16} /><span>{mapNotice}</span></div>}
    <section className="world-map-layout"><div className="world-map-viewport-card"><IksimViewport payload={payload} onWorldSelect={handleWorldSelect} onLockedClick={handleLockedClick} /><div className="map-controls"><span><MapPinned size={14} /> {map.data.worlds.filter(world => world.unlocked).length} بوابات مفتوحة</span><span><LockKeyhole size={14} /> {map.data.worlds.filter(world => !world.unlocked).length} مغلقة</span></div></div><aside className="world-map-panel">{selected ? <><span className="micro-label">البوابة المحددة</span><h2>{selected.nameAr}</h2><span className={`world-map-status ${selected.unlocked ? "is-open" : "is-locked"}`}>{selected.unlocked ? "مفتوحة" : "مغلقة"}</span><p>{selected.unlocked ? "هذه البوابة تستجيب لمسارك الحالي. يمكنك متابعة مهامها من منطقة الاستكشاف." : selected.unlockHintAr}</p><div className="world-map-progress"><span>المهام</span><strong>{selected.completedQuests} / {selected.questCount}</strong><div><i style={{ width: `${selected.questCount ? Math.min(100, selected.completedQuests / selected.questCount * 100) : 0}%` }} /></div></div>{selected.unlocked && <button className="button" disabled={completeNode.isPending} onClick={() => completeNode.mutate({ nodeId: selected.id })}>{selected.completed ? "العقدة محفوظة" : "تثبيت الاكتشاف"}</button>}</> : <div className="world-map-empty"><MapPinned size={25} /><h2>اختر بوابة</h2><p>اضغط على أي عالم لمعرفة حالته ومساره.</p></div>}</aside></section>
  </main></WorldShell>;
}
