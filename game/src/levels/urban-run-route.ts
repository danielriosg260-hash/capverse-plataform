import type { ObstacleKind } from "../core/engine";

export type RunFeatureKind = "ramp" | "platform" | "gap" | "overpass" | "awning" | "bus-deck";
export type CoinPath = "ground" | "arc" | "stair";

export interface UrbanRunSegment {
  id: string;
  name: string;
  start: number;
  end: number;
  surface: "plaza" | "rooftop" | "gallery" | "terminal" | "canal" | "awning" | "construction" | "last-roof";
  elevation: number;
  speedFactor: number;
  features: ReadonlyArray<{ at: number; kind: RunFeatureKind; length: number; elevation: number }>;
}

export interface RunBeat {
  distance: number;
  obstacle: ObstacleKind;
  requiredAction: "jump" | "slide";
  coinPath: CoinPath;
  coinCount: number;
}

export const URBAN_RUN_SEGMENTS: readonly UrbanRunSegment[] = [
  { id: "market-night", name: "MERCADO NOCTURNO", start: 0, end: 95, surface: "plaza", elevation: 0, speedFactor: 1, features: [{ at: 12, kind: "ramp", length: 18, elevation: .28 }, { at: 52, kind: "platform", length: 20, elevation: .4 }, { at: 77, kind: "awning", length: 14, elevation: .55 }] },
  { id: "stepped-roofs", name: "TEJADOS ESCALONADOS", start: 95, end: 190, surface: "rooftop", elevation: .35, speedFactor: 1.02, features: [{ at: 101, kind: "platform", length: 22, elevation: .72 }, { at: 125, kind: "gap", length: 9, elevation: .72 }, { at: 148, kind: "ramp", length: 20, elevation: .32 }, { at: 172, kind: "platform", length: 18, elevation: .5 }] },
  { id: "neon-gallery", name: "GALERÍA DE NEÓN", start: 190, end: 285, surface: "gallery", elevation: .18, speedFactor: 1, features: [{ at: 198, kind: "overpass", length: 24, elevation: .72 }, { at: 221, kind: "platform", length: 20, elevation: .48 }, { at: 252, kind: "awning", length: 18, elevation: .6 }, { at: 270, kind: "gap", length: 8, elevation: .55 }] },
  { id: "bus-terminal", name: "TERMINAL DE BUSES", start: 285, end: 380, surface: "terminal", elevation: .12, speedFactor: 1.04, features: [{ at: 289, kind: "bus-deck", length: 27, elevation: .4 }, { at: 319, kind: "platform", length: 20, elevation: .6 }, { at: 348, kind: "ramp", length: 20, elevation: .22 }, { at: 366, kind: "overpass", length: 12, elevation: .7 }] },
  { id: "canal-walk", name: "CANAL ELEVADO", start: 380, end: 475, surface: "canal", elevation: .5, speedFactor: 1.1, features: [{ at: 384, kind: "platform", length: 18, elevation: .82 }, { at: 409, kind: "gap", length: 10, elevation: .82 }, { at: 432, kind: "platform", length: 25, elevation: .76 }, { at: 461, kind: "ramp", length: 16, elevation: .4 }] },
  { id: "awning-street", name: "CALLE DE TOLDOS", start: 475, end: 570, surface: "awning", elevation: .22, speedFactor: 1, features: [{ at: 479, kind: "awning", length: 24, elevation: .62 }, { at: 506, kind: "platform", length: 19, elevation: .48 }, { at: 532, kind: "overpass", length: 20, elevation: .7 }, { at: 558, kind: "ramp", length: 18, elevation: .28 }] },
  { id: "night-construction", name: "OBRAS DEL DISTRITO", start: 570, end: 665, surface: "construction", elevation: .28, speedFactor: 1.03, features: [{ at: 575, kind: "ramp", length: 20, elevation: .54 }, { at: 600, kind: "gap", length: 9, elevation: .54 }, { at: 623, kind: "platform", length: 22, elevation: .7 }, { at: 650, kind: "overpass", length: 15, elevation: .74 }] },
  { id: "last-rooftop", name: "ÚLTIMO TEJADO", start: 665, end: 750, surface: "last-roof", elevation: .5, speedFactor: 1.12, features: [{ at: 668, kind: "platform", length: 22, elevation: .82 }, { at: 694, kind: "gap", length: 10, elevation: .82 }, { at: 717, kind: "ramp", length: 18, elevation: .45 }, { at: 739, kind: "bus-deck", length: 10, elevation: .55 }] },
];

/** Fixed, authored beats make the first 750 m a sequence of distinct routes rather than random flat-road spawns. */
export const CAP_RUN_BEATS: readonly RunBeat[] = [
  { distance: 28, obstacle: "traffic-cone", requiredAction: "jump", coinPath: "arc", coinCount: 4 },
  { distance: 51, obstacle: "low-gate", requiredAction: "slide", coinPath: "ground", coinCount: 4 },
  { distance: 75, obstacle: "pothole", requiredAction: "jump", coinPath: "arc", coinCount: 4 },
  { distance: 105, obstacle: "suspended-sign", requiredAction: "slide", coinPath: "ground", coinCount: 3 },
  { distance: 129, obstacle: "roof-gap", requiredAction: "jump", coinPath: "stair", coinCount: 5 },
  { distance: 153, obstacle: "traffic-cone", requiredAction: "jump", coinPath: "arc", coinCount: 4 },
  { distance: 177, obstacle: "laundry-line", requiredAction: "slide", coinPath: "ground", coinCount: 4 },
  { distance: 205, obstacle: "paint-can", requiredAction: "jump", coinPath: "arc", coinCount: 4 },
  { distance: 229, obstacle: "roof-gap", requiredAction: "jump", coinPath: "stair", coinCount: 5 },
  { distance: 253, obstacle: "low-gate", requiredAction: "slide", coinPath: "ground", coinCount: 4 },
  { distance: 277, obstacle: "traffic-cone", requiredAction: "jump", coinPath: "arc", coinCount: 4 },
  { distance: 301, obstacle: "parked-van", requiredAction: "jump", coinPath: "stair", coinCount: 5 },
  { distance: 325, obstacle: "traffic-cone", requiredAction: "jump", coinPath: "arc", coinCount: 4 },
  { distance: 349, obstacle: "roof-gap", requiredAction: "jump", coinPath: "stair", coinCount: 5 },
  { distance: 373, obstacle: "road-barrier", requiredAction: "jump", coinPath: "arc", coinCount: 4 },
  { distance: 397, obstacle: "oil-spill", requiredAction: "jump", coinPath: "arc", coinCount: 4 },
  { distance: 421, obstacle: "roof-gap", requiredAction: "jump", coinPath: "stair", coinCount: 5 },
  { distance: 445, obstacle: "low-gate", requiredAction: "slide", coinPath: "ground", coinCount: 4 },
  { distance: 469, obstacle: "parked-van", requiredAction: "jump", coinPath: "stair", coinCount: 5 },
  { distance: 493, obstacle: "roof-gap", requiredAction: "jump", coinPath: "stair", coinCount: 5 },
  { distance: 517, obstacle: "laundry-line", requiredAction: "slide", coinPath: "ground", coinCount: 4 },
  { distance: 541, obstacle: "traffic-cone", requiredAction: "jump", coinPath: "arc", coinCount: 4 },
  { distance: 565, obstacle: "roof-gap", requiredAction: "jump", coinPath: "stair", coinCount: 5 },
  { distance: 589, obstacle: "road-barrier", requiredAction: "jump", coinPath: "arc", coinCount: 4 },
  { distance: 613, obstacle: "low-gate", requiredAction: "slide", coinPath: "ground", coinCount: 4 },
  { distance: 637, obstacle: "pothole", requiredAction: "jump", coinPath: "arc", coinCount: 4 },
  { distance: 661, obstacle: "roof-gap", requiredAction: "jump", coinPath: "stair", coinCount: 5 },
  { distance: 685, obstacle: "suspended-sign", requiredAction: "slide", coinPath: "ground", coinCount: 4 },
  { distance: 709, obstacle: "parked-van", requiredAction: "jump", coinPath: "stair", coinCount: 5 },
  { distance: 733, obstacle: "roof-gap", requiredAction: "jump", coinPath: "stair", coinCount: 5 },
];

export function getUrbanRunSegment(distance: number): UrbanRunSegment {
  return URBAN_RUN_SEGMENTS.find((segment) => distance >= segment.start && distance < segment.end) ?? URBAN_RUN_SEGMENTS.at(-1)!;
}

export function getNextRunBeat(distance: number): RunBeat | undefined {
  return CAP_RUN_BEATS.find((beat) => beat.distance >= distance - 1e-6);
}

export function validateRunPatternSpacing(): { valid: boolean; minSpacing: number; violations: string[] } {
  const violations: string[] = [];
  let minSpacing = Infinity;
  for (let index = 1; index < CAP_RUN_BEATS.length; index += 1) {
    const previous = CAP_RUN_BEATS[index - 1]!, next = CAP_RUN_BEATS[index]!;
    const spacing = next.distance - previous.distance; minSpacing = Math.min(minSpacing, spacing);
    const required = previous.requiredAction === "jump" && next.requiredAction === "jump" ? 18.1 : 14.2;
    if (spacing < required) violations.push(`${previous.distance}–${next.distance}m: ${spacing}m is below the ${required}m recovery window.`);
  }
  if (CAP_RUN_BEATS.some((beat) => beat.distance <= 0 || beat.distance >= 750)) violations.push("A beat is outside the playable CAP RUN interval.");
  return { valid: violations.length === 0, minSpacing, violations };
}
