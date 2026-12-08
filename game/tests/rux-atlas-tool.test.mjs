import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { atlasFrameRect, buildAtlas, makeReviewSheet, packPage, validateFramePixels } from "../tools/pack-rux-atlas.mjs";
import { decodeRgbaPng, encodeRgbaPng } from "../tools/png-rgba.mjs";

function sampleFrame(alpha = true) {
  const pixels = Buffer.alloc(384 * 384 * 4);
  for (let y = 40; y < 330; y += 1) for (let x = 80; x < 300; x += 1) {
    const offset = (y * 384 + x) * 4;
    pixels[offset] = 200; pixels[offset + 1] = 240; pixels[offset + 2] = 60; pixels[offset + 3] = alpha ? 255 : 0;
  }
  return { width: 384, height: 384, pixels };
}

test("RUX atlas cell formula fits all 25 cells exactly into 2048px", () => {
  const final = atlasFrameRect(24);
  assert.deepEqual(final, { x: 1608, y: 1608, w: 384, h: 384 });
  assert.equal(final.x + final.w + 56, 2048);
  assert.throws(() => atlasFrameRect(25), RangeError);
});

test("PNG encoder/decoder preserve RGBA and frame validation enforces transparent bounds", () => {
  const original = sampleFrame(), roundTrip = decodeRgbaPng(encodeRgbaPng(384, 384, original.pixels));
  assert.deepEqual(roundTrip.pixels, original.pixels);
  assert.deepEqual(validateFramePixels(roundTrip, "sample"), { x: 80, y: 40, w: 220, h: 290 });
  const opaquePixels = Buffer.alloc(384 * 384 * 4);
  for (let index = 3; index < opaquePixels.length; index += 4) opaquePixels[index] = 255;
  assert.throws(() => validateFramePixels({ width: 384, height: 384, pixels: opaquePixels }, "opaque"), /no transparency/);
});

test("atlas page and review sheet preserve the shared pivot and transparent cell", () => {
  const image = sampleFrame(), page = packPage([{ name: "rux_side_idle_00", image }]);
  const decoded = decodeRgbaPng(page.image, 2048, 2048), rect = atlasFrameRect(0);
  assert.deepEqual(page.frameEntries.rux_side_idle_00.pivot, { x: .5, y: 352 / 384 });
  assert.equal(decoded.pixels[((rect.y + 40) * 2048 + rect.x + 80) * 4 + 3], 255);
  const sheet = decodeRgbaPng(makeReviewSheet([{ name: "rux_side_idle_00", image }]), 1920, 402);
  assert.equal(sheet.height, 402);
});

test("packer reports missing frames and refuses approved-manifest overwrite", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "rux-atlas-test-"));
  try {
    const inputRoot = path.join(root, "renders"), outputRoot = path.join(root, "rux"), templatePath = path.resolve("public/assets/characters/rux/metadata/rux-atlas.template.json");
    await mkdir(inputRoot, { recursive: true });
    await assert.rejects(buildAtlas({ inputRoot, outputRoot, views: ["side"], templatePath }), /missing rux_side_idle_00/);
    await mkdir(path.join(outputRoot, "metadata"), { recursive: true });
    await writeFile(path.join(outputRoot, "metadata", "rux-atlas.json"), JSON.stringify({ status: "approved", provenance: { referenceApproval: "approved" } }));
    await assert.rejects(buildAtlas({ inputRoot, outputRoot, views: ["side"], templatePath, force: true }), /owner-approved/);
    const manifest = JSON.parse(await readFile(path.join(outputRoot, "metadata", "rux-atlas.json"), "utf8"));
    assert.equal(manifest.status, "approved");
  } finally { await rm(root, { recursive: true, force: true }); }
});
