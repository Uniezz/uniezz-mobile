/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";

import { moveItem } from "../src/utils/moveItem";

test("moveItem moves one place left or right", () => {
  assert.deepEqual(moveItem(["a", "b", "c"], "b", -1), ["b", "a", "c"]);
  assert.deepEqual(moveItem(["a", "b", "c"], "b", 1), ["a", "c", "b"]);
});

test("moveItem keeps the order at an edge or for an unknown id", () => {
  assert.deepEqual(moveItem(["a", "b"], "a", -1), ["a", "b"]);
  assert.deepEqual(moveItem(["a", "b"], "b", 1), ["a", "b"]);
  assert.deepEqual(moveItem(["a", "b"], "z", 1), ["a", "b"]);
});
