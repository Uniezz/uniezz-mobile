/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import type { ApiChatMessage } from "../src/@types";

process.env.EXPO_PUBLIC_API_URL = "https://api.test";
process.env.EXPO_PUBLIC_PROJECT_TOKEN = "phc_test";

const { $api } = await import("../src/api/client");
const { isLiveChat } = await import("../src/utils/chat");

const now = new Date(2026, 11, 30, 18).getTime();
const message = (id: string, daysAgo = 0, kind = "text") =>
  ({
    kind,
    sender: { id },
    createdAt: new Date(now - daysAgo * 86_400_000).toISOString(),
  }) as ApiChatMessage;

const isLive = (...items: ApiChatMessage[]) => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["profile", "me"], { id: "me" });
  // the key useChatMessages caches a thread under
  const queryKey = $api.queryOptions(
    "get",
    "/chat/conversations/{id}/messages",
    { params: { path: { id: "c" }, query: { limit: 50 } } },
  ).queryKey;
  queryClient.setQueryData<unknown>(queryKey, {
    pages: [{ items, nextCursor: null }],
    pageParams: [undefined],
  });
  return isLiveChat(queryClient, "c", now);
};

test("a chat is live only when both sides wrote today", () => {
  assert.equal(isLive(message("me"), message("ania")), true);
  assert.equal(isLive(message("me")), false);
  assert.equal(isLive(message("ania")), false);
  assert.equal(isLive(message("me"), message("ania", 1)), false);
  assert.equal(isLive(message("me"), message("ania", 0, "system")), false);
  assert.equal(isLiveChat(new QueryClient(), "forgotten", now), false);
});
