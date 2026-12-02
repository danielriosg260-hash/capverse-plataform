import { WelcomeOverlay } from "./WelcomeOverlay";
import "./welcome.css";

const finishEvent = "capverse:welcome-end";
const watchdog = 4900;

// This runs at the position of the server-rendered layer, before React hydrates.
const boot = `(() => {
  const gate = document.currentScript?.closest("[data-capverse-welcome]");
  if (!gate || document.readyState !== "loading" || location.pathname !== "/") return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  if (motion.matches) return;
  const finish = () => {
    clearTimeout(timer);
    gate.removeAttribute("data-active");
    gate.removeEventListener("click", skip);
    window.removeEventListener("pagehide", finish);
    document.removeEventListener("keydown", escape, true);
    motion.removeEventListener("change", preference);
    gate.removeEventListener("${finishEvent}", finish);
    gate.dispatchEvent(new Event("capverse:welcome-closed"));
  };
  const skip = event => {
    if (event.target instanceof Element && event.target.closest("[data-welcome-skip]")) finish();
  };
  const escape = event => {
    if (event.key === "Escape") { event.preventDefault(); finish(); }
  };
  const preference = event => { if (event.matches) finish(); };
  const timer = setTimeout(finish, ${watchdog});
  gate.addEventListener("${finishEvent}", finish);
  gate.addEventListener("click", skip);
  window.addEventListener("pagehide", finish, { once: true });
  document.addEventListener("keydown", escape, true);
  motion.addEventListener("change", preference);
  gate.dataset.active = String(performance.now());
})();`;

export function WelcomeIntro({ images }: { images: readonly string[] }) {
  if (!images.length) return null;

  return (
    <div className="capverse-entry-gate" data-capverse-welcome="" suppressHydrationWarning>
      {/* The browser parses the bootstrap on a full load. Client navigation inserts inert HTML. */}
      <div hidden dangerouslySetInnerHTML={{ __html: `<script>${boot}</script>` }} />
      <WelcomeOverlay images={images} />
    </div>
  );
}
