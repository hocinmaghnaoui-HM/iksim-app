import { useEffect, useRef, useState } from "react";
import type Phaser from "phaser";
import { gameEventBus } from "./eventBus";
import type { WorldMapPayload } from "./types";

type ViewportProps = {
  payload: WorldMapPayload;
  onWorldSelect: (worldId: string) => void;
  onLockedClick: (worldId: string, hint: string) => void;
};

export default function IksimViewport({ payload, onWorldSelect, onLockedClick }: ViewportProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const payloadRef = useRef(payload);
  const callbacksRef = useRef({ onWorldSelect, onLockedClick });
  const [loadFailed, setLoadFailed] = useState(false);
  const [ready, setReady] = useState(false);
  payloadRef.current = payload;
  callbacksRef.current = { onWorldSelect, onLockedClick };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let syncFrame: number | null = null;
    const onSelect = ({ worldId }: { worldId: string }) => callbacksRef.current.onWorldSelect(worldId);
    const onLocked = ({ worldId, hintAr }: { worldId: string; hintAr: string }) => callbacksRef.current.onLockedClick(worldId, hintAr);
    const unsubscribeSelect = gameEventBus.on("world:select", onSelect);
    const unsubscribeLocked = gameEventBus.on("world:locked-click", onLocked);
    const unsubscribeReady = gameEventBus.on("scene:ready", () => {
      if (syncFrame !== null) window.cancelAnimationFrame(syncFrame);
      syncFrame = window.requestAnimationFrame(() => {
        syncFrame = null;
        setReady(true);
        gameEventBus.emit("map:sync", payloadRef.current);
      });
    });

    void Promise.all([
      import("phaser"),
      import("./scenes/BootScene"),
      import("./scenes/WorldMapScene"),
    ]).then(([phaserModule, bootModule, mapModule]) => {
      if (disposed) return;
      const PhaserRuntime = phaserModule.default;
      const config: Phaser.Types.Core.GameConfig = {
        type: PhaserRuntime.AUTO,
        parent: host,
        width: "100%",
        height: "100%",
        backgroundColor: "#080d1d",
        render: { antialias: true, pixelArt: false },
        scale: { mode: PhaserRuntime.Scale.RESIZE, autoCenter: PhaserRuntime.Scale.CENTER_BOTH },
        scene: [bootModule.default, mapModule.default],
      };
      gameRef.current = new PhaserRuntime.Game(config);
    }).catch(() => {
      if (!disposed) setLoadFailed(true);
    });

    return () => {
      disposed = true;
      if (syncFrame !== null) window.cancelAnimationFrame(syncFrame);
      unsubscribeSelect();
      unsubscribeLocked();
      unsubscribeReady();
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  useEffect(() => { gameEventBus.emit("map:sync", payload); }, [payload]);
  return <div ref={hostRef} className="iksim-viewport" aria-label="خريطة عوالم إقسم" aria-busy={!ready && !loadFailed}>
    {loadFailed && <p className="viewport-load-error" role="status">تعذر تحميل مشهد الخريطة. أعد تحميل الصفحة للمحاولة مجدداً.</p>}
  </div>;
}
