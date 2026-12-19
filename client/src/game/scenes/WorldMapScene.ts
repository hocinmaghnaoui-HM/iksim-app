import Phaser from "phaser";
import { gameEventBus } from "../eventBus";
import { playGameSfx } from "../audio";
import type { WorldMapPayload, WorldNode } from "../types";

const MAP_WIDTH = 1500;
const MAP_HEIGHT = 900;
const MIN_ZOOM = 0.44;
const MAX_ZOOM = 1.35;

type DragStart = { x: number; y: number; cameraX: number; cameraY: number; moved: boolean };

export default class WorldMapScene extends Phaser.Scene {
  private payload: WorldMapPayload | null = null;
  private nodeLayer?: Phaser.GameObjects.Container;
  private routeLayer?: Phaser.GameObjects.Container;
  private mapRoot?: Phaser.GameObjects.Container;
  private mapGraphics?: Phaser.GameObjects.Graphics;
  private background?: Phaser.GameObjects.Image;
  private dragStart?: DragStart;
  private pinchDistance?: number;
  private zoom = 1;
  private baseZoom = 1;
  private muted = true;
  private reducedMotion = false;
  private unsubscribe: Array<() => void> = [];

  constructor() { super("WorldMapScene"); }

  create() {
    this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.cameras.main.setBackgroundColor("#080d1d");
    this.mapRoot = this.add.container(0, 0);
    this.background = this.add.image(MAP_WIDTH / 2, MAP_HEIGHT / 2, this.backgroundKey())
      .setDisplaySize(MAP_WIDTH, MAP_HEIGHT)
      .setAlpha(0.58);
    this.mapRoot.add(this.background);
    this.addStarfield();
    this.mapGraphics = this.add.graphics();
    this.mapRoot.add(this.mapGraphics);
    this.routeLayer = this.add.container(0, 0);
    this.mapRoot.add(this.routeLayer);
    this.nodeLayer = this.add.container(0, 0);
    this.mapRoot.add(this.nodeLayer);
    this.mapRoot.add(this.add.image(MAP_WIDTH / 2, MAP_HEIGHT / 2, "iksim-mark").setAlpha(0.045).setDisplaySize(460, 460));

    this.installGestures();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.resizeMap, this);
    this.unsubscribe = [
      gameEventBus.on("map:sync", payload => {
        this.payload = payload;
        this.muted = payload.muted;
        this.renderMap();
      }),
      gameEventBus.on("audio:set-muted", ({ muted }) => { this.muted = muted; }),
      gameEventBus.on("map:zoom", ({ direction }) => this.zoomMap(direction)),
    ];
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribe.forEach(unsubscribe => unsubscribe());
      this.unsubscribe = [];
      this.scale.off(Phaser.Scale.Events.RESIZE, this.resizeMap, this);
    });
    this.resizeMap();
    gameEventBus.emit("scene:ready");
  }

  private backgroundKey() {
    return this.scale.width < 700 ? "world-map-bg-mobile" : "world-map-bg-desktop";
  }

  private addStarfield() {
    if (!this.mapRoot) return;
    for (let index = 0; index < 38; index += 1) {
      const x = (index * 397 + 83) % MAP_WIDTH;
      const y = (index * 251 + 47) % MAP_HEIGHT;
      const star = this.add.circle(x, y, index % 7 === 0 ? 1.8 : 1.1, index % 4 === 0 ? 0x9fdff1 : 0xd8d2ff, 0.28 + (index % 5) * 0.08);
      this.mapRoot.add(star);
      if (!this.reducedMotion && index % 3 === 0) {
        this.tweens.add({ targets: star, alpha: 0.16, duration: 1700 + index * 24, yoyo: true, repeat: -1, delay: index * 35, ease: "Sine.easeInOut" });
      }
    }
  }

  private resizeMap() {
    if (!this.mapRoot) return;
    this.background?.setTexture(this.backgroundKey());
    const width = Math.max(1, this.scale.width);
    this.baseZoom = Phaser.Math.Clamp(width / MAP_WIDTH, MIN_ZOOM, 0.86);
    this.zoom = this.baseZoom;
    this.cameras.main.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT);
    this.cameras.main.setZoom(this.zoom).centerOn(MAP_WIDTH / 2, MAP_HEIGHT / 2);
  }

  private installGestures() {
    this.input.addPointer(1);
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      const activePointers = this.activePointers();
      if (activePointers.length >= 2) {
        this.dragStart = undefined;
        this.pinchDistance = this.pointerDistance(activePointers[0], activePointers[1]);
        return;
      }
      if (pointer.leftButtonDown()) {
        this.dragStart = { x: pointer.x, y: pointer.y, cameraX: this.cameras.main.scrollX, cameraY: this.cameras.main.scrollY, moved: false };
      }
    });
    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      const activePointers = this.activePointers();
      if (activePointers.length >= 2) {
        const nextDistance = this.pointerDistance(activePointers[0], activePointers[1]);
        if (this.pinchDistance) this.setZoom(this.zoom * (nextDistance / this.pinchDistance));
        this.pinchDistance = nextDistance;
        return;
      }
      if (!this.dragStart || !pointer.isDown) return;
      const deltaX = pointer.x - this.dragStart.x;
      const deltaY = pointer.y - this.dragStart.y;
      if (Math.hypot(deltaX, deltaY) > 8) this.dragStart.moved = true;
      this.cameras.main.scrollX = this.dragStart.cameraX - deltaX / this.zoom;
      this.cameras.main.scrollY = this.dragStart.cameraY - deltaY / this.zoom;
    });
    this.input.on("pointerup", () => {
      this.dragStart = undefined;
      if (this.activePointers().length < 2) this.pinchDistance = undefined;
    });
    this.input.on("pointerupoutside", () => { this.dragStart = undefined; this.pinchDistance = undefined; });
    this.input.on("wheel", (_pointer: Phaser.Input.Pointer, _objects: unknown[], _dx: number, dy: number) => {
      this.setZoom(this.zoom * (dy < 0 ? 1.08 : 0.92));
    });
  }

  private activePointers() {
    return this.input.manager.pointers.filter(pointer => pointer.isDown);
  }

  private pointerDistance(first: Phaser.Input.Pointer, second: Phaser.Input.Pointer) {
    return Phaser.Math.Distance.Between(first.x, first.y, second.x, second.y);
  }

  private setZoom(nextZoom: number) {
    this.zoom = Phaser.Math.Clamp(nextZoom, this.baseZoom, MAX_ZOOM);
    this.cameras.main.setZoom(this.zoom);
  }

  private zoomMap(direction: "in" | "out" | "reset") {
    if (direction === "reset") {
      this.zoom = this.baseZoom;
      this.cameras.main.resetFX().setZoom(this.zoom).centerOn(MAP_WIDTH / 2, MAP_HEIGHT / 2);
      return;
    }
    this.setZoom(this.zoom * (direction === "in" ? 1.16 : 0.86));
  }

  private focusWorld(x: number, y: number) {
    const camera = this.cameras.main;
    camera.resetFX();
    this.setZoom(Math.min(MAX_ZOOM, Math.max(this.zoom, this.baseZoom * 1.28)));
    camera.pan(x, y, 380, "Sine.easeInOut", true);
  }

  private renderMap() {
    if (!this.payload || !this.mapGraphics || !this.nodeLayer || !this.routeLayer) return;
    this.tweens.killAll();
    this.mapGraphics.clear();
    this.routeLayer.removeAll(true);
    this.nodeLayer.removeAll(true);

    const positions = this.payload.worlds.map(node => ({ node, x: node.x * MAP_WIDTH, y: node.y * MAP_HEIGHT }));
    positions.slice(0, -1).forEach((current, index) => {
      const next = positions[index + 1];
      const routeColor = current.node.unlocked && next.node.unlocked ? 0x71d7e4 : 0x7767b5;
      this.mapGraphics!.lineStyle(8, routeColor, 0.07).lineBetween(current.x, current.y, next.x, next.y);
      this.mapGraphics!.lineStyle(1.5, routeColor, 0.3).lineBetween(current.x, current.y, next.x, next.y);
      if (!this.reducedMotion) {
        const spark = this.add.circle(current.x, current.y, 3.2, routeColor, 0.85);
        this.routeLayer!.add(spark);
        this.tweens.add({ targets: spark, x: next.x, y: next.y, alpha: 0.25, duration: 2200 + index * 260, repeat: -1, yoyo: true, ease: "Sine.easeInOut" });
      }
    });
    positions.forEach(({ node, x, y }) => this.addWorldNode(node, x, y));
  }

  private addWorldNode(node: WorldNode, x: number, y: number) {
    const radius = node.tier === "tier1" ? 38 : 31;
    const selected = node.id === this.payload?.selectedWorldId;
    const group = this.add.container(x, y).setSize(radius * 2.7, radius * 2.7).setInteractive({ useHandCursor: true });
    const glow = this.add.circle(0, 0, radius + 17, node.unlocked ? 0x7767b5 : 0x33415f, node.unlocked ? 0.13 : 0.08);
    const ring = this.add.circle(0, 0, radius, node.unlocked ? 0x1d2b54 : 0x151e36, 0.98);
    ring.setStrokeStyle(selected ? 3 : 2, selected ? 0x71d7e4 : node.unlocked ? 0x9a8bea : 0x61708d, selected ? 1 : node.unlocked ? 0.9 : 0.5);
    const gate = this.add.image(0, 0, node.unlocked ? "gate-open-aura" : "gate-locked-seal")
      .setDisplaySize(radius * 2.15, radius * 2.15)
      .setAlpha(node.unlocked ? 0.9 : 0.9);
    const label = this.add.text(0, radius + 17, node.nameAr, {
      color: node.unlocked ? "#e9edf5" : "#8f9db7",
      fontFamily: "Tajawal, sans-serif",
      fontSize: "16px",
      align: "center",
      rtl: true,
      stroke: "#080d1d",
      strokeThickness: 3,
    }).setOrigin(0.5, 0);
    const count = this.add.text(0, 2, `${node.completedQuests}/${node.questCount}`, {
      color: node.unlocked ? "#d8d0ff" : "#8996ae",
      fontFamily: "Tajawal, sans-serif",
      fontSize: "13px",
      stroke: "#080d1d",
      strokeThickness: 2,
    }).setOrigin(0.5);
    const questMarker = node.unlocked && node.completedQuests < node.questCount
      ? this.add.image(radius - 4, -radius + 4, "quest-marker-pulse").setDisplaySize(25, 25)
      : undefined;
    const selectionHalo = selected
      ? this.add.circle(0, 0, radius + 12).setFillStyle(0x71d7e4, 0.035).setStrokeStyle(2, 0x71d7e4, 0.9)
      : undefined;
    group.add([glow, ...(selectionHalo ? [selectionHalo] : []), ring, gate, count, label, ...(questMarker ? [questMarker] : [])]);

    if (!this.reducedMotion && node.unlocked) {
      this.tweens.add({ targets: glow, alpha: 0.24, scale: 1.12, duration: selected ? 780 : 1450, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      if (selected && selectionHalo) this.tweens.add({ targets: selectionHalo, alpha: 0.22, scale: 1.14, duration: 980, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      if (questMarker) this.tweens.add({ targets: questMarker, alpha: 0.38, scale: 0.82, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }

    let pressedAt: { x: number; y: number } | undefined;
    group.on("pointerdown", (pointer: Phaser.Input.Pointer) => { pressedAt = { x: pointer.x, y: pointer.y }; });
    group.on("pointerover", () => ring.setStrokeStyle(3, 0x71d7e4, 1));
    group.on("pointerout", () => ring.setStrokeStyle(selected ? 3 : 2, selected ? 0x71d7e4 : node.unlocked ? 0x9a8bea : 0x61708d, selected ? 1 : node.unlocked ? 0.9 : 0.5));
    group.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      const moved = pressedAt ? Phaser.Math.Distance.Between(pressedAt.x, pressedAt.y, pointer.x, pointer.y) > 10 : Boolean(this.dragStart?.moved);
      pressedAt = undefined;
      if (moved) return;
      this.focusWorld(x, y);
      playGameSfx(node.unlocked ? "select" : "locked", this.muted);
      if (node.unlocked) gameEventBus.emit("world:select", { worldId: node.id });
      else gameEventBus.emit("world:locked-click", { worldId: node.id, hintAr: node.unlockHintAr });
    });
    this.nodeLayer?.add(group);
  }
}
