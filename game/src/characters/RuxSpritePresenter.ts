import * as Phaser from "phaser";
import type { RunEvent, RunState } from "../core/engine";
import { RuxAnimationMachine, type RuxAnimationCommand, type RuxView } from "./animation-machine";

interface ManifestFrame { name: string; page: string; pivot?: { x: number; y: number; normalizedX?: number; normalizedY?: number }; }
interface ManifestPage { id: string; image: string; atlasJson: string; frameNames: string[]; }
interface ManifestClip { frameCount: number; fps: number; loop: boolean; frames: ManifestFrame[]; }
interface ManifestView { pages: ManifestPage[]; clips: Record<string, ManifestClip>; }
interface RuxManifest { status: string; assetVersion: string; views: Partial<Record<RuxView, ManifestView>>; pivot?: { x: number; y: number }; }

const MANIFEST_URL = "/assets/characters/rux/metadata/rux-atlas.json";
const PIVOT_X = 192 / 384;
const PIVOT_Y = 352 / 384;

/** Optional sprite backend. The procedural DashRig remains visible until a complete, approved atlas is available. */
export class RuxSpritePresenter {
  private readonly machine = new RuxAnimationMachine();
  private manifestPromise?: Promise<RuxManifest | null>;
  private sprite?: Phaser.GameObjects.Sprite;
  private activeGroup?: string;
  private activeView?: RuxView;
  private generation = 0;
  private currentPosition = { x: 0, y: 0, scale: 1 };
  private currentCommand?: RuxAnimationCommand;
  private disposed = false;
  private readonly textureKeys = new Map<string, Set<string>>();
  private readonly animationKeys = new Set<string>();
  private readonly animationOwners = new Map<string, string>();
  private readonly pendingGroups = new Map<string, Promise<Set<string> | null>>();

  constructor(private readonly scene: Phaser.Scene) {
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy);
  }

  get ready(): boolean {
    return Boolean(this.sprite?.active && this.currentCommand && this.sprite.anims.currentAnim?.key === this.animationKey(this.currentCommand));
  }

  reset(): void {
    this.machine.reset(); this.generation += 1; this.currentCommand = undefined;
    this.sprite?.setVisible(false);
  }

  update(state: Readonly<RunState>, deltaSeconds: number, events: readonly RunEvent[] = []): void {
    const command = this.machine.update(state, events, deltaSeconds);
    this.currentCommand = command;
    if (command.changed) void this.activate(command);
    if (!this.ready) this.sprite?.setVisible(false);

  }

  place(x: number, y: number, scale: number): void {
    this.currentPosition = { x, y, scale };
    this.sprite?.setPosition(x, y).setScale(scale).setVisible(true);
  }

  destroy = (): void => {
    this.disposed = true;
    this.generation += 1;
    this.sprite?.destroy(); this.sprite = undefined;
    for (const key of this.animationKeys) this.scene.anims.remove(key);
    this.animationKeys.clear(); this.animationOwners.clear();
    for (const keys of this.textureKeys.values()) for (const key of keys) this.scene.textures.remove(key);
    this.textureKeys.clear(); this.pendingGroups.clear();
  };

  private async activate(command: RuxAnimationCommand): Promise<void> {
    const generation = ++this.generation;
    try {
      const manifest = await (this.manifestPromise ??= this.readManifest());
      if (!manifest || generation !== this.generation) return;
      const view = manifest.views[command.view], clip = view?.clips[command.clip];
      if (!view || !clip || clip.frames.length !== clip.frameCount) return;
      const pageIds = new Set(clip.frames.map((frame) => frame.page));
      const pages = view.pages.filter((page) => pageIds.has(page.id));
      if (!pages.length || pages.length !== pageIds.size) return;
      const groupKey = `${command.view}:${pages.map((page) => page.id).sort().join("+")}`;
      let keys = this.textureKeys.get(groupKey) ?? await this.loadPages(manifest, command.view, pages, groupKey);
      if (!keys || generation !== this.generation || this.disposed) return;
      const animationKey = this.animationKey(command);
      if (!this.scene.anims.exists(animationKey)) {
        const frames = clip.frames.map((frame) => ({ key: this.textureKey(groupKey, frame.page), frame: frame.name }));
        this.scene.anims.create({ key: animationKey, frames, frameRate: clip.fps, repeat: clip.loop ? -1 : 0 });
        this.animationKeys.add(animationKey); this.animationOwners.set(animationKey, groupKey);
      }
      if (!this.sprite?.active) {
        const first = clip.frames[0]!;
        this.sprite = this.scene.add.sprite(this.currentPosition.x, this.currentPosition.y, this.textureKey(groupKey, first.page), first.name)
          .setOrigin(PIVOT_X, PIVOT_Y).setScale(this.currentPosition.scale).setDepth(5);
      } else {
        const first = clip.frames[0]!;
        this.sprite.stop(); this.sprite.setTexture(this.textureKey(groupKey, first.page), first.name);
        this.sprite.setOrigin(PIVOT_X, PIVOT_Y).setPosition(this.currentPosition.x, this.currentPosition.y).setScale(this.currentPosition.scale);
      }
      const previousGroup = this.activeView && this.activeGroup ? `${this.activeView}:${this.activeGroup}` : undefined;
      this.activeView = command.view; this.activeGroup = groupKey.slice(command.view.length + 1);
      this.sprite.play(animationKey);
      if (previousGroup && previousGroup !== groupKey) this.releaseGroup(previousGroup);
    } catch {
      // An incomplete, missing, or malformed art package must leave the playable fallback intact.
    }
  }

  private animationKey(command: RuxAnimationCommand): string {
    const version = this.cachedVersion.replace(/[^a-z0-9_.-]/gi, "_");
    return `rux-${version}-${command.view}-${command.clip}`;
  }

  private cachedVersion = "pending";

  private async readManifest(): Promise<RuxManifest | null> {
    const response = await fetch(MANIFEST_URL, { cache: "no-cache" });
    if (!response.ok) return null;
    const manifest = await response.json() as RuxManifest;
    if (manifest.status !== "approved" || !manifest.assetVersion || !manifest.views) return null;
    if (manifest.pivot && (manifest.pivot.x !== 192 || manifest.pivot.y !== 352)) return null;
    this.cachedVersion = manifest.assetVersion;
    return manifest;
  }

  private textureKey(groupKey: string, pageId: string): string {
    return `rux-${this.cachedVersion.replace(/[^a-z0-9_.-]/gi, "_")}-${groupKey.replaceAll(":", "-")}-${pageId}`;
  }

  private async loadPages(manifest: RuxManifest, view: RuxView, pages: ManifestPage[], groupKey: string): Promise<Set<string> | null> {
    const existing = this.pendingGroups.get(groupKey);
    if (existing) return existing;
    const pending = new Promise<Set<string> | null>((resolve) => {
      const keys = new Set<string>(), toLoad: Array<{ key: string; page: ManifestPage }> = [];
      for (const page of pages) {
        const key = this.textureKey(groupKey, page.id); keys.add(key);
        if (!this.scene.textures.exists(key)) toLoad.push({ key, page });
      }
      if (!toLoad.length) { this.textureKeys.set(groupKey, keys); resolve(keys); return; }
      let failed = false;
      const onError = () => { failed = true; };
      this.scene.load.on("loaderror", onError);
      this.scene.load.once("complete", () => {
        this.scene.load.off("loaderror", onError);
        if (failed || toLoad.some(({ key }) => !this.scene.textures.exists(key))) { resolve(null); return; }
        this.textureKeys.set(groupKey, keys); resolve(keys);
      });
      const metadataBase = new URL(MANIFEST_URL, window.location.href);
      for (const { key, page } of toLoad) {
        this.scene.load.atlas(key, new URL(page.image, metadataBase).href, new URL(page.atlasJson, metadataBase).href);
      }
      this.scene.load.start();
    });
    this.pendingGroups.set(groupKey, pending);
    const result = await pending;
    this.pendingGroups.delete(groupKey);
    return result;
  }

  private releaseGroup(groupKey: string): void {
    const keys = this.textureKeys.get(groupKey);
    if (!keys) return;
    for (const animationKey of this.animationKeys) {
      if (this.animationOwners.get(animationKey) === groupKey) { this.scene.anims.remove(animationKey); this.animationKeys.delete(animationKey); this.animationOwners.delete(animationKey); }
    }
    for (const key of keys) this.scene.textures.remove(key);
    this.textureKeys.delete(groupKey);
  }
}
