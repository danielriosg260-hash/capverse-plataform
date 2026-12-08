import assert from 'node:assert/strict';
import test from 'node:test';
import { CAP_RUN_BEATS, validateRunPatternSpacing } from '../src/levels/urban-run-route.ts';
import { createRun, startRun, stepRun, jump, slide, moveLane } from '../src/core/engine.ts';

test('authored route is ordered, spaced and spawns the exact first beat', () => {
  assert.equal(validateRunPatternSpacing().valid, true);
  const { state } = stepRun(startRun(createRun(42)), 1/60);
  assert.deepEqual(state.obstacles.map(o => [o.distance, o.kind]), CAP_RUN_BEATS.filter(b => b.distance < state.distance + 58).map(b => [b.distance, b.obstacle]));
  assert.ok(state.pickups.every(p => p.height === undefined || (p.height >= 0 && p.height <= .09)));
});

test('new jump and slide hazards damage when missed and clear with the intended action', () => {
  for (const [kind, action, wrong] of [['roof-gap', jump, slide], ['suspended-sign', slide, jump]]) {
    const base = { ...startRun(createRun(42)), nextSpawn: 1600, obstacles: [{ id: 1, lane: 0, kind, distance: .1, cleared: false }] };
    assert.equal(stepRun(action(base), 1/60).state.resistance, 100);
    assert.ok(stepRun(wrong(base), 1/60).state.resistance < 100);
  }
});

test('all 30 authored beats can be cleared and the run reaches 750 m without damage', () => {
  let state = startRun(createRun(42));
  const cleared = [];
  for (let tick = 0; tick < 10000 && state.mode === 'cap-run' && state.status === 'running'; tick++) {
    const next = state.obstacles.find(o => !o.cleared && o.distance > state.distance);
    if (next && next.distance - state.distance < state.speed * .30 && state.action === 'run') {
      const beat = CAP_RUN_BEATS.find(b => b.distance === next.distance);
      assert.ok(beat);
      state = beat.requiredAction === 'jump' ? jump(state) : slide(state);
    }
    const result = stepRun(state, 1/60); state = result.state;
    cleared.push(...result.events.filter(e => e.type === 'obstacle-cleared'));
  }
  assert.equal(state.mode, 'cap-rush');
  assert.equal(state.resistance, 100);
  assert.equal(cleared.length, CAP_RUN_BEATS.length);
  assert.ok(state.obstacles.filter(o => o.distance >= 750).every(o => o.distance >= 767));
});

test('a deterministic full Urban Streets run can reach victory using real engine inputs', () => {
  let state = startRun(createRun(42));
  for (let tick = 0; tick < 12000 && state.status === 'running'; tick++) {
    const next = state.obstacles.find(o => !o.cleared && o.distance > state.distance);
    if (next && next.distance - state.distance < state.speed * .30 && state.action === 'run') {
      if (state.mode === 'cap-run') {
        const beat = CAP_RUN_BEATS.find(b => b.distance === next.distance);
        state = beat.requiredAction === 'jump' ? jump(state) : slide(state);
      } else if (next.lane === state.lane) {
        state = moveLane(state, state.lane === 1 ? -1 : 1);
      }
    }
    state = stepRun(state, 1/60).state;
  }
  assert.equal(state.status, 'victory'); assert.equal(state.distance, 1500); assert.equal(state.resistance, 100);
});
