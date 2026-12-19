export type WorldTier = "tier1" | "tier2";

export interface WorldNode {
  id: string;
  nameAr: string;
  tier: WorldTier;
  unlocked: boolean;
  unlockHintAr: string;
  x: number;
  y: number;
  questCount: number;
  completedQuests: number;
  completed?: boolean;
}

export interface WorldMapPayload {
  iksimId: string;
  rtl: boolean;
  muted: boolean;
  worlds: WorldNode[];
  selectedWorldId?: string | null;
}

export type GameToReactEvents = {
  "world:select": { worldId: string };
  "world:locked-click": { worldId: string; hintAr: string };
  "scene:ready": undefined;
};

export type ReactToGameEvents = {
  "map:sync": WorldMapPayload;
  "audio:set-muted": { muted: boolean };
  "map:zoom": { direction: "in" | "out" | "reset" };
};
