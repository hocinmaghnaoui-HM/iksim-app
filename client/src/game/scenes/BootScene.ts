import Phaser from "phaser";
import { gameEventBus } from "../eventBus";

export default class BootScene extends Phaser.Scene {
  constructor() { super("BootScene"); }

  preload() {
    this.load.image("iksim-mark", "/assets/icons/iksim-512.png");
  }

  create() {
    gameEventBus.emit("scene:ready");
    this.scene.start("WorldMapScene");
  }
}
