/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Query } from "@tanstack/react-query";
import { shouldPersistQuery } from "../src/utils/queryPersist";

const query = (queryKey: unknown[], status = "success") =>
  ({ queryKey, state: { status } }) as unknown as Query;

test("shouldPersistQuery keeps our own and the API's settings keys", () => {
  assert.equal(shouldPersistQuery(query(["universities"])), true);
  assert.equal(shouldPersistQuery(query(["profile", "me"])), true);
  assert.equal(
    shouldPersistQuery(query(["get", "/push/settings/me", undefined])),
    true,
  );
});

test("shouldPersistQuery skips live data and failed queries", () => {
  assert.equal(
    shouldPersistQuery(query(["get", "/chat/conversations", {}])),
    false,
  );
  assert.equal(shouldPersistQuery(query(["feed", "posts"])), false);
  assert.equal(shouldPersistQuery(query(["profile", "me"], "error")), false);
});
