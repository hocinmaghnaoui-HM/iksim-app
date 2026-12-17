import { ArrowLeft, Check, FastForward, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useLocation } from "wouter";
import type { PublicIksimUser } from "@/lib/iksimTypes";

type ExperienceStage = "echo" | "gateway";

type EchoScene = {
  eyebrow: string;
  title: string;
  subtitle: string;
  tone: string;
  symbols: string[];
  duration: number;
};

const scenes: EchoScene[] = [
  { eyebrow: "ما قبل السؤال", title: "قبل أن يكون للعالم اسم…", subtitle: "كان هناك سؤال.", tone: "question", symbols: ["·"], duration: 3600 },
  { eyebrow: "الطريق الأول", title: "كانت كل الطرق تسير نحو معنى واحد.", subtitle: "ثم ظهرت ثماني طرق لفهم الوجود.", tone: "paths", symbols: ["W", "I", "L", "E", "P", "M", "P", "V"], duration: 3600 },
  { eyebrow: "ولادة النواة", title: "من تفاعلها ظهرت The Core.", subtitle: "الطريق الذي يجعل العوالم تسمع بعضها.", tone: "core", symbols: ["◈", "◌", "◈"], duration: 3600 },
  { eyebrow: "الحضارات القديمة", title: "بنت الحضارات مدنها حولها.", subtitle: "حفظت، واختبرت، وسافرت، واختلفت.", tone: "civilizations", symbols: ["⌁", "⌂", "◇", "✦"], duration: 3600 },
  { eyebrow: "The Great Fragmentation", title: "انغلقت البوابات.", subtitle: "وانفصلت العوالم عن الذاكرة.", tone: "fracture", symbols: ["/", "\\", "⋮", "—"], duration: 3800 },
  { eyebrow: "الفرضية المفتوحة", title: "هل تحطمت النواة؟", subtitle: "أم أنها انقسمت بإرادتها؟", tone: "mystery", symbols: ["?", "◐", "?"], duration: 3600 },
  { eyebrow: "The First Echo", title: "لم تأتِ إجابة من العوالم.", subtitle: "جاءت استجابة.", tone: "echo", symbols: ["✦", "◉", "✦"], duration: 4000 },
];

function useAmbientAudio(enabled: boolean) {
  const contextRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<{ gain: GainNode; oscillators: OscillatorNode[] } | null>(null);

  useEffect(() => {
    return () => {
      nodesRef.current?.oscillators.forEach(node => node.stop());
      nodesRef.current?.gain.disconnect();
      void contextRef.current?.close();
    };
  }, []);

  useEffect(() => {
    if (!enabled && nodesRef.current) {
      nodesRef.current.oscillators.forEach(node => node.stop());
      nodesRef.current.gain.disconnect();
      nodesRef.current = null;
      void contextRef.current?.close();
      contextRef.current = null;
      return;
    }
    if (!enabled || nodesRef.current) return;
    const AudioContextConstructor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextConstructor) return;
    const context = new AudioContextConstructor();
    const gain = context.createGain();
    gain.gain.value = 0.018;
    gain.connect(context.destination);
    const oscillators = [
      { frequency: 55, type: "sine" as OscillatorType },
      { frequency: 82.4, type: "triangle" as OscillatorType },
    ].map(({ frequency, type }) => {
      const oscillator = context.createOscillator();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      oscillator.connect(gain);
      oscillator.start();
      return oscillator;
    });
    contextRef.current = context;
    nodesRef.current = { gain, oscillators };
    void context.resume();
  }, [enabled]);

  return nodesRef;
}

export default function FirstEchoExperience({ user, initialStage = "echo" }: { user: PublicIksimUser; initialStage?: ExperienceStage }) {
  const [, setLocation] = useLocation();
  const [stage, setStage] = useState<ExperienceStage>(initialStage);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  useAmbientAudio(audioEnabled);
  const scene = scenes[sceneIndex];
  const storageKey = useMemo(() => `iksim:first-echo:${user.id}`, [user.id]);

  const enterGateway = useCallback(() => {
    window.localStorage.setItem(storageKey, "gateway");
    setStage("gateway");
  }, [storageKey]);

  const skipEcho = useCallback(() => {
    window.localStorage.setItem(storageKey, "gateway");
    setStage("gateway");
  }, [storageKey]);

  const continueToWorld = useCallback(() => {
    window.localStorage.setItem(storageKey, "completed");
    setIsLeaving(true);
    window.setTimeout(() => setLocation("/"), 650);
  }, [setLocation, storageKey]);

  useEffect(() => {
    if (stage !== "echo") return;
    const timer = window.setTimeout(() => {
      if (sceneIndex >= scenes.length - 1) enterGateway();
      else setSceneIndex(value => value + 1);
    }, scene.duration);
    return () => window.clearTimeout(timer);
  }, [enterGateway, scene.duration, sceneIndex, stage]);

  useEffect(() => {
    if (stage !== "echo") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") skipEcho();
      if (event.key === " " || event.key === "Enter") setAudioEnabled(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [skipEcho, stage]);

  return (
    <main className={`first-echo first-echo-${stage} ${isLeaving ? "is-leaving" : ""}`} dir="rtl">
      <div className="echo-noise" aria-hidden="true" />
      <div className={`echo-aurora echo-aurora-${scene.tone}`} aria-hidden="true" />
      <div className="echo-stars" aria-hidden="true">{[...Array(18)].map((_, index) => <i key={index} style={{ "--star-index": index } as CSSProperties} />)}</div>

      <header className="echo-topbar">
        <div className="echo-brand"><img src="/assets/icons/iksim-192.png" alt="" /><span><strong>IKSIM</strong><small>A WORLD OF MINDS</small></span></div>
        <div className="echo-controls">
          <button type="button" className="echo-icon-button" onClick={() => setAudioEnabled(value => !value)} aria-label={audioEnabled ? "كتم الصوت" : "تشغيل الصوت"} title={audioEnabled ? "كتم الصوت" : "تشغيل الصوت"}>
            {audioEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
          {stage === "echo" && <button type="button" className="echo-skip" onClick={skipEcho}><FastForward size={14} /> تخطي المقدمة</button>}
        </div>
      </header>

      {stage === "echo" ? (
        <section className={`echo-stage echo-tone-${scene.tone}`} aria-live="polite">
          <div className="echo-orbit echo-orbit-one" aria-hidden="true" />
          <div className="echo-orbit echo-orbit-two" aria-hidden="true" />
          <div className="echo-constellation" aria-hidden="true">
            {scene.symbols.map((symbol, index) => <span key={`${symbol}-${index}`} style={{ "--symbol-index": index } as CSSProperties}>{symbol}</span>)}
          </div>
          <div className="echo-copy">
            <span className="echo-eyebrow"><i /> {scene.eyebrow}</span>
            <div className="echo-title-wrap"><h1 key={scene.title}>{scene.title}</h1><span className="echo-caret" /></div>
            <p key={scene.subtitle}>{scene.subtitle}</p>
            {sceneIndex === 0 && <div className="echo-title-mark">IKSIM <span>A WORLD OF MINDS</span></div>}
          </div>
          <div className="echo-progress" aria-label={`المشهد ${sceneIndex + 1} من ${scenes.length}`}>
            {scenes.map((_, index) => <i key={index} className={index <= sceneIndex ? "active" : ""} />)}
          </div>
          <div className="echo-caption">{sceneIndex === 4 ? "THE GREAT FRAGMENTATION" : sceneIndex === 6 ? "THE FIRST ECHO" : ""}</div>
        </section>
      ) : (
        <section className="gateway-stage" aria-labelledby="gateway-title">
          <div className="gateway-depth gateway-depth-one" aria-hidden="true" />
          <div className="gateway-depth gateway-depth-two" aria-hidden="true" />
          <div className="gateway-portal" aria-hidden="true">
            <span className="gateway-ring gateway-ring-one" /><span className="gateway-ring gateway-ring-two" /><span className="gateway-ring gateway-ring-three" />
            <span className="gateway-core"><img src="/assets/icons/iksim-512.png" alt="" /></span>
            <span className="gateway-ray ray-one" /><span className="gateway-ray ray-two" /><span className="gateway-ray ray-three" /><span className="gateway-ray ray-four" />
          </div>
          <div className="gateway-copy">
            <span className="echo-eyebrow"><i /> بوابة العالم · THE GATEWAY</span>
            <h1 id="gateway-title">البوابة تتذكّر وصولك.</h1>
            <p>لا تبحث عن الأقوى. إنها تبحث عن طريقة تفكيرك.</p>
            <button type="button" className="button gateway-enter" onClick={continueToWorld}>اقترب من البوابة <ArrowLeft size={18} /></button>
            <div className="gateway-note"><Check size={14} /> الخطوة التالية: Awakening Test</div>
          </div>
          <div className="gateway-footer"><span>FIRST ECHO COMPLETE</span><span>IKSIM · 01</span></div>
        </section>
      )}
    </main>
  );
}
