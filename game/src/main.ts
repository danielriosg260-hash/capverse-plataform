import type { RunState } from "./core/engine";
import { CAMPAIGN, stageAtDistance, worldAtDistance } from "./core/campaign";
import { AudioDirector } from "./audio/AudioDirector";
import { chooseAutomaticQuality, getInternalResolution, readGraphicsCapabilities, type GraphicsPreference, type GraphicsQuality } from "./config/graphics";
import "@fontsource/archivo-black/400.css";
import "@fontsource/space-grotesk/400.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/600.css";
import "@fontsource/space-grotesk/700.css";
import "./style.css";

const byId = <T extends HTMLElement>(id: string): T => { const el = document.getElementById(id); if (!el) throw new Error(`Missing CAP DASH element: #${id}`); return el as T; };
const launch = byId<HTMLElement>("launch-screen"), endScreen = byId<HTMLElement>("end-screen"), pauseScreen = byId<HTMLElement>("pause-screen"), hud = byId<HTMLElement>("game-hud"), touch = byId<HTMLElement>("touch-controls");
const pauseButton = byId<HTMLButtonElement>("pause-button"), startButton = byId<HTMLButtonElement>("start-button"), retryButton = byId<HTMLButtonElement>("retry-button");
const audioButton = byId<HTMLButtonElement>("audio-button"), audio = new AudioDirector();
const qualitySelect = byId<HTMLSelectElement>("quality-select"), diagnosticsPanel = byId<HTMLElement>("diagnostics-panel"), diagnosticsValues = byId<HTMLElement>("diagnostics-values");
if (audio.isMuted) { audioButton.setAttribute("aria-label", "Activar audio"); audioButton.title = "Activar audio"; audioButton.firstElementChild!.textContent = "♪̸"; }
const footer = byId<HTMLElement>("footer-state"), announcer = byId<HTMLElement>("game-announcer");
let game: import("phaser").Game | undefined, bootPromise: Promise<void> | undefined, latest: RunState | null = null;
const GRAPHICS_KEY = "capdash:graphics-quality:v1";
const capabilities = readGraphicsCapabilities();
let preference: GraphicsPreference = "auto";
try { preference = (localStorage.getItem(GRAPHICS_KEY) as GraphicsPreference | null) ?? "auto"; } catch { /* Offline play does not depend on storage access. */ }
if (!["auto", "low", "medium", "high"].includes(preference)) preference = "auto";
qualitySelect.value = preference;
let quality: GraphicsQuality = preference === "auto" ? chooseAutomaticQuality(capabilities) : preference;
const val = (id: string) => byId<HTMLElement>(id);

function readRecord(): { distance: number; score: number } {
  try { const value = JSON.parse(localStorage.getItem("capdash:local-record:v1") ?? "{}"); return { distance: Number.isFinite(value.distance) ? value.distance : 0, score: Number.isFinite(value.score) ? value.score : 0 }; }
  catch { return { distance: 0, score: 0 }; }
}
function saveRecord(state: RunState): void {
  const old = readRecord(), next = { distance: Math.max(old.distance, Math.floor(state.distance)), score: Math.max(old.score, state.score) };
  try { localStorage.setItem("capdash:local-record:v1", JSON.stringify(next)); } catch { /* Storage is optional for offline play. */ }
  val("best-run").textContent = `${next.distance.toString().padStart(3, "0")} M · ${next.score.toString().padStart(6, "0")}`;
}
const lastDom = new WeakMap<HTMLElement, string>();
function setNodeText(el: HTMLElement, value: string): void { if (lastDom.get(el) !== value) { el.textContent = value; lastDom.set(el, value); } }
function setText(id: string, value: string): void { setNodeText(val(id), value); }
function setHtml(id: string, value: string): void { const el = val(id); if (lastDom.get(el) !== value) { el.innerHTML = value; lastDom.set(el, value); } }
function setWidth(id: string, value: string): void { const el = val(id); if (lastDom.get(el) !== value) { el.style.width = value; lastDom.set(el, value); } }
function setHidden(el: HTMLElement, hidden: boolean): void { if (el.hidden !== hidden) el.hidden = hidden; }
function setAttribute(el: HTMLElement, name: string, value: string): void { if (el.getAttribute(name) !== value) el.setAttribute(name, value); }
function updateHud(state: RunState, events: Array<{ type: string }>): void {
  latest = state;
  const stage = stageAtDistance(Math.min(state.distance, 1499.99)), world = worldAtDistance(Math.min(state.distance, 1499.99));
  setText("stage-value", `${world.name.toUpperCase()} · ${stage.id === "urban-run" ? "01" : "02"}`);
  setText("mode-value", stage.mode.toUpperCase().replace("CAP-", "CAP "));
  setHtml("distance-value", `${Math.floor(state.distance).toString().padStart(3, "0")} <small>M</small>`);
  setText("score-value", state.score.toString().padStart(6, "0")); setText("coins-value", `◉ ${state.coins.toString().padStart(2, "0")}`);
  setText("combo-value", `×${state.combo.toString().padStart(2, "0")}`);
  setText("resistance-value", `${Math.round(state.resistance)}%`); setWidth("resistance-fill", `${state.resistance}%`);
  setText("dirt-value", `${Math.round(state.dirt)}%`); setWidth("dirt-fill", `${state.dirt}%`);
  setText("power-value", state.activePower ? `${state.activePower.toUpperCase()} ${Math.ceil(state.activePowerTime)}s` : "—");
  const inv = state.inventory; setText("inventory-value", `ESC ${inv.shield} · IMÁN ${inv.magnet} · LIM ${inv.clean} · REP ${inv.repair}`);
  setText("speed-value", Math.round(state.speed).toString().padStart(2, "0"));
  setWidth("speed-meter-fill", `${Math.min(100, ((state.speed - 12) / 12) * 100)}%`);
  setWidth("progress-meter-fill", `${Math.min(100, state.distance / 15)}%`);
  const active = state.status === "running" || state.status === "paused", paused = state.status === "paused";
  qualitySelect.disabled = active;
  setHidden(launch, active || state.status === "over" || state.status === "victory"); setHidden(hud, !active); setHidden(endScreen, state.status !== "over" && state.status !== "victory");
  setHidden(pauseScreen, !paused); setHidden(touch, !active || paused || !matchMedia("(pointer: coarse)").matches); setHidden(pauseButton, !active);
  setAttribute(pauseButton, "aria-label", paused ? "Reanudar partida" : "Pausar partida"); if (pauseButton.title !== (paused ? "Reanudar partida" : "Pausar partida")) pauseButton.title = paused ? "Reanudar partida" : "Pausar partida"; setNodeText(pauseButton.firstElementChild as HTMLElement, paused ? "▶" : "Ⅱ");
  if (state.status === "ready") setHtml("footer-state", "SISTEMA LISTO <i></i> URBAN STREETS");
  if (state.status === "running") setHtml("footer-state", `EN CARRERA <i></i> ${stage.name.toUpperCase()}`);
  if (paused) setHtml("footer-state", "PAUSA <i></i> PULSA ESC O ▶ PARA SEGUIR");
  if (state.status === "over" || state.status === "victory") {
    val("end-title").innerHTML = state.status === "victory" ? "LA NOCHE<br /><em>ES TUYA.</em>" : "VUELVE<br /><em>A LA CALLE.</em>";
    val("end-kicker").textContent = state.status === "victory" ? "URBAN STREETS COMPLETADO" : "RESISTENCIA AGOTADA";
    val("final-distance").textContent = `${Math.floor(state.distance)} M`; val("final-score").textContent = state.score.toString().padStart(6, "0"); val("final-pickups").textContent = state.coins.toString().padStart(2, "0"); saveRecord(state);
  }
  if (events.some((e) => e.type === "pickup")) { footer.innerHTML = `DROP RECOGIDO <i></i> RACHA ×${state.combo}`; announcer.textContent = `Drop recogido. Racha ${state.combo}.`; }
  if (events.some((e) => e.type === "hit")) { footer.innerHTML = "IMPACTO <i></i> RECUPERA EL RITMO"; announcer.textContent = "Impacto. Resistencia reducida."; }
  if (events.some((e) => e.type === "stage-transition")) { announcer.textContent = "Nueva etapa. CAP RUSH."; footer.innerHTML = "NUEVA ETAPA <i></i> CAP RUSH"; }
  if (events.some((e) => e.type === "victory")) announcer.textContent = "Urban Streets completado. Victoria.";
  if (events.some((e) => e.type === "game-over")) announcer.textContent = "Carrera terminada.";
  if (events.some((e) => e.type === "hit")) audio.play("hit");
  if (events.some((e) => e.type === "pickup")) audio.play("pickup");
  if (events.some((e) => e.type === "power-activated")) audio.play("power");
  if (events.some((e) => e.type === "victory")) audio.play("victory");
  if (events.some((e) => e.type === "game-over")) audio.play("defeat");
  audio.setPaused(paused || state.status === "over" || state.status === "victory");
}

async function bootGame(): Promise<void> {
  if (bootPromise) return bootPromise;
  const pending = (async () => {
    const [Phaser, { RunScene }] = await Promise.all([import("phaser"), import("./scenes/RunScene")]);
    const internal = getInternalResolution(quality, innerWidth, innerHeight);
    game = new Phaser.Game({ type: Phaser.AUTO, parent: "game-canvas", width: internal.width, height: internal.height, backgroundColor: "#26394a", scene: [new RunScene(quality)], scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, input: { activePointers: 2 }, render: { antialias: true, roundPixels: false, transparent: false }, banner: false });
    game.events.on("capdash:state", updateHud); game.events.on("capdash:sound", (sound: "jump" | "dash") => audio.play(sound));
    game.events.on("capdash:diagnostics-toggle", (visible: boolean) => { diagnosticsPanel.hidden = !visible; });
    game.events.on("capdash:diagnostics", (metrics: Record<string, string | number>) => {
      if (diagnosticsPanel.hidden) return;
      const rows = [["FPS actual / media", `${Number(metrics.fps).toFixed(1)} / ${Number(metrics.averageFps).toFixed(1)}`], ["Frame ms · p95 · pico", `${Number(metrics.frameMs).toFixed(1)} · ${Number(metrics.p95Ms).toFixed(1)} · ${Number(metrics.peakMs).toFixed(1)}`], ["Renderer", metrics.renderer], ["Resolución · DPR", `${metrics.resolution} · ${metrics.dpr}`], ["Calidad · objetos · partículas", `${metrics.quality} · ${metrics.objects} · ${metrics.particles}`], ["Velocidad · delta", `${Number(metrics.speed).toFixed(1)} m/s · ${Number(metrics.deltaMs).toFixed(1)} ms`], ["Tiempo · distancia", `${Number(metrics.elapsed).toFixed(1)} s · ${Number(metrics.distance).toFixed(1)} m`], ["Modo", metrics.mode]];
      const html = rows.map(([label, value]) => `<span>${label}</span><b>${value}</b>`).join("");
      if (diagnosticsValues.innerHTML !== html) diagnosticsValues.innerHTML = html;
    });
    await new Promise<void>((resolve) => game!.events.once("capdash:ready", () => resolve()));
  })();
  bootPromise = pending.catch((error: unknown) => { bootPromise = undefined; throw error; }); return bootPromise;
}
const emitAction = (action: string) => game?.events.emit("capdash:action", action);
qualitySelect.addEventListener("change", () => {
  preference = qualitySelect.value as GraphicsPreference;
  try { localStorage.setItem(GRAPHICS_KEY, preference); } catch { /* Preference storage is optional. */ }
  quality = preference === "auto" ? chooseAutomaticQuality(capabilities) : preference;
  if (latest?.status === "running" || latest?.status === "paused") { setHtml("footer-state", "CALIDAD APLICADA AL TERMINAR LA CARRERA <i></i>"); return; }
  game?.destroy(true); game = undefined; bootPromise = undefined; latest = null; void bootGame();
});
async function beginRun(): Promise<void> {
  startButton.disabled = true;
  try { await audio.unlock(); await bootGame(); emitAction("start"); }
  catch (error) { console.error("CAP DASH failed to initialize", error); game?.destroy(true); game = undefined; bootPromise = undefined; startButton.disabled = false; footer.textContent = "ERROR AL INICIAR · PULSA PARA REINTENTAR"; }
}
startButton.addEventListener("click", () => void beginRun()); retryButton.addEventListener("click", () => emitAction("retry")); pauseButton.addEventListener("click", () => emitAction("pause"));
byId<HTMLButtonElement>("resume-button").addEventListener("click", () => emitAction("pause"));
byId<HTMLButtonElement>("pause-retry-button").addEventListener("click", () => emitAction("retry"));
audioButton.addEventListener("click", () => { void audio.toggle().then((muted) => { audioButton.setAttribute("aria-label", muted ? "Activar audio" : "Silenciar audio"); audioButton.title = muted ? "Activar audio" : "Silenciar audio"; audioButton.firstElementChild!.textContent = muted ? "♪̸" : "♪"; }); });
window.addEventListener("pagehide", () => audio.dispose(), { once: true });
document.querySelectorAll<HTMLButtonElement>("[data-action]").forEach((button) => button.addEventListener("click", () => emitAction(button.dataset.action ?? "jump")));
document.addEventListener("visibilitychange", () => { if (document.hidden) emitAction("pause"); });
window.__CAP_DASH_READY = true;
window.__CAP_DASH__ = { start: () => void beginRun(), action: emitAction, state: () => latest, campaign: CAMPAIGN, graphics: () => ({ preference, quality, capabilities }) };
const record = readRecord(); val("best-run").textContent = `${record.distance.toString().padStart(3, "0")} M · ${record.score.toString().padStart(6, "0")}`;
// Keep a living city and the provisional DASH rig behind the title screen; gameplay still starts only on JUGAR.
void bootGame().catch((error: unknown) => { console.error("CAP DASH preview could not initialize", error); footer.textContent = "ERROR AL CARGAR EL ESCENARIO · PULSA JUGAR PARA REINTENTAR"; });
