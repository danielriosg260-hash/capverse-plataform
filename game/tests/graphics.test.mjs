import assert from "node:assert/strict";
import test from "node:test";
import { chooseAutomaticQuality, getInternalResolution } from "../src/config/graphics.ts";

test("graphics profiles map to the requested 16:9 internal sizes", () => {
  assert.deepEqual(getInternalResolution("low", 1920, 1080), { width: 640, height: 360 });
  assert.deepEqual(getInternalResolution("medium", 1920, 1080), { width: 960, height: 540 });
  assert.deepEqual(getInternalResolution("high", 1920, 1080), { width: 1280, height: 720 });
});
test("profile resolution preserves pixel budget and follows portrait viewports", () => {
  const low = getInternalResolution("low", 390, 844);
  assert.ok(low.height > low.width);
  assert.ok(Math.abs(low.width * low.height - 640 * 360) / (640 * 360) < .015);
});
test("automatic quality selects a measured usable profile for Intel UHD and falls back without WebGL", () => {
  assert.equal(chooseAutomaticQuality({ logicalProcessors: 8, memoryGb: 8, devicePixelRatio: 1, touch: false, webgl: true, renderer: "ANGLE (Intel, Intel(R) UHD Graphics)" }), "medium");
  assert.equal(chooseAutomaticQuality({ logicalProcessors: 8, memoryGb: 8, devicePixelRatio: 1, touch: false, webgl: true, renderer: "ANGLE (Google, SwiftShader)" }), "low");
  assert.equal(chooseAutomaticQuality({ logicalProcessors: 16, memoryGb: 32, devicePixelRatio: 1, touch: false, webgl: false, renderer: "" }), "low");
});
