import assert from "node:assert/strict";
import { test } from "node:test";
import { countChars } from "../src/utils/text";
import { editPostSchema } from "../src/schemas/feed";

test("an emoji counts as one character, as the server counts", () => {
  assert.equal(countChars("🦌🎄"), 2);
  assert.equal(countChars("  ab  "), 2);
});

test("a title of 150 emoji fits, one more does not", () => {
  const content = "a".repeat(10);
  assert.ok(editPostSchema.shape.title.safeParse("🦌".repeat(150)).success);
  assert.ok(!editPostSchema.shape.title.safeParse("🦌").success);
  assert.ok(!editPostSchema.shape.title.safeParse("🦌".repeat(151)).success);
  assert.ok(editPostSchema.shape.content.safeParse(content).success);
});
