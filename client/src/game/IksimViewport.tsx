import { useEffect, useRef } from "react";
import Phaser from "phaser";
import { gameEventBus } from "./eventBus";
import type { WorldMapPayload } from "./types";
import BootScene from "./scenes/BootScene";
import WorldMapScene from "./scenes/WorldMapScene";

export default function IksimViewport({ payload, onWorldSelect, onLockedClick }: { payload: WorldMapPayload; onWorldSelect: (worldId: string) => void; onLockedClick: (worldId: string, hint: string) => void }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const callbacksRef = useRef({ onWorldSelect, onLockedClick });
  callbacksRef.current = { onWorldSelect, onLockedClick };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const onSelect = ({ worldId }: { worldId: string }) => callbacksRef.current.onWorldSelect(worldId);
    const onLocked = ({ worldId, hintAr }: { worldId: string; hintAr: string }) => callbacksRef.current.onLockedClick(worldId, hintAr);
    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: host,
      width: "100%",
      height: "100%",
      backgroundColor: "#080d1d",
      render: { antialias: true, pixelArt: false },
      scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [BootScene, WorldMapScene],
    };
    gameRef.current = new Phaser.Game(config);
    const unsubscribeSelect = gameEventBus.on("world:select", onSelect);
    const unsubscribeLocked = gameEventBus.on("world:locked-click", onLocked);
    const sync = window.setTimeout(() => gameEventBus.emit("map:sync", payload), 80);
    return () => {
      window.clearTimeout(sync);
      unsubscribeSelect();
      unsubscribeLocked();
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  useEffect(() => { gameEventBus.emit("map:sync", payload); }, [payload]);
  return <div ref={hostRef} className="iksim-viewport" aria-label="خريطة عوالم إقسم" />;
}
