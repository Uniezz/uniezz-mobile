import assert from "node:assert/strict";
import { test } from "node:test";
import { frameCropRect, studentIdFrame } from "../src/utils/verification";

test("the student ID frame crops the same part of the photo the preview showed", () => {
  const view = { width: 390, height: 844 };
  const frame = studentIdFrame(view);
  assert.equal(frame.x, 24);
  assert.ok(Math.abs(frame.width / frame.height - 85.6 / 53.98) < 1e-9);
  assert.equal(frame.y, (844 - frame.height) / 2);

  // a 3:4 portrait photo is wider than the 390:844 screen, so the preview cut its sides
  const photo = { width: 3024, height: 4032 };
  const scale = 4032 / 844;
  const crop = frameCropRect(photo, view, frame);
  assert.equal(crop.width, Math.round(frame.width * scale));
  assert.equal(crop.originY, Math.round(frame.y * scale));
  assert.equal(crop.originX, Math.round((3024 - 390 * scale) / 2 + 24 * scale));
  assert.ok(crop.originX + crop.width <= photo.width);
});
