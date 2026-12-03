import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const output = path.resolve("public/editorial/sketches");
await fs.mkdir(output, { recursive: true });
const round = n => Number(n.toFixed(1));

// Trace the exterior pixel-cell edges, then simplify each closed contour.
function outlines(mask, w, h, minimum = 14) {
  const edges = new Map();
  const stride = w + 1;
  const add = (x, y, nx, ny) => {
    const key = y * stride + x;
    const next = ny * stride + nx;
    if (edges.has(key)) edges.get(key).push(next);
    else edges.set(key, [next]);
  };
  const filled = (x, y) => x >= 0 && x < w && y >= 0 && y < h && mask[y * w + x];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!filled(x, y)) continue;
      if (!filled(x, y - 1)) add(x, y, x + 1, y);
      if (!filled(x + 1, y)) add(x + 1, y, x + 1, y + 1);
      if (!filled(x, y + 1)) add(x + 1, y + 1, x, y + 1);
      if (!filled(x - 1, y)) add(x, y + 1, x, y);
    }
  }
  const point = index => [index % stride, Math.floor(index / stride)];
  function simplify(points) {
    if (points.length <= 2) return points;
    const [x0, y0] = points[0];
    const [x1, y1] = points.at(-1);
    const dx = x1 - x0;
    const dy = y1 - y0;
    const length = dx * dx + dy * dy;
    let furthest = 0, split = 0;
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y] = points[i];
      const fraction = length ? Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / length)) : 0;
      const distance = (x - x0 - dx * fraction) ** 2 + (y - y0 - dy * fraction) ** 2;
      if (distance > furthest) { furthest = distance; split = i; }
    }
    if (furthest < .67) return [points[0], points.at(-1)];
    return [...simplify(points.slice(0, split + 1)).slice(0, -1), ...simplify(points.slice(split))];
  }
  const paths = [];
  while (edges.size) {
    const first = edges.keys().next().value;
    const points = [point(first)];
    let current = first;
    do {
      const choices = edges.get(current);
      if (!choices?.length) break;
      const next = choices.pop();
      if (!choices.length) edges.delete(current);
      current = next;
      points.push(point(current));
    } while (current !== first);
    if (points.length < minimum || current !== first) continue;
    const polygon = simplify(points).slice(0, -1);
    if (polygon.length < 3) continue;
    paths.push("M" + polygon.map(([x, y]) => x + " " + y).join("L") + "Z");
  }
  return paths.join("");
}

function smooth(values, w, h, radius) {
  const horizontal = new Float32Array(values.length);
  const output = new Float32Array(values.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let j = -radius; j <= radius; j++) sum += values[y * w + Math.max(0, Math.min(w - 1, x + j))];
      horizontal[y * w + x] = sum / (radius * 2 + 1);
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let j = -radius; j <= radius; j++) sum += horizontal[Math.max(0, Math.min(h - 1, y + j)) * w + x];
      output[y * w + x] = sum / (radius * 2 + 1);
    }
  }
  return output;
}

function hatching(w, h, alpha, luma, angle, step, salt) {
  const groups = ["", "", ""];
  const slope = Math.tan(angle);
  for (let y = -h / 2; y < h * 1.5; y += step) {
    for (let x = 0; x < w; x += 3.5) {
      const ty = y + x * slope;
      if (ty < 1 || ty >= h - 1) continue;
      const pixel = Math.floor(ty) * w + Math.floor(x);
      if (alpha[pixel] < 230) continue;
      const darkness = 1 - Math.max(0, Math.min(1, (luma[pixel] - 6) / 103));
      const random = Math.sin((x * 8.15 + ty * 7.618 + salt) * 3.52) * 985.87;
      const noise = random - Math.floor(random);
      if (darkness * (salt > 1 ? .79 : 1.12) < noise) continue;
      const length = 2.5 + darkness * 8 + noise * 3;
      const index = Math.min(2, Math.floor(darkness * 3));
      groups[index] += `M${round(x)} ${round(ty)}l${round(length)} ${round(length * slope + (noise - .5) * 1.2)}`;
    }
  }
  return groups.map((d, i) => `<path d="${d}" opacity="${[.2, .35, .57][i]}"/>`).join("");
}

const sheet = (body, color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 620" fill="none"><rect width="840" height="620" fill="${color}"/>${body}</svg>\n`;
for (let position = 1; position <= 6; position++) {
  const id = "urban-00" + position;
  const { data, info: { width: w, height: h } } = await sharp(`public/editorial/coverflow/${id}.webp`)
    .resize({ width: 360 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const alpha = new Uint8Array(w * h);
  const luma = new Float32Array(w * h);
  for (let i = 0; i < alpha.length; i++) {
    alpha[i] = data[i * 4 + 3];
    luma[i] = .25 * data[i * 4] + .6 * data[i * 4 + 1] + .15 * data[i * 4 + 2];
  }
  const outer = outlines(alpha.map(a => a > 118), w, h, 28);
  const fine = smooth(luma, w, h, 1);
  const coarse = smooth(luma, w, h, 4);
  const safe = (index, a) => a > 210 && alpha[index - 4] > 200 && alpha[index + 4] > 200
      && alpha[index - w * 4] > 200 && alpha[index + w * 4] > 200;
  const marks = outlines(alpha.map((a, i) => safe(i, a) && fine[i] - coarse[i] > 5), w, h, 9);
  const creases = outlines(alpha.map((a, i) => safe(i, a) && coarse[i] - fine[i] > 5.2), w, h, 10);
  const shadow = outlines(alpha.map((a, i) => a > 190 && fine[i] < 28), w, h, 23);
  const midtone = outlines(alpha.map((a, i) => a > 190 && fine[i] < 50), w, h, 20);
  const graphiteScale = Math.min(684 / w, 464 / h);
  const graphitePosition = `translate(${round((840 - w * graphiteScale) / 2)} ${round((594 - h * graphiteScale) / 2)}) scale(${graphiteScale})`;
  const concept = sheet(`
    <defs><clipPath id="graphite-edge"><path d="${outer}"/></clipPath>
    <symbol id="trazo" viewBox="0 0 840 620"><path transform="${graphitePosition}" d="${outer}" pathLength="1"/></symbol>
    <pattern id="paper-grain" width="7" height="9" patternUnits="userSpaceOnUse"><path d="M1 3h.35M5 7h.3" stroke="#8b7960" opacity=".22"/></pattern></defs>
    <rect width="840" height="620" fill="url(#paper-grain)"/>
    <g stroke="#9e8f73" stroke-width="1" opacity=".57"><path d="M42 64V42h22m712 0h22v22M42 556v22h22m712 0h22v-22"/><path d="M64 552H776" stroke-dasharray="2 6"/></g>
    <g transform="${graphitePosition}">
      <path d="${outer}" fill="#e8e0d0" stroke="#282622" stroke-width="1.16" stroke-linejoin="round"/>
      <g clip-path="url(#graphite-edge)">
        <path d="${midtone}" fill="#bab09f" opacity=".47" fill-rule="evenodd"/>
        <path d="${shadow}" fill="#7b7265" opacity=".32" fill-rule="evenodd"/>
        <g stroke="#39332c" stroke-width=".44" stroke-linecap="round">${hatching(w,h,alpha,fine,-.49,2.15,1)}${hatching(w,h,alpha,fine,.35,3.05,2)}</g>
        <path d="${creases}" fill="#292621" fill-rule="evenodd" opacity=".51"/>
        <path d="${marks}" fill="#fff8e6" fill-rule="evenodd" opacity=".82"/>
      </g>
      <path d="${outer}" transform="translate(.9 .8)" stroke="#49423a" stroke-width=".46" stroke-dasharray="10 3 19 2" opacity=".57"/>
    </g>
    <text x="65" y="583" fill="#4b4336" font-family="monospace" font-size="14" letter-spacing="3">CAPVERSE / ESTUDIO A LÁPIZ</text>
    <text x="775" y="583" text-anchor="end" fill="#4b4336" font-family="monospace" font-size="14">0${position}</text>`, "#f4eddd");
  const scale = Math.min(475 / w, 416 / h);
  const baseX = 283 - w * scale / 2;
  const baseY = 303 - h * scale / 2;
  const crown = [w * .32, h * .19, w * .36, h * .32];
  const brim = [w * .17, h * .64, w * .66, h * .26];
  const detail = (box, top, label) => `
    <rect x="576" y="${top}" width="217" height="177" rx="5" fill="#171e19" stroke="#758475"/>
    <svg x="587" y="${top + 9}" width="195" height="139" viewBox="${box.map(round).join(" ")}" overflow="hidden" preserveAspectRatio="xMidYMid slice"><use href="#ink"/></svg>
    <text x="590" y="${top + 165}" fill="#caddba" font-family="monospace" font-size="13" letter-spacing="1.2">${label}</text>`.trim();
  const technical = sheet(`
    <defs>
      <symbol id="trazo" viewBox="0 0 840 620"><path transform="translate(${round(baseX)} ${round(baseY)}) scale(${scale})" d="${outer}" pathLength="1"/></symbol>
      <pattern id="draft-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" stroke="#607c6b" opacity=".23"/></pattern>
      <g id="ink"><path d="${outer}" stroke="#e0efda" stroke-width="1.1" stroke-linejoin="round"/>
        <path d="${marks}" fill="#b4c7ab" fill-rule="evenodd" opacity=".79"/>
        <path d="${creases}" fill="#91b186" fill-rule="evenodd" opacity=".66"/></g>
    </defs>
    <rect x="38" y="36" width="764" height="548" rx="5" fill="url(#draft-grid)" stroke="#687966"/>
    <path d="M283 87v410M67 303h457" stroke="#a9c98b" stroke-dasharray="7 6" opacity=".61"/>
    <g transform="translate(${round(baseX)} ${round(baseY)}) scale(${scale})">
      <use href="#ink"/>
      <g stroke="#dbf88a" stroke-dasharray="4 4" opacity=".86">
        ${[crown,brim].map(([x,y,width,height]) => `<rect x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}"/>`).join("")}
      </g>
    </g>
    <path d="M499 212h34l35-49M499 427h34l35-49" stroke="#a9c98b" opacity=".59"/>
    ${detail(crown, 91, "A / CORONA")}
    ${detail(brim, 296, "B / VISERA")}
    <text x="68" y="544" fill="#d4e4c9" font-family="monospace" font-size="15" letter-spacing="2">VISTA DE REFERENCIA</text>
    <text x="786" y="544" text-anchor="end" fill="#caddba" font-family="monospace" font-size="15" letter-spacing="2">ESTUDIO 0${position}</text>`, "#101713");
  await fs.writeFile(path.join(output, id + "-concepto.svg"), concept);
  await fs.writeFile(path.join(output, id + "-trazado.svg"), technical);
}
