import { getNextRunBeat } from "../levels/urban-run-route.ts";
import {
  CAMPAIGN_DISTANCE,
  URBAN_STAGE_END,
  URBAN_STREETS_END,
  stageAtDistance,
  worldAtDistance,
  type ModeId,
} from "./campaign.ts";

export type Lane = -1 | 0 | 1;
export type UrbanMode = Extract<ModeId, "cap-run" | "cap-rush">;
export type ObstacleKind =
  | "traffic-cone"
  | "pothole"
  | "paint-can"
  | "oil-spill"
  | "water-splash"
  | "low-gate"
  | "road-barrier"
  | "parked-van"
  | "laundry-line"
  | "roof-gap"
  | "suspended-sign";
export type RunnerAction = "run" | "jump" | "slide" | "dash" | "stunned" | "fall" | "victory";
export type RunStatus = "ready" | "running" | "paused" | "over" | "victory";
export type PowerKind = "shield" | "magnet" | "clean" | "repair";
export type PickupKind = "coin" | "power";

export interface Obstacle {
  id: number;
  lane: Lane;
  kind: ObstacleKind;
  distance: number;
  cleared: boolean;
}

export interface Pickup {
  id: number;
  lane: Lane;
  kind: PickupKind;
  power?: PowerKind;
  distance: number;
  collected: boolean;
  /** Visual offset above the normal coin row, in normalized viewport units. */
  height?: number;
}

export interface Inventory {
  shield: number;
  magnet: number;
  clean: number;
  repair: number;
}

export interface RunState {
  status: RunStatus;
  mode: UrbanMode;
  stageId: string;
  distance: number;
  speed: number;
  elapsed: number;
  /** Remainder retained by the fixed-step accumulator. */
  stepRemainder: number;
  score: number;
  coins: number;
  combo: number;
  lane: Lane;
  action: RunnerAction;
  actionTime: number;
  laneChangeCooldown: number;
  dashCooldown: number;
  dashTime: number;
  invulnerability: number;
  slipperyTime: number;
  resistance: number;
  dirt: number;
  activePower?: Exclude<PowerKind, "clean" | "repair">;
  activePowerTime: number;
  inventory: Inventory;
  seed: number;
  nextSpawn: number;
  nextId: number;
  obstacles: Obstacle[];
  pickups: Pickup[];
  obstacleHits: number;
  blockedHits: number;
}

export type RunEvent =
  | { type: "pickup"; id: number; kind: PickupKind; power?: PowerKind; combo: number }
  | { type: "obstacle-cleared"; id: number; kind: ObstacleKind }
  | { type: "hit"; id: number; kind: ObstacleKind; damage: number; dirt: number }
  | { type: "shield-block"; id: number }
  | { type: "power-activated"; power: PowerKind; duration: number }
  | { type: "cleaned"; amount: number }
  | { type: "repaired"; amount: number }
  | { type: "stage-transition"; from: string; to: string }
  | { type: "game-over"; distance: number }
  | { type: "victory"; distance: number };

export interface StepResult {
  state: RunState;
  events: RunEvent[];
}

const INITIAL_SPEED = 13.5;
const MAX_SPEED = 22;
const SPAWN_AHEAD = 58;
const CLEANUP_BEHIND = 14;
const JUMP_SECONDS = 0.82;
const SLIDE_SECONDS = 0.64;
const DASH_SECONDS = 0.34;
const DASH_COOLDOWN = 2.4;
const INVULNERABILITY_SECONDS = 0.9;
const FIXED_STEP = 1 / 60;
const MAX_FRAME_DELTA = 0.2;
const MAX_CATCH_UP_STEPS = 12;
const LANES: readonly Lane[] = [-1, 0, 1];
const POWERS: readonly PowerKind[] = ["shield", "magnet", "clean", "repair"];

const HAZARDS: Record<ObstacleKind, { damage: number; dirt: number; slip: number }> = {
  "traffic-cone": { damage: 6, dirt: 4, slip: 0 },
  pothole: { damage: 12, dirt: 5, slip: 0 },
  "paint-can": { damage: 8, dirt: 25, slip: 0 },
  "oil-spill": { damage: 14, dirt: 15, slip: 1.5 },
  "water-splash": { damage: 5, dirt: -8, slip: 0.65 },
  "low-gate": { damage: 10, dirt: 4, slip: 0 },
  "road-barrier": { damage: 13, dirt: 5, slip: 0 },
  "parked-van": { damage: 20, dirt: 6, slip: 0 },
  "laundry-line": { damage: 7, dirt: 12, slip: 0 },
  "roof-gap": { damage: 18, dirt: 0, slip: 0 },
  "suspended-sign": { damage: 10, dirt: 0, slip: 0 },
};

const ACTION_DURATION: Record<"jump" | "slide" | "dash", number> = {
  jump: JUMP_SECONDS,
  slide: SLIDE_SECONDS,
  dash: DASH_SECONDS,
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function random(seed: number): [number, number] {
  let value = (seed + 0x6d2b79f5) | 0;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return [((value ^ (value >>> 14)) >>> 0) / 4294967296, (seed + 1) >>> 0];
}

export function createRun(seed = Date.now() >>> 0): RunState {
  return {
    status: "ready",
    mode: "cap-run",
    stageId: "urban-run",
    distance: 0,
    speed: INITIAL_SPEED,
    elapsed: 0,
    stepRemainder: 0,
    score: 0,
    coins: 0,
    combo: 0,
    lane: 0,
    action: "run",
    actionTime: 0,
    laneChangeCooldown: 0,
    dashCooldown: 0,
    dashTime: 0,
    invulnerability: 0,
    slipperyTime: 0,
    resistance: 100,
    dirt: 0,
    activePowerTime: 0,
    inventory: { shield: 0, magnet: 0, clean: 0, repair: 0 },
    seed: seed >>> 0,
    nextSpawn: 17,
    nextId: 1,
    obstacles: [],
    pickups: [],
    obstacleHits: 0,
    blockedHits: 0,
  };
}

export function startRun(state: RunState): RunState {
  return state.status === "ready" ? { ...state, status: "running" } : state;
}

export function pauseRun(state: RunState): RunState {
  return state.status === "running" ? { ...state, status: "paused" } : state;
}

export function resumeRun(state: RunState): RunState {
  return state.status === "paused" ? { ...state, status: "running" } : state;
}

export function moveLane(state: RunState, direction: -1 | 1): RunState {
  if (state.status !== "running" || state.mode !== "cap-rush" || state.laneChangeCooldown > 0) return state;
  const lane = clamp(state.lane + direction, -1, 1) as Lane;
  return lane === state.lane ? state : { ...state, lane, laneChangeCooldown: 0.15 };
}

export function jump(state: RunState): RunState {
  if (state.status !== "running" || state.action === "jump" || state.action === "stunned" || state.action === "fall") return state;
  return { ...state, action: "jump", actionTime: JUMP_SECONDS };
}

export function slide(state: RunState): RunState {
  if (state.status !== "running" || state.action === "stunned" || state.action === "fall") return state;
  return { ...state, action: "slide", actionTime: SLIDE_SECONDS };
}

export function dash(state: RunState): RunState {
  if (state.status !== "running" || state.dashCooldown > 0 || state.action === "stunned") return state;
  return {
    ...state,
    action: "dash",
    actionTime: DASH_SECONDS,
    dashCooldown: DASH_COOLDOWN,
    dashTime: DASH_SECONDS,
    invulnerability: Math.max(state.invulnerability, DASH_SECONDS),
  };
}

export function activatePower(state: RunState, power?: PowerKind): { state: RunState; events: RunEvent[] } {
  if (state.status !== "running") return { state, events: [] };
  const selected = power ?? (POWERS.find((kind) => state.inventory[kind] > 0));
  if (!selected || state.inventory[selected] < 1) return { state, events: [] };
  const inventory = { ...state.inventory, [selected]: state.inventory[selected] - 1 };

  if (selected === "clean") {
    const amount = Math.min(60, state.dirt);
    return {
      state: { ...state, inventory, dirt: Math.max(0, state.dirt - 60) },
      events: [{ type: "cleaned", amount }],
    };
  }
  if (selected === "repair") {
    const amount = Math.min(35, 100 - state.resistance);
    return {
      state: { ...state, inventory, resistance: Math.min(100, state.resistance + 35) },
      events: [{ type: "repaired", amount }],
    };
  }

  const duration = selected === "shield" ? 5.5 : 6;
  return {
    state: { ...state, inventory, activePower: selected, activePowerTime: duration },
    events: [{ type: "power-activated", power: selected, duration }],
  };
}

function laneForMode(value: number, mode: UrbanMode): Lane {
  return mode === "cap-run" ? 0 : LANES[Math.floor(value * LANES.length)]!;
}

function obstacleFor(mode: UrbanMode, roll: number, difficulty: number): ObstacleKind {
  if (mode === "cap-run") {
    const index = Math.floor(roll * (5 + Math.floor(difficulty * 2)));
    return ([
      "traffic-cone", "pothole", "paint-can", "oil-spill", "water-splash",
      "low-gate", "parked-van", "laundry-line",
    ] as const)[Math.min(index, 7)]!;
  }
  if (roll < 0.2) return "traffic-cone";
  if (roll < 0.38) return "pothole";
  if (roll < 0.52) return "paint-can";
  if (roll < 0.66) return "oil-spill";
  if (roll < 0.76) return "water-splash";
  if (roll < 0.87) return "road-barrier";
  if (roll < 0.96) return "parked-van";
  return "laundry-line";
}

function spawnAhead(state: RunState): Pick<RunState, "obstacles" | "pickups" | "nextId" | "seed" | "nextSpawn"> {
  let { obstacles, pickups, nextId, seed, nextSpawn } = state;
  const difficulty = clamp(state.distance / URBAN_STREETS_END, 0, 1);
  // Authored CAP RUN beats use a monotonic cursor; do not spawn RUSH hazards
  // before the transition, or reinterpret a lateral hazard in the new mode.
  if (state.mode === "cap-run") {
    while (nextSpawn < URBAN_STAGE_END) {
      const beat = getNextRunBeat(nextSpawn);
      if (!beat) { nextSpawn = URBAN_STAGE_END; break; }
      if (beat.distance >= state.distance + SPAWN_AHEAD) break;
      obstacles = [...obstacles, { id: nextId++, lane: 0, kind: beat.obstacle, distance: beat.distance, cleared: false }];
      for (let index = 0; index < beat.coinCount; index++) {
        const t = index / Math.max(1, beat.coinCount - 1);
        const height = beat.coinPath === "arc" ? .09 * Math.sin(Math.PI * t) : beat.coinPath === "stair" ? .075 * t : 0;
        pickups = [...pickups, { id: nextId++, lane: 0, kind: "coin", distance: beat.distance - 8 + index * 2, collected: false, height }];
      }
      // Deterministic supplies along the authored route, independent of render FPS.
      if ([105, 253, 397, 541, 685].includes(beat.distance)) {
        const power = POWERS[Math.floor(beat.distance / 100) % POWERS.length]!;
        pickups = [...pickups, { id: nextId++, lane: 0, kind: "power", power, distance: beat.distance + 7, collected: false }];
      }
      nextSpawn = beat.distance + .01;
    }
    return { obstacles, pickups, nextId, seed, nextSpawn };
  }
  nextSpawn = Math.max(URBAN_STAGE_END + 17, nextSpawn);
  while (nextSpawn < Math.min(URBAN_STREETS_END, state.distance + SPAWN_AHEAD)) {
    let laneRoll: number;
    [laneRoll, seed] = random(seed);
    let typeRoll: number;
    [typeRoll, seed] = random(seed);
    const kind = obstacleFor(state.mode, typeRoll, difficulty);
    const lane = laneForMode(laneRoll, state.mode);
    obstacles = [...obstacles, { id: nextId++, lane, kind, distance: nextSpawn, cleared: false }];

    let coinRoll: number;
    [coinRoll, seed] = random(seed);
    if (coinRoll < 0.9) {
      const coinLane = LANES.find((candidate) => candidate !== lane) ?? 0;
      const count = 3 + Math.floor(difficulty * 2);
      for (let index = 0; index < count; index += 1) {
        pickups = [...pickups, {
          id: nextId++,
          lane: coinLane,
          kind: "coin",
          distance: nextSpawn - 8 + index * 2.2,
          collected: false,
        }];
      }
    }

    let powerRoll: number;
    [powerRoll, seed] = random(seed);
    if (powerRoll < 0.075 && state.distance > 80) {
      let powerIndex: number;
      [powerIndex, seed] = random(seed);
      pickups = [...pickups, {
        id: nextId++,
        lane: LANES[Math.floor(powerIndex * LANES.length)]!,
        kind: "power",
        power: POWERS[Math.floor(powerIndex * POWERS.length)]!,
        distance: nextSpawn + 6,
        collected: false,
      }];
    }
    const spacingRoll = Math.floor(typeRoll * 6);
    nextSpawn += Math.max(26, 40 - difficulty * 7 + spacingRoll);
  }
  return { obstacles, pickups, nextId, seed, nextSpawn };
}

function canClear(kind: ObstacleKind, action: RunnerAction): boolean {
  if (action === "dash") return true;
  if (["pothole", "paint-can", "water-splash", "oil-spill", "traffic-cone", "road-barrier", "parked-van", "roof-gap"].includes(kind)) {
    return action === "jump";
  }
  if (kind === "low-gate" || kind === "laundry-line" || kind === "suspended-sign") return action === "slide";
  return false;
}

function collectPickup(state: RunState, pickup: Pickup, events: RunEvent[]): RunState {
  if (pickup.kind === "coin") {
    events.push({ type: "pickup", id: pickup.id, kind: "coin", combo: state.combo + 1 });
    return { ...state, coins: state.coins + 1, combo: state.combo + 1, score: state.score + 150 + Math.min(state.combo, 10) * 10 };
  }
  if (!pickup.power) return state;
  events.push({ type: "pickup", id: pickup.id, kind: "power", power: pickup.power, combo: state.combo });
  return { ...state, inventory: { ...state.inventory, [pickup.power]: state.inventory[pickup.power] + 1 } };
}

/** Advance the offline Urban Streets run; frames are clamped to keep collision timings stable. */
export function stepRun(state: RunState, deltaSeconds: number): StepResult {
  if (state.status !== "running" || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return { state, events: [] };
  const dt = Math.min(deltaSeconds, FIXED_STEP);
  const elapsed = state.elapsed + dt;
  const speed = Math.min(MAX_SPEED, INITIAL_SPEED + elapsed * 0.08);
  const distance = Math.min(URBAN_STREETS_END, state.distance + speed * dt);
  const actionTime = Math.max(0, state.actionTime - dt);
  const dashCooldown = Math.max(0, state.dashCooldown - dt);
  const dashTime = Math.max(0, state.dashTime - dt);
  const laneChangeCooldown = Math.max(0, state.laneChangeCooldown - dt);
  const invulnerability = Math.max(0, state.invulnerability - dt);
  const slipperyTime = Math.max(0, state.slipperyTime - dt);
  const activePowerTime = Math.max(0, state.activePowerTime - dt);
  const activePower = activePowerTime > 0 ? state.activePower : undefined;
  const action: RunnerAction = actionTime > 0 ? state.action : "run";
  const stage = stageAtDistance(Math.min(distance, URBAN_STREETS_END - 0.001));
  const mode = stage.mode === "cap-rush" ? "cap-rush" : "cap-run";
  const spawned = spawnAhead({ ...state, distance, elapsed, speed, mode });
  const events: RunEvent[] = [];
  let working: RunState = {
    ...state,
    ...spawned,
    elapsed,
    distance,
    speed,
    mode,
    stageId: stage.id,
    action,
    actionTime,
    dashCooldown,
    dashTime,
    laneChangeCooldown,
    invulnerability,
    slipperyTime,
    activePowerTime,
    activePower,
    score: state.score + (Math.floor(distance) - Math.floor(state.distance)),
  };
  const obstacles = spawned.obstacles.map((obstacle) => {
    if (obstacle.cleared || obstacle.distance > distance || obstacle.distance <= state.distance) return obstacle;
    const currentLane = working.mode === "cap-run" ? 0 : working.lane;
    if (obstacle.lane !== currentLane) return obstacle;
    if (canClear(obstacle.kind, working.action)) {
      events.push({ type: "obstacle-cleared", id: obstacle.id, kind: obstacle.kind });
      working = { ...working, score: working.score + 45 };
      return { ...obstacle, cleared: true };
    }
    if (working.dashTime > 0 || working.invulnerability > 0 || working.activePower === "shield") {
      working = { ...working, blockedHits: working.blockedHits + 1 };
      events.push({ type: "shield-block", id: obstacle.id });
      return { ...obstacle, cleared: true };
    }
    const hazard = HAZARDS[obstacle.kind];
    const dirt = hazard.dirt;
    working = {
      ...working,
      resistance: clamp(working.resistance - hazard.damage, 0, 100),
      dirt: clamp(working.dirt + dirt, 0, 100),
      invulnerability: INVULNERABILITY_SECONDS,
      slipperyTime: Math.max(working.slipperyTime, hazard.slip),
      combo: 0,
      obstacleHits: working.obstacleHits + 1,
      action: "stunned",
      actionTime: 0.28,
    };
    events.push({ type: "hit", id: obstacle.id, kind: obstacle.kind, damage: hazard.damage, dirt: Math.max(0, dirt) });
    if (working.resistance <= 0) {
      working = { ...working, status: "over", action: "fall" };
      events.push({ type: "game-over", distance });
    }
    return { ...obstacle, cleared: true };
  });

  const pickups = spawned.pickups.map((pickup) => {
    if (pickup.collected || pickup.distance <= state.distance) return pickup;
    const magnetReach = working.activePower === "magnet" && pickup.kind === "coin" && pickup.distance <= distance + 2.5;
    if (pickup.distance > distance && !magnetReach) return pickup;
    const laneMatches = working.mode === "cap-run" || pickup.lane === working.lane;
    if (!laneMatches && !magnetReach) return pickup;
    working = collectPickup(working, pickup, events);
    return { ...pickup, collected: true };
  });

  if (state.stageId !== stage.id) events.push({ type: "stage-transition", from: state.stageId, to: stage.id });
  if (distance >= URBAN_STREETS_END && working.status === "running") {
    working = { ...working, status: "victory", action: "victory" };
    events.push({ type: "victory", distance: URBAN_STREETS_END });
  }

  if (working.resistance <= 0 && working.status !== "over") {
    working = { ...working, status: "over", action: "fall" };
    events.push({ type: "game-over", distance });
  }

  return {
    state: {
      ...working,
      obstacles: obstacles.filter((item) => item.distance > distance - CLEANUP_BEHIND),
      pickups: pickups.filter((item) => item.distance > distance - CLEANUP_BEHIND),
    },
    events,
  };
}

/**
 * Advance the rules at a fixed 60 Hz while retaining fractional time between
 * render frames. A short catch-up window absorbs low but usable render rates;
 * a long browser stall is capped so returning from sleep cannot teleport DASH.
 */
export function advanceRun(state: RunState, deltaSeconds: number): StepResult {
  if (state.status !== "running" || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return { state, events: [] };
  const accepted = clamp(deltaSeconds, 0, MAX_FRAME_DELTA);
  let accumulated = state.stepRemainder + accepted;
  const steps = Math.min(MAX_CATCH_UP_STEPS, Math.floor((accumulated + 1e-9) / FIXED_STEP));
  let next = state;
  const events: RunEvent[] = [];
  for (let index = 0; index < steps && next.status === "running"; index += 1) {
    const result = stepRun(next, FIXED_STEP);
    next = result.state;
    events.push(...result.events);
  }
  accumulated -= steps * FIXED_STEP;
  // Discard excess backlog only after the bounded catch-up budget was reached.
  const stepRemainder = steps === MAX_CATCH_UP_STEPS ? 0 : Math.max(0, accumulated);
  return { state: { ...next, stepRemainder }, events };
}

export function formatResistance(value: number): number {
  return Math.round(clamp(value, 0, 100));
}

export function getCurrentStage(state: RunState) {
  return stageAtDistance(state.distance);
}

export function getCurrentWorld(state: RunState) {
  return worldAtDistance(state.distance);
}

export function isUrbanVictory(state: RunState): boolean {
  return state.status === "victory" && state.distance >= URBAN_STREETS_END;
}

export const campaignLength = CAMPAIGN_DISTANCE;
export const urbanStageDistance = URBAN_STAGE_END;
