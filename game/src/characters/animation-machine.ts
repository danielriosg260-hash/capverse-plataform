import type { RunEvent, RunState } from "../core/engine";

export type RuxView = "side" | "rear";
export type RuxClip = "idle" | "run" | "jump" | "fall" | "land" | "slide" | "dash" | "hit" | "power" | "victory" | "defeat";

export interface RuxAnimationCommand {
  view: RuxView;
  clip: RuxClip;
  fps: number;
  loop: boolean;
  changed: boolean;
}

const CLIP_TIMING: Record<RuxClip, { fps: number; frames: number; loop: boolean }> = {
  idle: { fps: 6, frames: 4, loop: true }, run: { fps: 12, frames: 8, loop: true },
  jump: { fps: 12, frames: 5, loop: false }, fall: { fps: 10, frames: 3, loop: true },
  land: { fps: 12, frames: 3, loop: false }, slide: { fps: 12, frames: 4, loop: true },
  dash: { fps: 15, frames: 5, loop: false }, hit: { fps: 12, frames: 4, loop: false },
  power: { fps: 12, frames: 6, loop: false }, victory: { fps: 12, frames: 8, loop: false },
  defeat: { fps: 10, frames: 6, loop: false },
};

/** Pure presentation mapping. It reads simulation state but never writes to it. */
export class RuxAnimationMachine {
  private view?: RuxView;
  private clip?: RuxClip;
  private lockedClip?: "hit" | "power";
  private lockRemaining = 0;
  private landingRemaining = 0;

  update(state: Readonly<RunState>, events: readonly RunEvent[] = [], deltaSeconds = 0): RuxAnimationCommand {
    const view: RuxView = state.mode === "cap-run" ? "side" : "rear";
    const previous = this.clip;
    const viewChanged = view !== this.view;
    if (viewChanged) { this.view = view; this.lockedClip = undefined; this.lockRemaining = 0; }
    this.lockRemaining = Math.max(0, this.lockRemaining - Math.max(0, deltaSeconds));
    this.landingRemaining = Math.max(0, this.landingRemaining - Math.max(0, deltaSeconds));

    if (events.some((event) => event.type === "hit")) { this.lockedClip = "hit"; this.lockRemaining = CLIP_TIMING.hit.frames / CLIP_TIMING.hit.fps; }
    if (events.some((event) => event.type === "power-activated")) { this.lockedClip = "power"; this.lockRemaining = .5; }
    const airborne = previous === "jump" || previous === "fall";
    let clip: RuxClip;
    if (state.status === "victory") clip = "victory";
    else if (state.status === "over") clip = "defeat";
    else if (state.status === "ready" || state.status === "paused") clip = "idle";
    else if (state.action === "stunned") clip = "hit";
    else if (state.action === "dash") clip = "dash";
    else if (state.action === "slide") clip = "slide";
    else if (state.action === "jump") clip = state.actionTime <= .2 ? "land" : state.actionTime <= .4 ? "fall" : "jump";
    else if (airborne && this.landingRemaining === 0) { this.landingRemaining = .25; clip = "land"; }
    else if (this.lockRemaining > 0 && this.lockedClip) clip = this.lockedClip;
    else if (this.landingRemaining > 0) clip = "land";
    else clip = "run";
    if (this.lockRemaining === 0) this.lockedClip = undefined;
    const changed = viewChanged || clip !== this.clip;
    this.view = view; this.clip = clip;
    const timing = CLIP_TIMING[clip];
    return { view, clip, fps: timing.fps, loop: timing.loop, changed };
  }

  reset(): void { this.view = undefined; this.clip = undefined; this.lockedClip = undefined; this.lockRemaining = 0; this.landingRemaining = 0; }
}

export function animationClipDuration(clip: RuxClip): number {
  const timing = CLIP_TIMING[clip];
  return timing.frames / timing.fps;
}
