/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient } from "@tanstack/react-query";
// @ts-expect-error bun's own module; the project has no bun type declarations
import { mock } from "bun:test";

// the api barrel reaches the image helpers, whose native module would load react-native
mock.module("expo-image-manipulator", () => ({
  ImageManipulator: {},
  SaveFormat: {},
}));

process.env.EXPO_PUBLIC_API_URL = "https://api.test";
process.env.EXPO_PUBLIC_PROJECT_TOKEN = "phc_test";

const { applyCoinsEarned } = await import("../src/hooks/useRewards");

test("coins earned add to the cached balance and leave quests stale", async () => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["profile", "me"], { coins: 10 });
  queryClient.setQueryData(["rewards", "quests"], []);
  await applyCoinsEarned(queryClient, 5);
  assert.deepEqual(queryClient.getQueryData(["profile", "me"]), { coins: 15 });
  assert.equal(
    queryClient.getQueryState(["rewards", "quests"])?.isInvalidated,
    true,
  );
});

test("no coins leave the balance alone", async () => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["profile", "me"], { coins: 10 }, { updatedAt: 1 });
  await applyCoinsEarned(queryClient, 0);
  assert.equal(queryClient.getQueryState(["profile", "me"])?.dataUpdatedAt, 1);
});
