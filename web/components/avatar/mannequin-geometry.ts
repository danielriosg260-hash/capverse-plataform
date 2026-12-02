import { BufferGeometry, Float32BufferAttribute } from "three";

type Ring = readonly [height: number, halfWidth: number, front: number, back: number, centerZ?: number];

const head: Ring[] = [
  [-.191, .006, .012, .012, .028], [-.181, .032, .038, .034, .025],
  [-.169, .046, .048, .039, .018], [-.151, .058, .059, .047, .01],
  [-.133, .069, .066, .059, .003], [-.112, .079, .071, .072],
  [-.091, .083, .073, .081], [-.071, .082, .076, .087],
  [-.051, .086, .084, .091], [-.032, .092, .093, .095],
  [-.013, .096, .099, .099], [0, .096, .100, .100],
  [.015, .093, .097, .096], [.031, .084, .087, .084, -.002],
  [.046, .071, .073, .070, -.004], [.058, .052, .052, .051, -.006],
  [.067, .027, .027, .025, -.008], [.07, .001, .001, .001, -.009],
];

const torso: Ring[] = [
  [-.327, .001, .001, .001], [-.324, .153, .076, .078], [-.308, .162, .078, .079],
  [-.289, .156, .071, .076], [-.272, .137, .057, .065],
  [-.255, .101, .049, .052], [-.237, .062, .041, .044],
  [-.219, .043, .038, .039], [-.191, .041, .038, .040],
  [-.172, .041, .035, .039], [-.166, .001, .001, .001],
];

function gaussian(x: number, y: number, centerX: number, centerY: number, width: number, height: number) {
  return Math.exp(-(((x - centerX) / width) ** 2 + ((y - centerY) / height) ** 2));
}

function facialRelief(x: number, y: number) {
  const side = Math.abs(x);
  return .014 * gaussian(x, y, 0, -.091, .014, .034)
    + .024 * gaussian(x, y, 0, -.111, .018, .015)
    + .005 * gaussian(side, y, .018, -.119, .011, .009)
    - .009 * gaussian(side, y, .039, -.086, .021, .016)
    + .005 * gaussian(side, y, .038, -.067, .027, .009)
    + .007 * gaussian(side, y, .052, -.111, .025, .024)
    + .008 * gaussian(x, y, 0, -.148, .031, .009)
    - .0035 * gaussian(x, y, 0, -.146, .028, .0026)
    + .005 * gaussian(x, y, 0, -.171, .031, .011);
}

function loft(rings: Ring[], sculptFace = false) {
  const positions: number[] = [];
  const indices: number[] = [];
  const sides = 96;
  const samplesPerBand = 4;
  const samples = (rings.length - 1) * samplesPerBand;

  for (let row = 0; row <= samples; row++) {
    const band = Math.min(Math.floor(row / samplesPerBand), rings.length - 2);
    const t = row / samplesPerBand - band;
    const [a, b] = [rings[band], rings[band + 1]];
    const previous = rings[Math.max(0, band - 1)];
    const nextRing = rings[Math.min(rings.length - 1, band + 2)];
    const span = b[0] - a[0];
    const mix = (index: number) => {
      const from = a[index] ?? 0;
      const to = b[index] ?? 0;
      const outgoing = (to - (previous[index] ?? 0)) / (b[0] - previous[0]) * span;
      const incoming = ((nextRing[index] ?? 0) - from) / (nextRing[0] - a[0]) * span;
      const eased = t * t * (3 - 2 * t);
      return from * (1 - eased) + to * eased + outgoing * t * (1 - t) ** 2 - incoming * t * t * (1 - t);
    };
    const y = a[0] + span * t;
    const radius = Math.max(.001, mix(1));
    const center = mix(4);

    for (let column = 0; column < sides; column++) {
      const angle = column / sides * Math.PI * 2;
      const forward = Math.cos(angle);
      const x = radius * Math.sin(angle);
      const z = center + forward * mix(forward >= 0 ? 2 : 3);
      const relief = sculptFace ? facialRelief(x, y) * Math.max(0, forward) ** 2 : 0;
      positions.push(x, y, z + relief);
      if (row < samples) {
        const current = row * sides + column;
        const next = row * sides + (column + 1) % sides;
        indices.push(current, next, current + sides, next, next + sides, current + sides);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

export function createMannequin() {
  return { head: loft(head, true), torso: loft(torso) };
}
