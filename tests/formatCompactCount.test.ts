import assert from "node:assert/strict";
import { test } from "node:test";
import { formatCompactCount } from "../src/utils/formatCompactCount";

test("counts read as 12.3K and 1.2M, cut down rather than rounded up", () => {
  assert.equal(formatCompactCount(0), "0");
  assert.equal(formatCompactCount(999), "999");
  assert.equal(formatCompactCount(1000), "1K");
  assert.equal(formatCompactCount(12_345), "12.3K");
  assert.equal(formatCompactCount(999_999), "999.9K");
  assert.equal(formatCompactCount(4_300), "4.3K");
  assert.equal(formatCompactCount(1_250_000), "1.2M");
});
