const ribbonDuration = 3140;
const firstFrame = 120;
const sampleCount = 90;

type PathPoint = { x: number; y: number; tilt: number; turn: number; distance: number };

function makePath(width: number, height: number, tileWidth: number) {
  const points: PathPoint[] = [];
  const margin = tileWidth * .78;
  for (let i = 0; i <= sampleCount; i++) {
    const x = -margin + (width + margin * 2) * i / sampleCount;
    const bend = Math.max(0, Math.min(1, (x / width - .32) / .36));
    const turn = Math.sin(Math.PI * bend);
    const y = height * (.245 + .486 * bend * bend * (3 - 2 * bend));
    const previous = points.at(-1);
    const tilt = Math.atan2(height * .486 * 6 * bend * (1 - bend), width * .36);
    points.push({ x, y, turn, tilt, distance: previous ? previous.distance + Math.hypot(x - previous.x, y - previous.y) : 0 });
  }
  return points;
}

export function startRibbon(dialog: HTMLDialogElement, started: number) {
  const tiles = [...dialog.querySelectorAll<HTMLElement>("[data-welcome-tile]")];
  let animations: Animation[] = [];

  function animate() {
    animations.forEach((animation) => animation.cancel());
    animations = [];
    const width = dialog.clientWidth;
    const height = dialog.clientHeight;
    const tileWidth = tiles[0]?.offsetWidth ?? 0;
    if (!width || !height || !tileWidth) throw Error("Welcome viewport is not available");

    const path = makePath(width, height, tileWidth);
    const length = path[path.length - 1].distance;
    const interval = tileWidth * 1.03;
    const speed = (length + interval * (tiles.length - 1)) / ribbonDuration;
    const keyframes: Keyframe[] = path.map(({ distance, x, y, tilt, turn }) => ({
      offset: distance / length,
      transform: `translate3d(${x - width / 2}px, ${y - height / 2}px, ${turn * 95}px)
        translate(-50%, -50%) rotateZ(${tilt * 180 / Math.PI * .86}deg) rotateY(${turn * -43}deg)
        rotateX(${turn * 15}deg) scale(${.93 + turn * .14})`,
      filter: `blur(${turn * 2.1}px) brightness(${.83 + turn * .47})`,
    }));
    const elapsed = performance.now() - started;
    for (const [index, tile] of tiles.entries()) {
      const animation = tile.animate(keyframes, {
        duration: length / speed,
        delay: firstFrame + interval * index / speed,
        fill: "both",
      });
      animation.currentTime = elapsed;
      animations.push(animation);
    }
  }

  function resize() {
    try { animate(); }
    catch { dialog.parentElement?.dispatchEvent(new Event("capverse:welcome-end")); }
  }
  try { animate(); }
  catch (error) {
    animations.forEach((animation) => animation.cancel());
    throw error;
  }
  window.addEventListener("resize", resize);
  return () => {
    window.removeEventListener("resize", resize);
    animations.forEach((animation) => animation.cancel());
  };
}
