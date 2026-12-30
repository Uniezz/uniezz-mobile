/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { NAME_PATTERN } from "@/utils/username";

test("a name takes Latin letters with accents, and nothing else", () => {
  for (const name of [
    "",
    "Łukasz",
    "Żółć-Gęślą",
    "O'Brien",
    "José María",
    "Nguyễn",
  ])
    assert.equal(NAME_PATTERN.test(name), true, name);
  // the second one is Latin but for a Cyrillic "а"
  for (const name of ["Кирило", "Mаria", "Їжак", "Ania 1", "Ania 🐸"])
    assert.equal(NAME_PATTERN.test(name), false, name);
});
