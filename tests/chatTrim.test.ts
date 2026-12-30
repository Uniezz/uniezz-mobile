/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient } from "@tanstack/react-query";

process.env.EXPO_PUBLIC_API_URL = "https://api.test";
process.env.EXPO_PUBLIC_PROJECT_TOKEN = "phc_test";

const { $api } = await import("../src/api/client");
const { trimChatThread } = await import("../src/utils/chat");

// the key useChatMessages caches a thread under
const queryKey: readonly unknown[] = $api.queryOptions(
  "get",
  "/chat/conversations/{id}/messages",
  { params: { path: { id: "c" }, query: { limit: 50 } } },
).queryKey;

const page = (seq: number) => ({ items: [], nextCursor: String(seq) });

test("leaving a chat keeps its newest page and its freshness", () => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(
    queryKey,
    { pages: [page(3), page(2), page(1)], pageParams: [null, "3", "2"] },
    { updatedAt: 1000 },
  );
  trimChatThread(queryClient, "c");
  assert.deepEqual(queryClient.getQueryData(queryKey), {
    pages: [page(3)],
    pageParams: [null],
  });
  assert.equal(queryClient.getQueryState(queryKey)?.dataUpdatedAt, 1000);
});

test("a chat with one page stays as it is", () => {
  const queryClient = new QueryClient();
  const data = { pages: [page(1)], pageParams: [null] };
  queryClient.setQueryData(queryKey, data);
  trimChatThread(queryClient, "c");
  assert.deepEqual(queryClient.getQueryData(queryKey), data);
});
