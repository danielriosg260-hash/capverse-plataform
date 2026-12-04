export type ModeId = "cap-run" | "cap-rush" | "cap-fly" | "cap-boss" | "mixed";
export type StageStatus = "playable" | "planned";

export interface CampaignStage {
  id: string;
  name: string;
  start: number;
  end: number;
  mode: ModeId;
  status: StageStatus;
}

export interface CampaignWorld {
  id: string;
  name: string;
  start: number;
  end: number;
  color: string;
  atmosphere: string;
  stages: readonly CampaignStage[];
}

export const CAMPAIGN_DISTANCE = 10_000;
export const URBAN_STREETS_END = 1_500;
export const URBAN_STAGE_END = 750;

export const CAMPAIGN: readonly CampaignWorld[] = [
  {
    id: "urban-streets",
    name: "Urban Streets",
    start: 0,
    end: 1_500,
    color: "#eaa66b",
    atmosphere: "Una ciudad nocturna que sigue despierta: mercados de esquina, buses, terrazas, grafiti y neón cálido sobre pavimento húmedo.",
    stages: [
      { id: "urban-run", name: "La ruta de las luces", start: 0, end: 750, mode: "cap-run", status: "playable" },
      { id: "urban-rush", name: "Último bus", start: 750, end: 1_500, mode: "cap-rush", status: "playable" },
    ],
  },
  {
    id: "cap-factory",
    name: "Cap Factory",
    start: 1_500,
    end: 3_000,
    color: "#ef774c",
    atmosphere: "Fábrica textil futurista, telares, vapor, chispas y una máquina de confección fuera de control.",
    stages: [
      { id: "factory-run", name: "Turno de noche", start: 1_500, end: 2_250, mode: "cap-run", status: "planned" },
      { id: "factory-boss", name: "La gran costura", start: 2_250, end: 3_000, mode: "cap-boss", status: "planned" },
    ],
  },
  {
    id: "underground",
    name: "Underground",
    start: 3_000,
    end: 4_500,
    color: "#59c7bc",
    atmosphere: "Túneles, estaciones vacías, tuberías que respiran vapor y agua que refleja luces de otro lado.",
    stages: [
      { id: "underground-rush", name: "Nivel de servicio", start: 3_000, end: 3_750, mode: "cap-rush", status: "planned" },
      { id: "underground-fly", name: "Vía de escape", start: 3_750, end: 4_500, mode: "cap-fly", status: "planned" },
    ],
  },
  {
    id: "gold-district",
    name: "Gold District",
    start: 4_500,
    end: 6_000,
    color: "#e9c773",
    atmosphere: "Rascacielos, vidrio, terrazas elevadas y reflejos de oro viejo a la primera luz.",
    stages: [
      { id: "gold-run", name: "Sobre el vidrio", start: 4_500, end: 5_250, mode: "cap-run", status: "planned" },
      { id: "gold-rush", name: "Carrera de altura", start: 5_250, end: 6_000, mode: "cap-rush", status: "planned" },
    ],
  },
  {
    id: "cyberverse",
    name: "Cyberverse",
    start: 6_000,
    end: 8_000,
    color: "#aa7df0",
    atmosphere: "Circuitos abiertos, portales violetas, drones y una ciudad que cambia sus reglas en pleno vuelo.",
    stages: [
      { id: "cyber-fly", name: "Tránsito de datos", start: 6_000, end: 7_000, mode: "cap-fly", status: "planned" },
      { id: "cyber-boss", name: "Núcleo móvil", start: 7_000, end: 8_000, mode: "cap-boss", status: "planned" },
    ],
  },
  {
    id: "obsidian-zone",
    name: "Obsidian Zone",
    start: 8_000,
    end: CAMPAIGN_DISTANCE,
    color: "#ef765b",
    atmosphere: "Roca volcánica, maquinaria de fundición, ceniza en el aire y lava que ilumina el final.",
    stages: [
      { id: "obsidian-mix", name: "La última frontera", start: 8_000, end: 9_000, mode: "mixed", status: "planned" },
      { id: "obsidian-boss", name: "Más allá del cap", start: 9_000, end: CAMPAIGN_DISTANCE, mode: "cap-boss", status: "planned" },
    ],
  },
];

export const PLAYABLE_STAGES = CAMPAIGN.flatMap((world) => world.stages)
  .filter((stage) => stage.status === "playable");

export function stageAtDistance(distance: number): CampaignStage {
  for (const world of CAMPAIGN) {
    const stage = world.stages.find((item) => distance >= item.start && distance < item.end);
    if (stage) return stage;
  }
  return CAMPAIGN.at(-1)!.stages.at(-1)!;
}

export function worldAtDistance(distance: number): CampaignWorld {
  return CAMPAIGN.find((world) => distance >= world.start && distance < world.end)
    ?? CAMPAIGN.at(-1)!;
}
