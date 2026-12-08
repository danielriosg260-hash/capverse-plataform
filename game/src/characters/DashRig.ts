import * as Phaser from 'phaser';
import type { RunState } from '../core/engine';

const clamp = Phaser.Math.Clamp;

/** Provisional original vector rig. Replace its layered parts with supplied art through the same anchor API. */
export class DashRig {
  readonly root: Phaser.GameObjects.Container;
  private body: Phaser.GameObjects.Graphics;
  private armLeft: Phaser.GameObjects.Graphics;
  private armRight: Phaser.GameObjects.Graphics;
  private legLeft: Phaser.GameObjects.Graphics;
  private legRight: Phaser.GameObjects.Graphics;
  private head: Phaser.GameObjects.Graphics;
  private dirt: Phaser.GameObjects.Image;
  private blink: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
  this.root = scene.add.container(0, 0).setDepth(5);
  this.body = scene.add.graphics(); this.armLeft = scene.add.graphics(); this.armRight = scene.add.graphics();
  this.legLeft = scene.add.graphics(); this.legRight = scene.add.graphics(); this.head = scene.add.graphics();
  const dirtArt = scene.make.graphics({ x: 0, y: 0 });
  dirtArt.fillStyle(0x554438, 1); dirtArt.fillCircle(7, 17, 3); dirtArt.fillCircle(30, 1, 2); dirtArt.fillEllipse(9, 43, 8, 5); dirtArt.fillEllipse(27, 31, 7, 4);
  dirtArt.generateTexture("dash-dirt-overlay", 38, 52); dirtArt.destroy();
  this.dirt = scene.add.image(0, 0, "dash-dirt-overlay").setOrigin(.5, 1); this.blink = scene.add.graphics();
  this.root.add([this.legLeft, this.legRight, this.armLeft, this.armRight, this.body, this.head, this.dirt, this.blink]);
  this.drawParts();
  }

  private drawParts(): void {
    const outline = 0x31242c;
    const limb = (g: Phaser.GameObjects.Graphics, x: number, color: number, sneaker: number): void => {
      g.lineStyle(11, outline, 1); g.beginPath(); g.moveTo(x, 6); g.lineTo(x * 0.85, 24); g.strokePath();
      g.lineStyle(7, color, 1); g.beginPath(); g.moveTo(x, 6); g.lineTo(x * 0.85, 24); g.strokePath();
      g.fillStyle(sneaker, 1); g.fillRoundedRect(x * 0.85 - 10, 20, 22, 10, 5);
      g.fillStyle(0xf7e8ce, 1); g.fillRoundedRect(x * 0.85 - 10, 28, 23, 3, 2);
      g.lineStyle(1, 0xfff8ec, .85); g.beginPath(); g.moveTo(x * .85 - 3, 22); g.lineTo(x * .85 + 5, 26); g.moveTo(x * .85 - 4, 25); g.lineTo(x * .85 + 4, 28); g.strokePath();
    };
    limb(this.legLeft, -8, 0xedd3a8, 0xf37352); limb(this.legRight, 8, 0xf4dfbc, 0x42b9b3);
    for (const [g, x, flip] of [[this.armLeft, -17, -1], [this.armRight, 17, 1]] as const) {
      g.lineStyle(10, outline, 1); g.beginPath(); g.moveTo(x, -13); g.lineTo(x + flip * 10, -1); g.strokePath();
      g.lineStyle(6, 0xf3d2a8, 1); g.beginPath(); g.moveTo(x, -13); g.lineTo(x + flip * 10, -1); g.strokePath();
      g.fillStyle(0xf7e9d4, 1); g.fillCircle(x + flip * 11, 0, 5); g.fillCircle(x + flip * 15, -1, 2.5);
    }
    this.body.fillStyle(outline, 1); this.body.fillRoundedRect(-20, -31, 40, 39, 15);
    this.body.fillStyle(0xf1c99c, 1); this.body.fillRoundedRect(-16, -29, 32, 34, 13);
    this.body.fillStyle(0x58a8a0, 1); this.body.fillRoundedRect(-16, -12, 32, 19, 8);
    this.body.fillStyle(0x283944, 1); this.body.fillRoundedRect(-16, -3, 32, 11, 4);
    this.body.fillStyle(0xffcb61, 1); this.body.fillCircle(0, -3, 4);
    // Expressive anthropomorphic cap face, textile brim, stitched crown and dimensional highlights.
    this.head.fillStyle(0x35242d, 1); this.head.fillEllipse(0, -39, 49, 39);
    this.head.fillStyle(0xe8aa66, 1); this.head.fillEllipse(0, -40, 44, 35);
    this.head.fillStyle(0xf4c17c, 1); this.head.fillEllipse(-6, -43, 24, 20);
    this.head.fillStyle(0x19404b, 1); this.head.fillEllipse(0, -49, 48, 18);
    this.head.fillStyle(0x287c80, 1); this.head.fillEllipse(-2, -54, 36, 20);
    this.head.fillStyle(0x48b9b0, .9); this.head.fillEllipse(-8, -59, 17, 7);
    this.head.lineStyle(1.4, 0xe2bf83, .85); this.head.beginPath(); this.head.moveTo(-12, -62); this.head.lineTo(-7, -54); this.head.lineTo(0, -53); this.head.strokePath();
    this.head.fillStyle(0xe9dfbd, 1); this.head.fillRoundedRect(6, -57, 10, 6, 2); this.head.lineStyle(1, 0x315052, 1); this.head.beginPath(); this.head.moveTo(9, -55); this.head.lineTo(13, -55); this.head.lineTo(13, -52); this.head.lineTo(9, -52); this.head.strokePath();
    for (const eyeX of [-8, 8]) { this.head.fillStyle(0xfff8e9, 1); this.head.fillEllipse(eyeX, -42, 10, 13); this.head.fillStyle(0x28374a, 1); this.head.fillCircle(eyeX + 1, -41, 3.5); this.head.fillStyle(0xffffff, 1); this.head.fillCircle(eyeX + 2, -42, 1.2); }
    this.head.lineStyle(2, 0x593348, 1); this.head.beginPath(); this.head.arc(0, -34, 5, .25, Math.PI - .25, false); this.head.strokePath();
    this.head.fillStyle(0xc77a52, .8); this.head.fillEllipse(-15, -35, 7, 3); this.head.fillEllipse(15, -35, 7, 3);
    this.blink.fillStyle(0xe8aa66, 1); this.blink.fillEllipse(-8, -41, 12, 7); this.blink.fillEllipse(8, -41, 12, 7);
    this.blink.lineStyle(1.5, 0x593348, 1); this.blink.beginPath(); this.blink.moveTo(-13, -41); this.blink.lineTo(-3, -41); this.blink.moveTo(3, -41); this.blink.lineTo(13, -41); this.blink.strokePath();
    this.blink.setVisible(false);
  }

  place(x: number, y: number, scale: number, state: RunState, time: number): void {
    const phase = time * (.012 + (state.speed ?? 14) * .00025);
    const running = state.status === "running";
    const jumpT = state.action === "jump" ? 1 - state.actionTime / .82 : 0;
    const airborne = state.action === "jump" ? Math.sin(clamp(jumpT, 0, 1) * Math.PI) : 0;
    const sliding = state.action === "slide", celebrating = state.status === "victory", defeated = state.status === "over";
    const dashLean = celebrating ? Math.sin(time * .007) * .09 : defeated ? -.75 : state.action === "dash" ? .22 : state.action === "stunned" ? -.18 : 0;
    this.root.setPosition(x, y - airborne * 76 * scale).setScale(scale * (sliding ? 1.12 : 1), scale * (sliding ? .72 : 1));
    this.root.setRotation(dashLean + (running ? Math.sin(phase * 2) * .035 : 0));
    this.body.y = Math.sin(phase * 2) * (running ? 1.2 : .6);
    this.head.y = this.body.y - Math.sin(phase) * .7;
    this.armLeft.rotation = celebrating ? -1.05 + Math.sin(time * .01) * .15 : running ? Math.sin(phase + Math.PI) * .62 : -.18;
    this.armRight.rotation = celebrating ? 1.05 - Math.sin(time * .01) * .15 : running ? Math.sin(phase) * .62 : .18;
    this.legLeft.rotation = celebrating ? -.18 : running ? Math.sin(phase) * .72 : defeated ? -.25 : 0;
    this.legRight.rotation = celebrating ? .18 : running ? Math.sin(phase + Math.PI) * .72 : defeated ? .25 : 0;
    this.blink.setVisible(!defeated && time % 4100 < 145);
    this.dirt.setAlpha(.18 + state.dirt * .0042).setScale(.72 + state.dirt * .004);
    this.root.setAlpha(state.invulnerability > 0 && Math.floor(time / 75) % 2 === 0 ? .48 : 1);
    this.root.setVisible(true);
  }
}
