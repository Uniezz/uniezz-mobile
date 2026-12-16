/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
// utils/feed reaches the env schema through utils/chat
process.env.EXPO_PUBLIC_API_URL = "https://api.test";
process.env.EXPO_PUBLIC_PROJECT_TOKEN = "phc_test";

const { authorName, shortAuthorName } = await import("../src/utils/feed");

const student = (
  firstName: string | null,
  lastName: string | null,
  username: string | null,
) => ({ firstName, lastName, username });

test("authorName: the full name first, else the @username, else empty", () => {
  assert.equal(
    authorName(student("Anna", "Kowalska", "anna")),
    "Anna Kowalska",
  );
  assert.equal(authorName(student(null, null, "anna")), "@anna");
  assert.equal(authorName(student(null, null, null)), "");
});

test("shortAuthorName falls back to the @username too", () => {
  assert.equal(shortAuthorName(student("Anna", "Kowalska", "anna")), "Anna K.");
  assert.equal(shortAuthorName(student(null, null, "anna")), "@anna");
});
