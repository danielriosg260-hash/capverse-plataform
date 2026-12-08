import { readFile, readdir, mkdir, writeFile, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { decodeRgbaPng, encodeRgbaPng } from "./png-rgba.mjs";

export const FRAME_SIZE = 384;
export const PAGE_SIZE = 2048;
export const CELL_STEP = 388;
export const PAGE_MARGIN = 56;
export const COLUMNS = 5;
export const ROWS = 5;
export const FRAMES_PER_PAGE = COLUMNS * ROWS;
export const PIVOT = Object.freeze({ x: 192, y: 352, normalizedX: .5, normalizedY: 352 / 384 });
export const CLIPS = Object.freeze({
  idle: { count: 4, fps: 6, loop: true, group: "runner" },
  run: { count: 8, fps: 12, loop: true, group: "runner" },
  jump: { count: 5, fps: 12, loop: false, group: "runner" },
  fall: { count: 3, fps: 10, loop: true, group: "runner" },
  land: { count: 3, fps: 12, loop: false, group: "runner" },
  slide: { count: 4, fps: 12, loop: true, group: "runner" },
  dash: { count: 5, fps: 15, loop: false, group: "runner" },
  hit: { count: 4, fps: 12, loop: false, group: "runner" },
  power: { count: 6, fps: 12, loop: false, group: "emotes" },
  victory: { count: 8, fps: 12, loop: false, group: "emotes" },
  defeat: { count: 6, fps: 10, loop: false, group: "emotes" },
});

export function atlasFrameRect(slot) {
  if (!Number.isInteger(slot) || slot < 0 || slot >= FRAMES_PER_PAGE) throw new RangeError(`Atlas slot must be an integer from 0 to ${FRAMES_PER_PAGE - 1}.`);
  return { x: PAGE_MARGIN + (slot % COLUMNS) * CELL_STEP, y: PAGE_MARGIN + Math.floor(slot / COLUMNS) * CELL_STEP, w: FRAME_SIZE, h: FRAME_SIZE };
}

function assertAtlasGeometry() {
  const final = atlasFrameRect(FRAMES_PER_PAGE - 1);
  if (final.x + final.w + PAGE_MARGIN !== PAGE_SIZE || final.y + final.h + PAGE_MARGIN !== PAGE_SIZE) throw new Error("Atlas cell geometry does not fit the declared page size.");
}

async function walkPng(directory) {
  const files = [];
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); }
  catch (error) { if (error.code === "ENOENT") return files; throw error; }
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walkPng(absolute));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".png")) files.push(absolute);
  }
  return files;
}

export function validateFramePixels(frame, name) {
  let minX = frame.width, minY = frame.height, maxX = -1, maxY = -1, hasTransparent = false;
  for (let y = 0; y < frame.height; y += 1) for (let x = 0; x < frame.width; x += 1) {
    const alpha = frame.pixels[(y * frame.width + x) * 4 + 3];
    if (alpha === 0) { hasTransparent = true; continue; }
    if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  if (maxX < 0) throw new Error(`${name}: image is fully transparent.`);
  if (!hasTransparent) throw new Error(`${name}: alpha channel exists but contains no transparency.`);
  if (minX < 24 || minY < 24 || maxX >= frame.width - 24 || maxY >= frame.height - 24) throw new Error(`${name}: silhouette must keep at least 24 transparent pixels at every cell edge.`);
  if (maxX - minX + 1 > 320 || maxY - minY + 1 > 340) throw new Error(`${name}: opaque bounds exceed the 320×340 production content limit.`);
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

export function packPage(frames) {
  if (frames.length > FRAMES_PER_PAGE) throw new Error(`Page can contain at most ${FRAMES_PER_PAGE} frames.`);
  const pixels = Buffer.alloc(PAGE_SIZE * PAGE_SIZE * 4), frameEntries = {};
  frames.forEach(({ name, image }, slot) => {
    const rect = atlasFrameRect(slot);
    for (let row = 0; row < FRAME_SIZE; row += 1) {
      const sourceStart = row * FRAME_SIZE * 4;
      const targetStart = ((rect.y + row) * PAGE_SIZE + rect.x) * 4;
      image.pixels.copy(pixels, targetStart, sourceStart, sourceStart + FRAME_SIZE * 4);
    }
    frameEntries[name] = {
      frame: { x: rect.x, y: rect.y, w: rect.w, h: rect.h }, rotated: false, trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: FRAME_SIZE, h: FRAME_SIZE },
      sourceSize: { w: FRAME_SIZE, h: FRAME_SIZE }, pivot: { x: PIVOT.normalizedX, y: PIVOT.normalizedY },
    };
  });
  return { image: encodeRgbaPng(PAGE_SIZE, PAGE_SIZE, pixels), frameEntries };
}

const LETTERS = {
  A:"011101000110001111111000110001",B:"11110100011000111110100011000111110",C:"01111100001000010000100001000001111",
  D:"11110100011000110001100011000111110",E:"11111100001000011110100001000011111",F:"11111100001000011110100001000010000",
  G:"01111100001000010111100011000101110",H:"10001100011000111111100011000110001",I:"11111001000010000100001000010011111",
  J:"00111000100001000010100101001001100",K:"10001100101010011000101001001010001",L:"10000100001000010000100001000011111",
  M:"10001110111010110101100011000110001",N:"10001110011010110011100011000110001",O:"01110100011000110001100011000101110",
  P:"11110100011000111110100001000010000",Q:"01110100011000110001101011001001101",R:"11110100011000111110101001001010001",
  S:"01111100001000001110000010000111110",T:"11111001000010000100001000010000100",U:"10001100011000110001100011000101110",
  V:"10001100011000110001100010101000100",W:"10001100011000110101101011010110001",X:"10001100010101000100010101000110001",
  Y:"10001100010101000100001000010000100",Z:"11111000010001000100010001000011111",
  0:"01110100011001110101110011000101110",1:"00100011000010000100001000010001110",2:"01110100010000100010001000100011111",
  3:"11110000010000101110000010000111110",4:"00010001100101010010111110001000010",5:"11111100001000011110000010000111110",
  6:"01110100001000011110100011000101110",7:"11111000010001000100010000100001000",8:"01110100011000101110100011000101110",
  9:"01110100011000101111000010000101110","_":"00000000000000000000000001110011111","-":"00000000000000011111000000000000000",
};

function drawLabel(pixels, width, x, y, text, color = [245, 245, 235, 255]) {
  let cursor = x;
  for (const char of text.toUpperCase()) {
    const glyph = LETTERS[char] ?? LETTERS["-"];
    for (let i = 0; i < glyph.length; i += 1) if (glyph[i] === "1") {
      const offset = ((y + Math.floor(i / 5)) * width + cursor + i % 5) * 4;
      pixels[offset] = color[0]; pixels[offset + 1] = color[1]; pixels[offset + 2] = color[2]; pixels[offset + 3] = color[3];
    }
    cursor += 6;
  }
}

export function makeReviewSheet(frames, columns = 5) {
  const rows = Math.ceil(frames.length / columns), cellHeight = FRAME_SIZE + 18, width = columns * FRAME_SIZE, height = rows * cellHeight;
  const pixels = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    const checker = ((x >> 4) + (y >> 4)) % 2 ? 68 : 48, offset = (y * width + x) * 4;
    pixels[offset] = checker; pixels[offset + 1] = checker + 3; pixels[offset + 2] = checker + 6; pixels[offset + 3] = 255;
  }
  frames.forEach(({ name, image }, index) => {
    const col = index % columns, row = Math.floor(index / columns), left = col * FRAME_SIZE, top = row * cellHeight;
    for (let y = 0; y < FRAME_SIZE; y += 1) for (let x = 0; x < FRAME_SIZE; x += 1) {
      const source = (y * FRAME_SIZE + x) * 4, alpha = image.pixels[source + 3] / 255, target = ((top + y) * width + left + x) * 4;
      for (let channel = 0; channel < 3; channel += 1) pixels[target + channel] = Math.round(image.pixels[source + channel] * alpha + pixels[target + channel] * (1 - alpha));
      pixels[target + 3] = 255;
    }
    drawLabel(pixels, width, left + 8, top + FRAME_SIZE + 6, name.replace(/^rux_/, "").replaceAll("_", "-"));
  });
  return encodeRgbaPng(width, height, pixels);
}

async function exists(file) { try { await access(file); return true; } catch { return false; } }

export async function buildAtlas({ inputRoot, outputRoot, views = ["side", "rear"], force = false, templatePath }) {
  assertAtlasGeometry();
  const template = JSON.parse(await readFile(templatePath, "utf8"));
  const manifestPath = path.join(outputRoot, "metadata", "rux-atlas.json");
  let prior = null;
  if (await exists(manifestPath)) {
    prior = JSON.parse(await readFile(manifestPath, "utf8"));
    if (prior.status === "approved" || prior.provenance?.referenceApproval === "approved") throw new Error("Refusing to overwrite owner-approved RUX assets.");
  }
  const generated = structuredClone(template);
  if (prior) {
    generated.views = { ...generated.views, ...prior.views };
    generated.provenance = { ...generated.provenance, ...prior.provenance };
  }
  const writes = new Map();
  const missing = [];
  for (const view of views) {
    if (!(view in generated.views)) throw new Error(`Unsupported view ${view}. Expected side or rear.`);
    const viewDir = views.length > 1 ? path.join(inputRoot, view) : inputRoot;
    const found = await walkPng(viewDir), lookup = new Map();
    for (const file of found) {
      const base = path.basename(file), match = base.match(/^rux_(side|rear)_([a-z]+)_(\d{2})\.png$/i);
      if (!match) { missing.push(`${path.relative(inputRoot, file)}: invalid filename; expected rux_${view}_{clip}_{index:00}.png`); continue; }
      if (match[1].toLowerCase() !== view) { missing.push(`${path.relative(inputRoot, file)}: view token does not match ${view}.`); continue; }
      const clip = match[2].toLowerCase(), index = Number(match[3]), spec = CLIPS[clip];
      if (!spec) { missing.push(`${base}: unknown clip ${clip}.`); continue; }
      if (index >= spec.count) { missing.push(`${base}: frame index exceeds expected count ${spec.count}.`); continue; }
      const key = `${clip}:${index}`;
      if (lookup.has(key)) { missing.push(`${base}: duplicate ${key}.`); continue; }
      lookup.set(key, file);
    }
    for (const [clip, spec] of Object.entries(CLIPS)) for (let index = 0; index < spec.count; index += 1) if (!lookup.has(`${clip}:${index}`)) missing.push(`${view}: missing rux_${view}_${clip}_${String(index).padStart(2, "0")}.png`);
    const decoded = [];
    if (missing.length) continue;
    for (const clip of Object.keys(CLIPS)) for (let index = 0; index < CLIPS[clip].count; index += 1) {
      const sourcePath = lookup.get(`${clip}:${index}`), name = `rux_${view}_${clip}_${String(index).padStart(2, "0")}`;
      const image = decodeRgbaPng(await readFile(sourcePath)); validateFramePixels(image, sourcePath);
      decoded.push({ name, clip, index, group: CLIPS[clip].group, image });
    }
    const viewManifest = generated.views[view], outputPages = [];
    for (const group of ["runner", "emotes"]) {
      const groupFrames = decoded.filter((frame) => frame.group === group), pages = [];
      for (let offset = 0; offset < groupFrames.length; offset += FRAMES_PER_PAGE) {
        const pageFrames = groupFrames.slice(offset, offset + FRAMES_PER_PAGE), pageIndex = Math.floor(offset / FRAMES_PER_PAGE), baseName = `rux_${view}_${group}_${String(pageIndex).padStart(2, "0")}`;
        const packed = packPage(pageFrames), atlasJson = {
          frames: packed.frameEntries,
          meta: { app: "cap-dash-rux-atlas-tool", version: "1.0", image: `${baseName}.png`, format: "RGBA8888", size: { w: PAGE_SIZE, h: PAGE_SIZE }, scale: "1" },
        };
        const imageRelative = path.join("atlases", view, `${baseName}.png`).replaceAll("\\", "/"), jsonRelative = path.join("atlases", view, `${baseName}.json`).replaceAll("\\", "/");
        writes.set(path.join(outputRoot, imageRelative), packed.image);
        writes.set(path.join(outputRoot, jsonRelative), `${JSON.stringify(atlasJson, null, 2)}\n`);
        const page = { id: baseName, image: `../${imageRelative}`, atlasJson: `../${jsonRelative}`, frameNames: pageFrames.map((frame) => frame.name) };
        pages.push(page); outputPages.push(page);
      }
      viewManifest.clips ??= {};
      for (const [clip, spec] of Object.entries(CLIPS).filter(([, value]) => value.group === group)) {
        const frames = groupFrames.filter((frame) => frame.clip === clip).map((frame) => {
          const page = pages.find((item) => item.frameNames.includes(frame.name));
          return { name: frame.name, page: page.id, pivot: { ...PIVOT } };
        });
        viewManifest.clips[clip] = { frameCount: spec.count, fps: spec.fps, loop: spec.loop, frames };
      }
    }
    viewManifest.pages = outputPages;
    viewManifest.atlases = outputPages.map((page) => page.image);
    const review = makeReviewSheet(decoded);
    writes.set(path.join(outputRoot, "renders", `rux_${view}_review.png`), review);
  }
  if (missing.length) throw new Error(`Input validation failed (${missing.length} issue(s)):\n${missing.slice(0, 50).map((item) => `- ${item}`).join("\n")}${missing.length > 50 ? "\n- ... additional issues omitted" : ""}`);
  generated.status = "generated-pending-review";
  generated.assetVersion = `${new Date().toISOString().slice(0, 10).replaceAll("-", ".")}-review`;
  generated.provenance = { ...generated.provenance, referenceApproval: "pending-owner-review", commercialUseConfirmed: false };
  writes.set(manifestPath, `${JSON.stringify(generated, null, 2)}\n`);
  const existing = [];
  for (const file of writes.keys()) if (await exists(file)) existing.push(file);
  if (existing.length && !force) throw new Error(`Refusing to overwrite ${existing.length} existing output(s). Review them, or pass --force for unapproved assets only.\n${existing.slice(0, 12).join("\n")}`);
  for (const [file, contents] of writes) {
    await mkdir(path.dirname(file), { recursive: true });
    const temporary = `${file}.tmp-${process.pid}`;
    await writeFile(temporary, contents);
    const { rename } = await import("node:fs/promises");
    await rename(temporary, file);
  }
  return { frames: views.reduce((sum, view) => sum + Object.values(CLIPS).reduce((count, clip) => count + clip.count, 0), 0), outputs: [...writes.keys()], manifest: manifestPath };
}

function optionsFromArgs(args) {
  const options = {};
  for (let index = 0; index < args.length; index += 1) {
    const key = args[index];
    if (key === "--force") { options.force = true; continue; }
    if (!key.startsWith("--") || !args[index + 1]) throw new Error(`Unexpected argument ${key}.`);
    options[key.slice(2)] = args[++index];
  }
  return options;
}

async function main() {
  const args = optionsFromArgs(process.argv.slice(2));
  if (args.help) {
    console.log("node tools/pack-rux-atlas.mjs --view side|rear|both --input <renders-root> --output <rux-root> [--force]");
    console.log("For --view both, input must contain side/ and rear/ subfolders. Individual PNG names follow the RUX production contract.");
    return;
  }
  const viewArg = args.view ?? "both";
  const views = viewArg === "both" ? ["side", "rear"] : [viewArg];
  if (!args.input || !args.output || !["side", "rear", "both"].includes(viewArg)) throw new Error("Required: --input <renders-root> --output <rux-root> --view side|rear|both.");
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const result = await buildAtlas({ inputRoot: path.resolve(args.input), outputRoot: path.resolve(args.output), views, force: Boolean(args.force), templatePath: path.join(root, "public/assets/characters/rux/metadata/rux-atlas.template.json") });
  console.log(`Validated and packed ${result.frames} RUX frames.`);
  console.log(`Manifest: ${result.manifest}`);
  console.log(`Outputs written: ${result.outputs.length}; each page is ${PAGE_SIZE}×${PAGE_SIZE} PNG.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
