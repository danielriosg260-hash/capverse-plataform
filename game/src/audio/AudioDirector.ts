type SoundEvent = "jump" | "pickup" | "dash" | "hit" | "power" | "victory" | "defeat";

/** Small original Web Audio palette; it creates no media files or network requests. */
export class AudioDirector {
  private context?: AudioContext;
  private master?: GainNode;
  private musicTimer?: number;
  private note = 0;
  private muted = this.readMuted();

  get isMuted(): boolean { return this.muted; }

  async unlock(): Promise<void> {
    if (this.muted || typeof AudioContext === "undefined") return;
    try { this.context ??= new AudioContext(); if (this.context.state === "suspended") await this.context.resume(); }
    catch { return; }
    if (!this.master) { this.master = this.context.createGain(); this.master.gain.value = .17; this.master.connect(this.context.destination); }
    this.startMusic();
  }

  async toggle(): Promise<boolean> {
    this.muted = !this.muted;
    try { localStorage.setItem("capdash:audio-muted", String(this.muted)); } catch { /* Audio preference is optional. */ }
    if (this.muted) this.stopMusic(); else await this.unlock();
    return this.muted;
  }

  setPaused(paused: boolean): void { if (paused) this.stopMusic(); else if (!this.muted) void this.unlock(); }

  play(event: SoundEvent): void {
    if (this.muted || !this.context || !this.master || this.context.state !== "running") return;
    const now = this.context.currentTime;
    const patterns: Record<SoundEvent, [number, number, OscillatorType, number]> = {
      jump: [420, 700, "triangle", .11], pickup: [880, 1320, "sine", .14], dash: [180, 520, "sawtooth", .12],
      hit: [130, 75, "triangle", .22], power: [520, 1040, "sine", .2], victory: [523, 784, "triangle", .32], defeat: [220, 110, "sine", .28],
    };
    const [from, to, type, duration] = patterns[event];
    const osc = this.context.createOscillator(), gain = this.context.createGain();
    osc.type = type; osc.frequency.setValueAtTime(from, now); osc.frequency.exponentialRampToValueAtTime(to, now + duration);
    gain.gain.setValueAtTime(.0001, now); gain.gain.exponentialRampToValueAtTime(.2, now + .012); gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    osc.connect(gain); gain.connect(this.master); osc.start(now); osc.stop(now + duration + .025);
  }

  dispose(): void { this.stopMusic(); void this.context?.close(); this.context = undefined; this.master = undefined; }

  private startMusic(): void {
    if (this.musicTimer !== undefined || !this.context || !this.master || this.muted) return;
    const notes = [110, 164.81, 196, 164.81, 130.81, 164.81, 220, 196];
    this.musicTimer = window.setInterval(() => {
      if (!this.context || !this.master || this.context.state !== "running" || this.muted) return;
      const now = this.context.currentTime, osc = this.context.createOscillator(), gain = this.context.createGain();
      osc.type = "triangle"; osc.frequency.value = notes[this.note++ % notes.length]!;
      gain.gain.setValueAtTime(.0001, now); gain.gain.exponentialRampToValueAtTime(.028, now + .03); gain.gain.exponentialRampToValueAtTime(.0001, now + .26);
      osc.connect(gain); gain.connect(this.master); osc.start(now); osc.stop(now + .28);
    }, 310);
  }
  private stopMusic(): void { if (this.musicTimer !== undefined) window.clearInterval(this.musicTimer); this.musicTimer = undefined; }
  private readMuted(): boolean { try { return localStorage.getItem("capdash:audio-muted") === "true"; } catch { return false; } }
}
