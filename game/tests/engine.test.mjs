import assert from "node:assert/strict";
import test from "node:test";
import { CAMPAIGN, CAMPAIGN_DISTANCE, PLAYABLE_STAGES, URBAN_STAGE_END, URBAN_STREETS_END, stageAtDistance } from "../src/core/campaign.ts";
import { activatePower, advanceRun, createRun, dash, jump, moveLane, pauseRun, resumeRun, slide, startRun, stepRun } from "../src/core/engine.ts";

test("campaign has six worlds, twelve stages, four modes and a 10 km route", () => {
  assert.equal(CAMPAIGN.length, 6); assert.equal(CAMPAIGN.flatMap((world) => world.stages).length, 12); assert.equal(CAMPAIGN_DISTANCE, 10_000);
  assert.deepEqual(PLAYABLE_STAGES.map((stage) => [stage.start, stage.end, stage.mode]), [[0, 750, "cap-run"], [750, 1500, "cap-rush"]]);
  assert.deepEqual([stageAtDistance(0).id, stageAtDistance(750).id, stageAtDistance(1500).id], ["urban-run", "urban-rush", "factory-run"]);
  assert.equal(URBAN_STAGE_END, 750); assert.equal(URBAN_STREETS_END, 1500);
});
test("seeded ready runs are reproducible and do not advance before start", () => {
  const a = createRun(7), b = createRun(7); assert.deepEqual(a, b); assert.equal(stepRun(a, 1).state, a); assert.equal(a.distance, 0);
});
test("CAP RUN ignores lane changes; CAP RUSH supports three lanes", () => {
  let run = startRun(createRun(1)); assert.equal(moveLane(run, 1), run);
  run = { ...run, distance: 750, stageId: "urban-rush", mode: "cap-rush" }; run = moveLane(run, -1); assert.equal(run.lane, -1); assert.equal(moveLane(run, -1).lane, -1);
});
test("jump, slide and dash are responsive and have distinct durations", () => {
  const base = startRun(createRun(2)); assert.equal(jump(base).action, "jump"); assert.equal(slide(base).action, "slide"); assert.equal(dash(base).action, "dash"); assert.ok(dash(base).dashCooldown > jump(base).actionTime);
});
test("taking a nonfatal hazard reduces resistance and increases dirt, then grants immunity", () => {
  const state = { ...startRun(createRun(1)), obstacles: [{ id: 1, lane: 0, kind: "paint-can", distance: 0.1, cleared: false }] };
  const result = stepRun(state, 1 / 30); assert.equal(result.state.resistance, 92); assert.equal(result.state.dirt, 25); assert.ok(result.state.invulnerability > 0); assert.equal(result.state.status, "running"); assert.ok(result.events.some((event) => event.type === "hit"));
});
test("a shield consumes a charge and blocks the next obstacle", () => {
  const state = { ...startRun(createRun(3)), inventory: { shield: 1, magnet: 0, clean: 0, repair: 0 }, obstacles: [{ id: 2, lane: 0, kind: "parked-van", distance: 0.1, cleared: false }] };
  const powered = activatePower(state, "shield"); assert.equal(powered.state.inventory.shield, 0); const result = stepRun(powered.state, 1 / 30);
  assert.equal(result.state.resistance, 100); assert.ok(result.events.some((event) => event.type === "shield-block"));
});
test("clean and repair restore the appropriate independent gauge", () => {
  const state = { ...startRun(createRun(4)), dirt: 70, resistance: 50, inventory: { shield: 0, magnet: 0, clean: 1, repair: 1 } };
  const clean = activatePower(state, "clean"); assert.equal(clean.state.dirt, 10); assert.ok(clean.events.some((event) => event.type === "cleaned"));
  const repair = activatePower(clean.state, "repair"); assert.equal(repair.state.resistance, 85); assert.ok(repair.events.some((event) => event.type === "repaired"));
});
test("coin pickups increase coins and combo", () => {
  const state = { ...startRun(createRun(5)), pickups: [{ id: 3, lane: 0, kind: "coin", distance: 0.1, collected: false }] };
  const result = stepRun(state, 1 / 30); assert.equal(result.state.coins, 1); assert.equal(result.state.combo, 1); assert.ok(result.state.score > 0);
});
test("jump clears a road hazard and the magnet collects a nearby coin across lanes", () => {
  const base = { ...startRun(createRun(11)), obstacles: [{ id: 7, lane: 0, kind: "traffic-cone", distance: 0.1, cleared: false }] };
  const jumped = jump(base), cleared = stepRun(jumped, 1 / 30); assert.equal(cleared.state.obstacles[0].cleared, true);
  const magnetState = { ...startRun(createRun(12)), activePower: "magnet", activePowerTime: 4, pickups: [{ id: 8, lane: 1, kind: "coin", distance: 1.5, collected: false }] };
  const attracted = stepRun(magnetState, 1 / 30); assert.equal(attracted.state.coins, 1); assert.equal(attracted.state.pickups[0].collected, true);
});
test("crossing 750 m changes into CAP RUSH and preserves run resources", () => {
  const state = { ...startRun(createRun(6)), distance: 749.9, stageId: "urban-run", score: 120, coins: 8, resistance: 75, dirt: 30, nextSpawn: 1600 };
  const result = stepRun(state, 1 / 30); assert.equal(result.state.mode, "cap-rush"); assert.equal(result.state.stageId, "urban-rush");
  assert.deepEqual([result.state.score >= 120, result.state.coins, result.state.resistance, result.state.dirt], [true, 8, 75, 30]); assert.ok(result.events.some((event) => event.type === "stage-transition"));
});
test("finishing 1,500 m is a real victory", () => {
  const state = { ...startRun(createRun(7)), distance: 1499.9, stageId: "urban-rush", mode: "cap-rush", nextSpawn: 1600 };
  const result = stepRun(state, 1 / 30); assert.equal(result.state.status, "victory"); assert.equal(result.state.stageId, "urban-rush"); assert.ok(result.events.some((event) => event.type === "victory"));
});
test("resistance reaching zero is defeat, not a single minor hit", () => {
  const state = { ...startRun(createRun(8)), resistance: 10, obstacles: [{ id: 4, lane: 0, kind: "parked-van", distance: 0.1, cleared: false }] };
  const result = stepRun(state, 1 / 30); assert.equal(result.state.resistance, 0); assert.equal(result.state.status, "over");
});
test("pause freezes simulation and resume restores it", () => {
  const state = startRun(createRun(9)); const paused = pauseRun(state); assert.equal(paused.status, "paused"); assert.equal(stepRun(paused, 1).state, paused); assert.equal(resumeRun(paused).status, "running");
});
test("large frame deltas are clamped to keep deterministic collision steps", () => {
  const state = startRun(createRun(10)); const result = stepRun(state, 5); assert.ok(result.state.elapsed <= 1 / 30); assert.ok(result.state.distance < 1);
});
test("fixed-step simulation keeps distance and physics consistent at 10, 30 and 60 FPS", () => {
  const simulate = (fps) => {
    let state = startRun(createRun(1729));
    for (let frame = 0; frame < fps * 12; frame += 1) state = advanceRun(state, 1 / fps).state;
    return state;
  };
  const ten = simulate(10), thirty = simulate(30), sixty = simulate(60);
  assert.ok(Math.abs(ten.elapsed - 12) < 1 / 60);
  assert.ok(Math.abs(ten.distance - thirty.distance) < 0.5);
  assert.ok(Math.abs(ten.distance - sixty.distance) < 0.5);
  assert.equal(ten.resistance, thirty.resistance); assert.equal(ten.resistance, sixty.resistance);
});
