import * as Phaser from "phaser";
import { DashRig } from "../characters/DashRig";
import { advanceRun, createRun, dash, jump, moveLane, pauseRun, resumeRun, slide, startRun, activatePower, type Obstacle, type ObstacleKind, type PowerKind, type RunState } from "../core/engine";
import { GRAPHICS_PROFILES, type GraphicsQuality } from "../config/graphics";
import { RuxSpritePresenter } from "../characters/RuxSpritePresenter";
import type { RunEvent } from "../core/engine";

type Action = "start" | "retry" | "pause" | "left" | "right" | "jump" | "slide" | "dash" | "shield" | "magnet" | "clean" | "repair";
const VISIBLE_DISTANCE = 54;
const clamp = Phaser.Math.Clamp;

export class RunScene extends Phaser.Scene {
  private state: RunState = createRun();
  private backdrop!: Phaser.GameObjects.Image;
  private road!: Phaser.GameObjects.Image;
  private roadMotion!: Phaser.GameObjects.Graphics;
  private asphaltTile!: Phaser.GameObjects.TileSprite;
  private grainTile!: Phaser.GameObjects.TileSprite;
  private particles!: Phaser.GameObjects.Particles.ParticleEmitter;
  private dashRig!: DashRig;
  private ruxPresenter!: RuxSpritePresenter;
  private readonly hazardSprites: Phaser.GameObjects.Image[] = [];
  private readonly pickupSprites: Phaser.GameObjects.Image[] = [];
  private quality: GraphicsQuality = "low";
  private lastHudAt = 0;
  private pointerStart?: { x: number; y: number; at: number };
  private resizeHandler!: () => void;
  private seedCounter = 0;
  private lastWallTime = 0;
  private visualLane = 0;
  private lastRenderedMode: RunState["mode"] = "cap-run";
  private diagnosticOpen = false;
  private animationEvents: RunEvent[] = [];
  private frameSamples: number[] = [];
  private lastDiagnosticAt = 0;

  constructor(quality: GraphicsQuality = "low") { super("RunScene"); this.quality = quality; }
  getRunState(): RunState { return { ...this.state, obstacles: this.state.obstacles.map((item) => ({ ...item })), pickups: this.state.pickups.map((item) => ({ ...item })) }; }

  create(): void {
    this.roadMotion = this.add.graphics().setDepth(0);
    this.makeWorldTextures();
    this.asphaltTile = this.add.tileSprite(0, 0, 1, 1, "urban-asphalt").setOrigin(0, 0).setDepth(-1).setAlpha(this.quality === "low" ? .24 : .36);
    this.grainTile = this.add.tileSprite(0, 0, 1, 1, "urban-grain").setOrigin(0, 0).setDepth(0).setAlpha(this.quality === "low" ? .16 : .25);
    this.dashRig = new DashRig(this);
    this.ruxPresenter = new RuxSpritePresenter(this);
    this.particles = this.add.particles(0, 0, "spark", { lifespan: 360, speed: { min: 20, max: 90 }, scale: { start: .7, end: 0 }, quantity: 1, maxParticles: GRAPHICS_PROFILES[this.quality].particles, frequency: -1, tint: [0xffd073, 0x6de0ce, 0xf2795c], emitting: false }).setDepth(4);
    this.makeParticleTexture(); this.bindKeyboard(); this.buildEnvironment(); this.drawRoadStatic(); this.drawRoadMotion(0); this.drawObjects(0);
    this.resizeHandler = () => { this.buildEnvironment(); this.drawRoadStatic(); this.asphaltTile.setPosition(0, this.scale.height * .64).setSize(this.scale.width, this.scale.height * .36); this.grainTile.setPosition(0, this.scale.height * .64).setSize(this.scale.width, this.scale.height * .36); this.drawObjects(0); }; this.scale.on("resize", this.resizeHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.scale.off("resize", this.resizeHandler); this.game.events.off("capdash:action", this.onAction, this); this.input.off("pointerdown", this.onPointerDown, this); this.input.off("pointerup", this.onPointerUp, this); });
    this.game.events.on("capdash:action", this.onAction, this); this.input.on("pointerdown", this.onPointerDown, this); this.input.on("pointerup", this.onPointerUp, this);
    this.game.events.emit("capdash:ready", true); this.publishState([], true);
  }

  update(time: number, deltaMs: number): void {
    const wallNow = performance.now();
    const realDelta = this.lastWallTime > 0 ? Math.min(.2, Math.max(0, (wallNow - this.lastWallTime) / 1000)) : Math.min(.2, Math.max(0, deltaMs / 1000));
    this.lastWallTime = wallNow;
    let advanced = false;
    if (this.state.status === "running") {
      const result = advanceRun(this.state, realDelta); this.state = result.state; this.animationEvents.push(...result.events); advanced = true;
      if (result.events.length || wallNow - this.lastHudAt >= 125) this.publishState(result.events);
      if (this.state.mode !== this.lastRenderedMode) { this.lastRenderedMode = this.state.mode; this.drawRoadStatic(); }
    }
    if (advanced) { this.drawRoadMotion(time); this.drawObjects(time); }
    if (this.state.status !== "paused") this.drawPlayer(time, realDelta);
    if (this.diagnosticOpen) this.publishDiagnostics(realDelta, wallNow);
  }

  private makeParticleTexture(): void { if (this.textures.exists("spark")) return; const g = this.make.graphics({ x: 0, y: 0 }); g.fillStyle(0xffffff, 1); g.fillCircle(4, 4, 4); g.generateTexture("spark", 8, 8); g.destroy(); }
  private makeWorldTextures(): void {
    if (!this.textures.exists("urban-asphalt")) {
      const tile = this.make.graphics({ x: 0, y: 0 }); tile.fillStyle(0x92959a, .11); let seed = 23491;
      for (let index = 0; index < 42; index += 1) { seed = (seed * 1664525 + 1013904223) >>> 0; const x = seed % 96; seed = (seed * 1664525 + 1013904223) >>> 0; const y = seed % 96; tile.fillRoundedRect(x, y, 1 + seed % 5, 1, 1); }
      tile.generateTexture("urban-asphalt", 96, 96); tile.destroy();
    }
    if (!this.textures.exists("urban-grain")) {
      const grain = this.make.graphics({ x: 0, y: 0 }); let seed = 51937;
      const count = GRAPHICS_PROFILES[this.quality].grain * 3;
      for (let index = 0; index < count; index += 1) { seed = (seed * 1664525 + 1013904223) >>> 0; const x = seed % 256; seed = (seed * 1664525 + 1013904223) >>> 0; const y = seed % 128; grain.fillStyle(index % 4 ? 0xb9c4c1 : 0xf1ac77, index % 4 ? .22 : .36); grain.fillRoundedRect(x, y, 2 + index % 6, 1 + index % 2, 1); }
      grain.generateTexture("urban-grain", 256, 128); grain.destroy();
    }
    for (const [index, kind] of (["traffic-cone", "pothole", "paint-can", "oil-spill", "water-splash", "low-gate", "road-barrier", "parked-van", "laundry-line", "roof-gap", "suspended-sign"] as const).entries()) {
      const key = `urban-hazard-${kind}`; if (this.textures.exists(key)) continue;
      const art = this.make.graphics({ x: 0, y: 0 });
      this.drawHazard(art, { id: index, lane: 0, kind, distance: 0, cleared: false }, 80, 86.4, 160, 120, 0);
      art.generateTexture(key, 160, 120); art.destroy();
    }
    if (!this.textures.exists("urban-pickup-coin")) {
      const coin = this.make.graphics({ x: 0, y: 0 }); coin.fillStyle(0xffb941, .2); coin.fillCircle(24, 24, 23); coin.fillStyle(0x342c32, 1); coin.fillEllipse(26, 26, 23, 34); coin.fillStyle(0xffc85e, 1); coin.fillEllipse(22, 22, 21, 32); coin.lineStyle(2, 0xfff1bf, 1); coin.strokeEllipse(22, 22, 11, 24); coin.fillStyle(0xffffff, .9); coin.fillCircle(17, 11, 2); coin.generateTexture("urban-pickup-coin", 48, 48); coin.destroy();
      const power = this.make.graphics({ x: 0, y: 0 }); power.fillStyle(0x72e0c5, .2); power.fillCircle(24, 24, 23); power.fillStyle(0x1a5657, 1); power.fillCircle(24, 24, 17); power.lineStyle(3, 0xa5f4dc, 1); power.strokeCircle(24, 24, 12); power.fillStyle(0xf7efd6, 1); power.fillCircle(24, 24, 4); power.generateTexture("urban-pickup-power", 48, 48); power.destroy();
    }
  }
  private bindKeyboard(): void {
    const keyboard = this.input.keyboard; if (!keyboard) return;
    const bind = (code: string, action: Action) => keyboard.on(`keydown-${code}`, (event: KeyboardEvent) => { if (event.repeat) return; if (["SPACE", "UP", "DOWN"].includes(code)) event.preventDefault(); this.onAction(action); });
    bind("LEFT", "left"); bind("A", "left"); bind("RIGHT", "right"); bind("D", "right"); bind("SPACE", "jump"); bind("UP", "jump"); bind("DOWN", "slide"); bind("SHIFT", "dash");
    bind("ONE", "shield"); bind("TWO", "magnet"); bind("THREE", "clean"); bind("FOUR", "repair"); keyboard.on("keydown-ESC", () => this.onAction("pause")); keyboard.on("keydown-P", () => this.onAction("pause"));
    keyboard.on("keydown-F3", (event: KeyboardEvent) => { event.preventDefault(); this.diagnosticOpen = !this.diagnosticOpen; this.game.events.emit("capdash:diagnostics-toggle", this.diagnosticOpen); });
  }
  private onAction = (action: Action): void => {
    const previous = this.state;
    if (action === "jump" || action === "dash") this.game.events.emit("capdash:sound", action);
    if (action === "start") this.state = startRun(this.state);
    else if (action === "retry") { this.seedCounter += 1; this.state = startRun(createRun((Date.now() + this.seedCounter * 1009) >>> 0)); }
    else if (action === "pause") this.state = this.state.status === "paused" ? resumeRun(this.state) : pauseRun(this.state);
    else if (action === "left" || action === "right") this.state = moveLane(this.state, action === "left" ? -1 : 1);
    else if (action === "jump") this.state = jump(this.state); else if (action === "slide") this.state = slide(this.state); else if (action === "dash") this.state = dash(this.state);
    else if (["shield", "magnet", "clean", "repair"].includes(action)) { const result = activatePower(this.state, action as PowerKind); this.state = result.state; if (result.events.length) { this.animationEvents.push(...result.events); this.publishState(result.events, true); } }
    if (action === "retry") { this.ruxPresenter.reset(); this.animationEvents = []; this.visualLane = 0; this.lastRenderedMode = this.state.mode; this.drawRoadStatic(); }
    if (previous !== this.state) { this.lastWallTime = performance.now(); this.publishState([], true); this.drawObjects(0); }
  };
  private onPointerDown = (pointer: Phaser.Input.Pointer): void => { this.pointerStart = { x: pointer.x, y: pointer.y, at: pointer.downTime }; };
  private onPointerUp = (pointer: Phaser.Input.Pointer): void => {
    if (!this.pointerStart || this.state.status !== "running") return;
    const dx = pointer.x - this.pointerStart.x, dy = pointer.y - this.pointerStart.y, elapsed = pointer.upTime - this.pointerStart.at; this.pointerStart = undefined;
    if (elapsed > 550) return;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) this.onAction("jump"); else if (Math.abs(dx) > Math.abs(dy)) this.onAction(dx < 0 ? "left" : "right"); else this.onAction(dy < 0 ? "jump" : "slide");
  };
  private publishState(events: unknown[], force = false): void { this.lastHudAt = this.time.now; this.game.events.emit("capdash:state", this.state, events, force); }
  private publishDiagnostics(deltaSeconds: number, now: number): void {
    this.frameSamples.push(deltaSeconds * 1000); if (this.frameSamples.length > 120) this.frameSamples.shift();
    if (now - this.lastDiagnosticAt < 250) return;
    this.lastDiagnosticAt = now;
    const sorted = [...this.frameSamples].sort((a, b) => a - b);
    const average = sorted.reduce((sum, sample) => sum + sample, 0) / Math.max(1, sorted.length);
    this.game.events.emit("capdash:diagnostics", {
      fps: this.game.loop.actualFps,
      averageFps: average > 0 ? 1000 / average : 0,
      frameMs: deltaSeconds * 1000,
      p95Ms: sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * .95))] ?? 0,
      peakMs: Math.max(0, ...this.frameSamples),
      renderer: this.game.renderer.type === Phaser.WEBGL ? "WebGL" : this.game.renderer.type === Phaser.CANVAS ? "Canvas" : "Headless",
      resolution: `${this.game.canvas.width}×${this.game.canvas.height}`,
      dpr: window.devicePixelRatio || 1,
      quality: this.quality,
      objects: this.children.length,
      particles: this.particles.getAliveParticleCount(),
      speed: this.state.speed,
      deltaMs: deltaSeconds * 1000,
      elapsed: this.state.elapsed,
      distance: this.state.distance,
      mode: this.state.mode.toUpperCase(),
    });
  }

  private buildEnvironment(): void {
    const w = this.scale.width, h = this.scale.height, g = this.make.graphics({ x: 0, y: 0 });
    // Warm, readable twilight and layered city haze.
    for (let i = 0; i < 12; i++) { const t = i / 11; const color = Phaser.Display.Color.Interpolate.ColorWithColor(Phaser.Display.Color.HexStringToColor("#273f5c"), Phaser.Display.Color.HexStringToColor("#f1a66f"), 11, i); g.fillStyle(Phaser.Display.Color.GetColor(color.r, color.g, color.b), 1); g.fillRect(0, h * t / 1.65, w, h / 17 + 2); }
    g.fillStyle(0xffd195, .22); g.fillCircle(w * .79, h * .29, h * .085); g.fillStyle(0xffe8bd, .35); g.fillCircle(w * .79, h * .29, h * .05);
    // Distant skyline silhouettes.
    let seed = 43102; const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let layer = 0; layer < 3; layer++) {
      let x = -12; const base = h * (.59 + layer * .055), color = [0x526079, 0x394452, 0x29323a][layer]!; const alpha = [.48, .72, .96][layer]!;
      while (x < w + 20) {
        const bw = 34 + rand() * 85, bh = h * (.12 + rand() * (.2 + layer * .025)); g.fillStyle(color, alpha); g.fillRoundedRect(x, base - bh, bw, bh + h, 2);
        // Rooftop machinery, terraces and lit windows make the skyline legible.
        if (rand() > .48) { g.fillStyle(0x252d37, alpha); g.fillRect(x + bw * .62, base - bh - 11, bw * .22, 11); g.fillRect(x + bw * .14, base - bh - 6, bw * .16, 6); }
        const cols = Math.max(1, Math.floor(bw / 13)); for (let row = 0; row < bh / 17; row++) for (let col = 0; col < cols; col++) if (rand() > .41) { const warm = rand() > .5 ? 0xffd18a : 0x77c4c0; g.fillStyle(warm, alpha * (.34 + rand() * .48)); g.fillRoundedRect(x + 5 + col * 12, base - bh + 9 + row * 15, 5, 8, 1); }
        if (layer === 2 && bw > 55) { g.fillStyle(0xd36c68, .9); g.fillRoundedRect(x + 5, base - bh + 13, bw - 10, 9, 2); g.fillStyle(0xffd69e, .9); g.fillRect(x + 9, base - bh + 16, bw - 18, 2); }
        x += bw + 4;
      }
    }
    // Atmospheric street-level storefronts and raised sidewalk.
    const horizon = h * .63; g.fillStyle(0x343438, 1); g.fillRect(0, horizon, w, h * .1); g.fillStyle(0xe7a36b, 1); g.fillRect(0, horizon + h * .085, w, h * .012);
    for (let x = 10; x < w; x += Math.max(125, w * .16)) { g.fillStyle(0x202a32, .97); g.fillRoundedRect(x, horizon - h * .12, w * .11, h * .21, 4); g.fillStyle(0x52b7b0, .8); g.fillRoundedRect(x + 6, horizon - h * .08, w * .11 - 12, h * .042, 3); g.fillStyle(0xffc879, .72); g.fillRect(x + 8, horizon + h * .015, w * .11 - 16, h * .053); }
    // Street lamps and overhead wires.
    g.lineStyle(2, 0x242f39, .92); for (let x = w * .08; x < w; x += w * .29) { g.beginPath(); g.moveTo(x, horizon + 8); g.lineTo(x, h * .36); g.lineTo(x + 17, h * .35); g.strokePath(); g.fillStyle(0xffd187, .92); g.fillCircle(x + 15, h * .36, 4); g.fillStyle(0xffcd72, .14); g.fillCircle(x + 15, h * .37, 22); }
    g.lineStyle(1, 0x252936, .56); g.beginPath(); g.moveTo(0, h * .21); g.lineTo(w, h * .28); g.moveTo(0, h * .25); g.lineTo(w, h * .32); g.strokePath();
    this.backdrop?.destroy(); if (this.textures.exists("urban-backdrop")) this.textures.remove("urban-backdrop");
    g.generateTexture("urban-backdrop", w, h); g.destroy(); this.backdrop = this.add.image(0, 0, "urban-backdrop").setOrigin(0, 0).setDepth(-8);
    this.asphaltTile.setPosition(0, horizon).setSize(w, h - horizon);
    this.grainTile.setPosition(0, horizon).setSize(w, h - horizon);
    this.game.events.emit("capdash:viewport", { width: w, height: h });
  }

  private drawRoadStatic(): void {
    const w = this.scale.width, h = this.scale.height, horizon = h * .64, g = this.make.graphics({ x: 0, y: 0 });
    g.fillStyle(0x373b40, 1); g.fillRect(0, horizon, w, h - horizon);
    g.fillStyle(0x252d35, .8); g.fillRect(0, horizon, w, h * .022);
    if (this.state.mode === "cap-run") {
      g.fillStyle(0xe0a577, .8); g.fillRect(0, h * .98, w, h * .02);
    } else {
      // The major roadway geometry is static; only its small lane dashes animate.
      const center = w * .5, top = horizon + 3, bottom = h + 20, lane = w * .125;
      g.fillStyle(0x20272c, .65); g.fillPoints([new Phaser.Math.Vector2(center - lane * 1.55, top), new Phaser.Math.Vector2(center + lane * 1.55, top), new Phaser.Math.Vector2(center + lane * 3.15, bottom), new Phaser.Math.Vector2(center - lane * 3.15, bottom)], true, true);
      for (const edge of [-1, 1]) { g.lineStyle(3, 0xf0d9aa, .55); g.beginPath(); g.moveTo(center + edge * lane * .52, top); g.lineTo(center + edge * lane * 1.05, bottom); g.strokePath(); }
    }
    this.road?.destroy(); if (this.textures.exists("urban-road-static")) this.textures.remove("urban-road-static");
    g.generateTexture("urban-road-static", w, h); g.destroy(); this.road = this.add.image(0, 0, "urban-road-static").setOrigin(0, 0).setDepth(-2);
  }

  private drawRoadMotion(time: number): void {
    const w = this.scale.width, h = this.scale.height, horizon = h * .64, g = this.roadMotion; g.clear();
    this.asphaltTile.tilePositionY = this.state.distance * (this.state.mode === "cap-run" ? 7 : 13);
    this.grainTile.tilePositionY = this.state.distance * (this.state.mode === "cap-run" ? 4 : 9);
    if (this.state.mode === "cap-run") {
      const scroll = (this.state.distance * 11) % 110;
      for (let x = -110 + scroll; x < w + 110; x += 110) { g.fillStyle(0xe5d6b9, .72); g.fillRoundedRect(x, h * .81, 49, 6, 3); g.fillStyle(0xf0b579, .3); g.fillRoundedRect(x + 10, h * .87, 62, 2, 1); }
    } else {
      const center = w * .5, top = horizon + 3, bottom = h + 20, lane = w * .125;
      for (let index = 0; index < 7; index += 1) { const depth = ((index * 13 + this.state.distance * .6) % VISIBLE_DISTANCE) / VISIBLE_DISTANCE, y = top + depth * depth * (bottom - top), spread = lane * (.52 + depth * 1.4); g.fillStyle(0xe7d6b2, .35 + depth * .36); g.fillRoundedRect(center - spread, y, 4 + depth * 7, 1 + depth * 5, 2); g.fillRoundedRect(center + spread, y, 4 + depth * 7, 1 + depth * 5, 2); }
    }
  }

  private drawPlayer(time: number, deltaSeconds = 1 / 60): void {
    const w = this.scale.width, h = this.scale.height;
    let x: number, y: number, scale: number;
    if (this.state.mode === "cap-run") { x = w * .29; y = h * .82; scale = Math.min(1.7, h / 535); }
    else { this.visualLane += (this.state.lane - this.visualLane) * (1 - Math.exp(-14 * deltaSeconds)); const p = this.project(this.visualLane, .83); x = p.x; y = p.y; scale = Math.min(1.45, h / 620); }
    this.ruxPresenter.update(this.state, deltaSeconds, this.animationEvents); this.animationEvents = [];
    if (this.ruxPresenter.ready) { this.dashRig.root.setVisible(false); this.ruxPresenter.place(x, y + 30 * scale, scale * .28); }
    else { this.dashRig.root.setVisible(true); this.dashRig.place(x, y, scale, this.state, time); }
    if (this.state.action === "dash" && this.state.status === "running" && Math.floor(time / 125) !== Math.floor((time - deltaSeconds * 1000) / 125)) this.particles.emitParticleAt(x - 12, y - 20, 1);
  }

  private drawObjects(time: number): void {
    const w = this.scale.width, h = this.scale.height;
    let hazardIndex = 0;
    for (const obstacle of this.state.obstacles) {
      if (obstacle.cleared) continue;
      const delta = obstacle.distance - this.state.distance; if (delta < -2 || delta > VISIBLE_DISTANCE) continue;
      let x: number, y: number, objectWidth: number, objectHeight: number;
      if (this.state.mode === "cap-run") { x = w * .29 + delta * w * .014; y = h * .87; const s = .48 + Math.max(0, 1 - delta / VISIBLE_DISTANCE) * .78; objectWidth = w * .095 * s; objectHeight = h * .11 * s; }
      else { const depth = .83 * (1 - delta / VISIBLE_DISTANCE); if (depth < 0) continue; const p = this.project(obstacle.lane, depth); x = p.x; y = p.y; const s = .025 + depth * .12; objectWidth = w * s; objectHeight = h * s * .85; }
      const sprite = this.hazardSprites[hazardIndex] ?? this.add.image(x, y, `urban-hazard-${obstacle.kind}`).setOrigin(.5, 1).setDepth(2);
      this.hazardSprites[hazardIndex] = sprite;
      if (sprite.texture.key !== `urban-hazard-${obstacle.kind}`) sprite.setTexture(`urban-hazard-${obstacle.kind}`);
      sprite.setPosition(x, y).setScale(objectWidth / 160, objectHeight / 120).setVisible(true).setDepth(2 + (this.state.mode === "cap-rush" ? y / h * .01 : 0));
      hazardIndex += 1;
    }
    for (let index = hazardIndex; index < this.hazardSprites.length; index += 1) this.hazardSprites[index]!.setVisible(false);

    let pickupIndex = 0;
    for (const pickup of this.state.pickups) {
      if (pickup.collected) continue; const delta = pickup.distance - this.state.distance; if (delta < -2 || delta > VISIBLE_DISTANCE) continue;
      const x = this.state.mode === "cap-run" ? w * .29 + delta * w * .014 : this.project(pickup.lane, .83 * (1 - delta / VISIBLE_DISTANCE)).x;
      const y = this.state.mode === "cap-run" ? h * (.74 - (pickup.height ?? 0)) : this.project(pickup.lane, .83 * (1 - delta / VISIBLE_DISTANCE)).y - 18;
      const r = this.state.mode === "cap-run" ? Math.max(5, h * .012) : 4 + Math.max(0, 1 - delta / VISIBLE_DISTANCE) * 11;
      const key = pickup.kind === "coin" ? "urban-pickup-coin" : "urban-pickup-power";
      const sprite = this.pickupSprites[pickupIndex] ?? this.add.image(x, y, key).setDepth(3);
      this.pickupSprites[pickupIndex] = sprite;
      if (sprite.texture.key !== key) sprite.setTexture(key);
      const scale = r / 24;
      sprite.setPosition(x, y).setScale(scale).setRotation(pickup.kind === "coin" ? Math.sin(time * .004 + pickup.id) * .16 : 0).setVisible(true).setDepth(3);
      pickupIndex += 1;
    }
    for (let index = pickupIndex; index < this.pickupSprites.length; index += 1) this.pickupSprites[index]!.setVisible(false);
  }

  private drawHazard(g: Phaser.GameObjects.Graphics, o: Obstacle, x: number, ground: number, w: number, h: number, time: number): void {
    const base = ground + h * .28; g.fillStyle(0x11171b, .42); g.fillEllipse(x, base, w * 1.28, h * .3);
    switch (o.kind) {
      case "traffic-cone": {
        g.fillStyle(0x37353c, 1); g.fillRoundedRect(x - w * .48, base - h * .12, w * .96, h * .18, 3); g.fillStyle(0xf27848, 1); g.fillPoints([new Phaser.Math.Vector2(x - w * .3, base - h * .1), new Phaser.Math.Vector2(x + w * .3, base - h * .1), new Phaser.Math.Vector2(x + w * .09, base - h * .94), new Phaser.Math.Vector2(x - w * .09, base - h * .94)], true, true); g.fillStyle(0xffe1ad, .92); g.fillPoints([new Phaser.Math.Vector2(x - w * .22, base - h * .42), new Phaser.Math.Vector2(x + w * .22, base - h * .42), new Phaser.Math.Vector2(x + w * .17, base - h * .57), new Phaser.Math.Vector2(x - w * .17, base - h * .57)], true, true); g.lineStyle(1, 0xffb58d, .9); g.strokePoints([new Phaser.Math.Vector2(x - w * .09, base - h * .91), new Phaser.Math.Vector2(x + w * .09, base - h * .91)]); break;
      }
      case "roof-gap": {
        // Playtest marker for a jump hazard, not yet a physical terrain gap.
        g.fillStyle(0x080c10, 1); g.fillRoundedRect(x - w * .43, base - h * .23, w * .86, h * .22, 3);
        g.fillStyle(0xe7ac62, 1); g.fillRect(x - w * .45, base - h * .25, w * .08, h * .25); g.fillRect(x + w * .37, base - h * .25, w * .08, h * .25); break;
      }
      case "suspended-sign": {
        g.fillStyle(0x27313a, 1); g.fillRect(x - w * .42, base - h * .84, w * .04, h * .74); g.fillRect(x + w * .38, base - h * .84, w * .04, h * .74);
        g.fillStyle(0xe7ad5b, 1); g.fillRoundedRect(x - w * .40, base - h * .83, w * .8, h * .36, 4);
        g.fillStyle(0x26343d, 1); g.fillRect(x - w * .31, base - h * .73, w * .62, h * .15); break;
      }
      case "pothole": case "oil-spill": case "water-splash": {
        const color = o.kind === "pothole" ? 0x171c22 : o.kind === "oil-spill" ? 0x513d63 : 0x438d99; g.fillStyle(color, .95); g.fillEllipse(x, base - h * .07, w, h * .29); g.fillStyle(o.kind === "pothole" ? 0x080c10 : 0xb5e8dc, .35); g.fillEllipse(x - w * .13, base - h * .12, w * .34, h * .05); g.lineStyle(2, o.kind === "pothole" ? 0xb16d53 : 0xb6e4dc, .62); g.strokeEllipse(x, base - h * .07, w * .78, h * .2); if (o.kind === "pothole") { g.lineStyle(1, 0xa77760, .9); g.beginPath(); g.moveTo(x - w * .32, base - h * .16); g.lineTo(x - w * .42, base - h * .3); g.lineTo(x - w * .3, base - h * .28); g.moveTo(x + w * .29, base - h * .16); g.lineTo(x + w * .4, base - h * .3); g.strokePath(); } break;
      }
      case "paint-can": {
        g.fillStyle(0xd36f57, 1); g.fillRoundedRect(x - w * .34, base - h * .75, w * .68, h * .65, 4); g.fillStyle(0x31383b, 1); g.fillRoundedRect(x - w * .38, base - h * .78, w * .76, h * .14, 3); g.fillStyle(0xffd299, 1); g.fillRoundedRect(x - w * .25, base - h * .51, w * .5, h * .2, 3); g.fillStyle(0x65cabb, 1); g.fillEllipse(x + w * .4, base - h * .17, w * .55, h * .12); g.fillCircle(x + w * .56, base - h * .22, h * .09); break;
      }
      case "parked-van": {
        g.fillStyle(0x31484b, 1); g.fillRoundedRect(x - w * .48, base - h * .76, w * .96, h * .61, h * .12); g.fillStyle(0x90c4bd, 1); g.fillRoundedRect(x - w * .3, base - h * .69, w * .28, h * .23, 3); g.fillRoundedRect(x + w * .03, base - h * .69, w * .26, h * .23, 3); g.fillStyle(0xe1ac67, 1); g.fillCircle(x - w * .4, base - h * .2, h * .08); g.fillCircle(x + w * .4, base - h * .2, h * .08); g.fillStyle(0x1e2529, 1); g.fillCircle(x - w * .29, base - h * .13, h * .12); g.fillCircle(x + w * .29, base - h * .13, h * .12); g.fillStyle(0xd4d2be, 1); g.fillCircle(x - w * .29, base - h * .13, h * .05); g.fillCircle(x + w * .29, base - h * .13, h * .05); break;
      }
      case "low-gate": case "road-barrier": case "laundry-line": {
        if (o.kind === "laundry-line") { g.lineStyle(2, 0x302c36, .9); g.beginPath(); g.moveTo(x - w * .48, base - h * .8); g.lineTo(x + w * .48, base - h * .8); g.strokePath(); for (let i = 0; i < 4; i++) { const cx = x - w * .36 + i * w * .23, color = [0xe36a62, 0xe8be62, 0x69babc, 0xd88bcb][i]!; g.fillStyle(color, 1); g.fillPoints([new Phaser.Math.Vector2(cx - w * .1, base - h * .78), new Phaser.Math.Vector2(cx + w * .1, base - h * .78), new Phaser.Math.Vector2(cx + w * .08, base - h * (.34 + .04 * (i % 2))), new Phaser.Math.Vector2(cx - w * .08, base - h * .4)], true, true); } }
        else { g.fillStyle(0xd98152, 1); g.fillRoundedRect(x - w * .47, base - h * .52, w * .94, h * .42, 4); g.fillStyle(0xf1e0c2, .9); for (let i = 0; i < 4; i++) g.fillPoints([new Phaser.Math.Vector2(x - w * .42 + i * w * .23, base - h * .51), new Phaser.Math.Vector2(x - w * .3 + i * w * .23, base - h * .51), new Phaser.Math.Vector2(x - w * .23 + i * w * .23, base - h * .1), new Phaser.Math.Vector2(x - w * .35 + i * w * .23, base - h * .1)], true, true); g.fillStyle(0x30383c, 1); g.fillRoundedRect(x - w * .4, base - h * .1, w * .16, h * .18, 3); g.fillRoundedRect(x + w * .24, base - h * .1, w * .16, h * .18, 3); }
        break;
      }
    }
    if (this.state.mode === "cap-run" && o.kind !== "laundry-line" && o.kind !== "low-gate" && o.kind !== "road-barrier" && o.kind !== "parked-van" && o.kind !== "roof-gap" && o.kind !== "suspended-sign") { const shine = .35 + Math.sin(time * .012 + o.id) * .15; g.fillStyle(0xffcb79, shine * .4); g.fillCircle(x - w * .2, base - h * .7, h * .08); }
  }
  private project(lane: number, depth: number): { x: number; y: number } { const w = this.scale.width, h = this.scale.height, d = clamp(depth, 0, 1); return { x: w * .5 + lane * Phaser.Math.Linear(w * .05, w * .24, d), y: Phaser.Math.Linear(h * .65, h * .91, Math.pow(d, 1.35)) }; }
}
