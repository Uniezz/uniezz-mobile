/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import type { FeedComment } from "../src/@types";
import { addFeedComment, removeFeedComment } from "../src/utils/patchFeed";

const comment = (
  id: string,
  fields: Partial<FeedComment> = {},
): FeedComment => ({
  id,
  postId: "p",
  parentId: null,
  replyToCommentId: null,
  content: id,
  deleted: false,
  likedByMe: false,
  likesCount: 0,
  repliesCount: 0,
  createdAt: "2026-12-16T00:00:00Z",
  editedAt: null,
  ...fields,
});

const pages = (...items: FeedComment[]) => ({
  pages: [{ items, nextCursor: null }],
  pageParams: [undefined],
});

const ids = (client: QueryClient, key: string[]) =>
  client
    .getQueryData<ReturnType<typeof pages>>(key)
    ?.pages[0]?.items.map((item) => `${item.id}${item.deleted ? "†" : ""}`);

test("a deleted comment leaves the others in place, and one with replies stays as a placeholder", () => {
  const client = new QueryClient();
  client.setQueryData(
    ["feed", "comments", "p"],
    pages(comment("new"), comment("a", { repliesCount: 2 }), comment("b")),
  );
  removeFeedComment(client, comment("b"));
  removeFeedComment(client, comment("a", { repliesCount: 2 }));
  assert.deepEqual(ids(client, ["feed", "comments", "p"]), ["new", "a†"]);
});

test("a deleted reply leaves its thread, and its placeholder root goes with the last one", () => {
  const client = new QueryClient();
  client.setQueryData(
    ["feed", "comments", "p"],
    pages(comment("a", { deleted: true, content: null, repliesCount: 1 })),
  );
  client.setQueryData(
    ["feed", "replies", "a"],
    pages(comment("r", { parentId: "a" })),
  );
  removeFeedComment(client, comment("r", { parentId: "a" }));
  assert.deepEqual(ids(client, ["feed", "replies", "a"]), []);
  assert.deepEqual(ids(client, ["feed", "comments", "p"]), []);
});

test("a sent root comment goes first, and a sent reply counts on its root", () => {
  const client = new QueryClient();
  client.setQueryData(
    ["feed", "comments", "p"],
    pages(comment("old", { repliesCount: 1 })),
  );
  addFeedComment(client, comment("new"));
  addFeedComment(client, comment("r", { parentId: "old" }));
  const items = client.getQueryData<ReturnType<typeof pages>>([
    "feed",
    "comments",
    "p",
  ])?.pages[0]?.items;
  assert.deepEqual(
    items?.map(({ id, repliesCount }) => `${id}:${repliesCount}`),
    ["new:0", "old:2"],
  );
});
