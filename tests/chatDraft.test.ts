/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import type { ApiChatMessage } from "../src/@types";

process.env.EXPO_PUBLIC_API_URL = "https://api.test";
process.env.EXPO_PUBLIC_PROJECT_TOKEN = "phc_test";

const { mergeChatDraft, MAX_CHAT_PHOTOS } = await import("../src/utils/chat");

const photo = (uri: string) => ({ uri }) as never;
const quote = (id: string) => ({ id }) as ApiChatMessage;

test("a failed send goes back before what was typed since, without duplicates", () => {
  const merged = mergeChatDraft(
    { text: "typed later", photos: [photo("b"), photo("a")] },
    { text: "failed", photos: [photo("a")], replyTo: quote("old") },
  );
  assert.equal(merged.text, "failed\ntyped later");
  assert.deepEqual(
    merged.photos.map(({ uri }) => uri),
    ["a", "b"],
  );
  assert.equal(merged.replyTo?.id, "old");
});

test("a newer quote wins and photos stay within the limit", () => {
  const many = Array.from({ length: MAX_CHAT_PHOTOS }, (_, i) =>
    photo(`n${i}`),
  );
  const merged = mergeChatDraft(
    { text: "", photos: many, replyTo: quote("new") },
    { text: "", photos: [photo("f")], replyTo: quote("old") },
  );
  assert.equal(merged.text, "");
  assert.equal(merged.photos.length, MAX_CHAT_PHOTOS);
  assert.equal(merged.photos[0]?.uri, "f");
  assert.equal(merged.replyTo?.id, "new");
});
