import Phaser from "phaser";
import { gameEventBus } from "../eventBus";
import type { WorldMapPayload, WorldNode } from "../types";

const MAP_WIDTH = 1500;
const MAP_HEIGHT = 900;

export default class WorldMapScene extends Phaser.Scene {
  private payload: WorldMapPayload | null = null;
  private nodeLayer?: Phaser.GameObjects.Container;
  private mapRoot?: Phaser.GameObjects.Container;
  private mapGraphics?: Phaser.GameObjects.Graphics;
  private dragStart?: { x: number; y: number; cameraX: number; cameraY: number };
  private zoom = 1;

  constructor() { super("WorldMapScene"); }

  create() {
    this.cameras.main.setBackgroundColor("#080d1d");
    this.mapRoot = this.add.container(0, 0);
    const backgroundKey = this.scale.width < 700 ? "world-map-bg-mobile" : "world-map-bg-desktop";
    const background = this.add.image(MAP_WIDTH / 2, MAP_HEIGHT / 2, backgroundKey)
      .setDisplaySize(MAP_WIDTH, MAP_HEIGHT)
      .setAlpha(0.58);
    this.mapRoot.add(background);
    this.mapGraphics = this.add.graphics();
    this.mapRoot.add(this.mapGraphics);
    this.nodeLayer = this.add.container(0, 0);
    this.mapRoot.add(this.nodeLayer);
    this.add.image(MAP_WIDTH / 2, MAP_HEIGHT / 2, "iksim-mark").setAlpha(0.045).setDisplaySize(460, 460);
    this.installGestures();
    gameEventBus.on("map:sync", payload => { this.payload = payload; this.renderMap(); });
    gameEventBus.on("audio:set-muted", () => undefined);
    gameEventBus.emit("scene:ready");
  }

  private installGestures() {
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (pointer.leftButtonDown()) this.dragStart = { x: pointer.x, y: pointer.y, cameraX: this.cameras.main.scrollX, cameraY: this.cameras.main.scrollY };
    });
    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (!this.dragStart || !pointer.isDown) return;
      this.cameras.main.scrollX = this.dragStart.cameraX - (pointer.x - this.dragStart.x) / this.zoom;
      this.cameras.main.scrollY = this.dragStart.cameraY - (pointer.y - this.dragStart.y) / this.zoom;
    });
    this.input.on("pointerup", () => { this.dragStart = undefined; });
    this.input.on("wheel", (_pointer: Phaser.Input.Pointer, _objects: unknown[], _dx: number, dy: number) => {
      this.zoom = Phaser.Math.Clamp(this.zoom - dy * 0.0008, 0.72, 1.45);
      this.mapRoot?.setScale(this.zoom);
    });
  }

  private renderMap() {
    if (!this.payload || !this.mapGraphics || !this.nodeLayer) return;
    this.mapGraphics.clear();
    this.nodeLayer.removeAll(true);
    const nodes = this.payload.worlds;
    const positions = nodes.map(node => ({ node, x: node.x * MAP_WIDTH, y: node.y * MAP_HEIGHT }));
    this.mapGraphics.lineStyle(2, 0x6d62b7, 0.25);
    positions.slice(0, -1).forEach((current, index) => {
      const next = positions[index + 1];
      this.mapGraphics!.lineBetween(current.x, current.y, next.x, next.y);
    });
    positions.forEach(({ node, x, y }) => this.addWorldNode(node, x, y));
  }

  private addWorldNode(node: WorldNode, x: number, y: number) {
    const radius = node.tier === "tier1" ? 38 : 31;
    const group = this.add.container(x, y).setSize(radius * 2.3, radius * 2.3).setInteractive({ useHandCursor: true });
    const glow = this.add.circle(0, 0, radius + 15, node.unlocked ? 0x7767b5 : 0x33415f, node.unlocked ? 0.12 : 0.08);
    const ring = this.add.circle(0, 0, radius, node.unlocked ? 0x1d2b54 : 0x151e36, 0.98);
    ring.setStrokeStyle(2, node.unlocked ? 0x9a8bea : 0x61708d, node.unlocked ? 0.9 : 0.5);
    const gate = this.add.image(0, 0, node.unlocked ? "gate-open-aura" : "gate-locked-seal")
      .setDisplaySize(radius * 2.15, radius * 2.15)
      .setAlpha(node.unlocked ? 0.82 : 0.9);
    const label = this.add.text(0, radius + 15, node.nameAr, { color: node.unlocked ? "#e9edf5" : "#7f90ae", fontFamily: "Tajawal, sans-serif", fontSize: "16px", align: "center", rtl: true }).setOrigin(0.5, 0);
    const count = this.add.text(0, 2, `${node.completedQuests}/${node.questCount}`, { color: node.unlocked ? "#cfc4ff" : "#71809e", fontFamily: "Tajawal, sans-serif", fontSize: "13px" }).setOrigin(0.5);
    const hasOpenQuest = node.unlocked && node.completedQuests < node.questCount;
    const questMarker = hasOpenQuest
      ? this.add.image(radius - 4, -radius + 4, "quest-marker-pulse").setDisplaySize(24, 24)
      : undefined;
    group.add([glow, ring, gate, count, label, ...(questMarker ? [questMarker] : [])]);
    if (questMarker) {
      this.tweens.add({ targets: questMarker, alpha: 0.35, scale: 0.8, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
    group.on("pointerover", () => ring.setStrokeStyle(3, 0x71d7e4, 1));
    group.on("pointerout", () => ring.setStrokeStyle(2, node.unlocked ? 0x9a8bea : 0x61708d, node.unlocked ? 0.9 : 0.5));
    group.on("pointerup", () => {
      if (node.unlocked) gameEventBus.emit("world:select", { worldId: node.id });
      else gameEventBus.emit("world:locked-click", { worldId: node.id, hintAr: node.unlockHintAr });
    });
    this.nodeLayer?.add(group);
  }
}
