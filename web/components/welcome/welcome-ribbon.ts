const ribbonDuration = 3140;
const sampleCount = 72;

export function startRibbon(dialog: HTMLDialogElement, started: number, tiles: readonly HTMLElement[]) {
  let animations: Animation[] = [];

  function animate() {
    animations.forEach(animation => animation.cancel());
    animations = [];

    const width = dialog.clientWidth;
    const height = dialog.clientHeight;
    const tileWidth = tiles[0]?.offsetWidth ?? 0;
    if (!width || !height || !tileWidth) throw Error("Welcome viewport is not available");

    // Reserve space for the whole rotating silhouette, plus perspective and parallax.
    const margin = tileWidth * .82 + 16;
    const distance = width + 2 * margin;
    const spacing = tileWidth * 1.32;
    const speed = (distance + spacing * (tiles.length - 1)) / ribbonDuration;
    const elapsed = performance.now() - started;

    for (const [index, tile] of tiles.entries()) {
      const depth = [0, 1, .35][index % 3];
      const phase = index * Math.PI * .63;
      const keyframes = Array.from({ length: sampleCount + 1 }, (_, step): Keyframe => {
        const progress = step / sampleCount;
        const x = distance * progress - margin;
        const bend = Math.max(0, Math.min(1, (x / width - .18) / .66));
        const descend = bend * bend * (3 - 2 * bend);
        const wave = Math.sin(progress * Math.PI * 2 + phase);
        const arc = Math.sin(bend * Math.PI);
        const y = height * (.32 + .33 * descend) + wave * tileWidth * .044;
        const roll = -8 + arc * 16 + wave * 4;
        const yaw = 11 * Math.cos(progress * Math.PI + phase * .25);
        const pitch = Math.sin(progress * Math.PI * 2 + phase) * 6;
        const z = -depth * 50 + arc * 34;
        const scale = .97 - depth * .08 + arc * .055;

        return {
          offset: progress,
          visibility: "visible",
          transform: `translate3d(${x}px, ${y}px, ${z}px) translate(-50%, -50%)
            rotateZ(${roll}deg) rotateY(${yaw}deg) rotateX(${pitch}deg) scale(${scale})`,
          opacity: 1 - depth * .13,
        };
      });

      const animation = tile.animate(keyframes, {
        duration: distance / speed,
        delay: spacing * index / speed,
        fill: "forwards",
      });
      animation.currentTime = elapsed;
      animations.push(animation);
    }
  }

  function resize() {
    try { animate(); }
    catch { dialog.parentElement?.dispatchEvent(new Event("capverse:welcome-end")); }
  }

  function parallax(event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    const x = event.clientX / dialog.clientWidth - .5;
    const y = event.clientY / dialog.clientHeight - .5;
    dialog.style.setProperty("--entry-x", `${x * 24}px`);
    dialog.style.setProperty("--entry-y", `${y * 18}px`);
  }

  function resetParallax() {
    dialog.style.removeProperty("--entry-x");
    dialog.style.removeProperty("--entry-y");
  }

  try { animate(); }
  catch (error) {
    animations.forEach(animation => animation.cancel());
    throw error;
  }
  window.addEventListener("resize", resize);
  dialog.addEventListener("pointermove", parallax);
  dialog.addEventListener("pointerleave", resetParallax);
  return () => {
    window.removeEventListener("resize", resize);
    dialog.removeEventListener("pointermove", parallax);
    dialog.removeEventListener("pointerleave", resetParallax);
    resetParallax();
    animations.forEach(animation => animation.cancel());
  };
}
