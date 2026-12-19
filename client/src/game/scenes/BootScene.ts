import Phaser from "phaser";
import { gameEventBus } from "../eventBus";

export default class BootScene extends Phaser.Scene {
  constructor() { super("BootScene"); }

  preload() {
    this.load.image("iksim-mark", "/assets/icons/iksim-512.png");
    this.load.image("world-map-bg-desktop", "/assets/iksim/world-map/cosmic-map-bg-desktop.webp");
    this.load.image("world-map-bg-mobile", "/assets/iksim/world-map/cosmic-map-bg-mobile.webp");
    this.load.image("gate-locked-seal", "/assets/iksim/world-map/gate-locked-seal.svg");
    this.load.image("gate-open-aura", "/assets/iksim/world-map/gate-open-aura.svg");
    this.load.image("quest-marker-pulse", "/assets/iksim/world-map/quest-marker-pulse.svg");
  }

  create() {
    gameEventBus.emit("scene:ready");
    this.scene.start("WorldMapScene");
  }
}
