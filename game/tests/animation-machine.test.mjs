import assert from "node:assert/strict";
import test from "node:test";
import { createRun, startRun, jump, dash } from "../src/core/engine.ts";
import { RuxAnimationMachine } from "../src/characters/animation-machine.ts";

const running = () => startRun(createRun(7));

test("RUX animation follows game state and reports a clip change only once", () => {
  const machine = new RuxAnimationMachine(), state = running();
  assert.deepEqual(machine.update(state), { view: "side", clip: "run", fps: 12, loop: true, changed: true });
  assert.equal(machine.update(state).changed, false, "the running animation must not restart every update");
  const jumping = jump(state);
  assert.equal(machine.update(jumping).clip, "jump");
  assert.equal(machine.update({ ...jumping, actionTime: .3 }, [], .3).clip, "fall");
  assert.equal(machine.update({ ...jumping, actionTime: .1 }, [], .2).clip, "land");
});

test("RUX animation selects hit, power, CAP RUSH view and terminal poses", () => {
  const machine = new RuxAnimationMachine(), state = running();
  machine.update(state);
  assert.equal(machine.update({ ...state, action: "stunned" }).clip, "hit");
  machine.reset();
  assert.equal(machine.update({ ...state, mode: "cap-rush" }).view, "rear");
  assert.equal(machine.update({ ...state, status: "paused" }).clip, "idle");
  assert.equal(machine.update({ ...state, status: "victory" }).clip, "victory");
  assert.equal(machine.update({ ...state, status: "over" }).clip, "defeat");
  assert.equal(machine.update(dash(state)).clip, "dash");
});
