/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import type { TFunction } from "i18next";
import type { ChatTyping } from "../src/@types/chat";

process.env.EXPO_PUBLIC_API_URL = "https://api.test";
process.env.EXPO_PUBLIC_PROJECT_TOKEN = "phc_test";

const { chatStatusLine } = await import("../src/utils/chatPresence");

const t = ((key: string, values?: Record<string, unknown>) =>
  values ? `${key} ${JSON.stringify(values)}` : key) as unknown as TFunction;
const group = { kind: "group" as const, memberCount: 84 };

const typist = (userId: string, firstName: string | null) =>
  ({ conversationId: "group", userId, student: { firstName } }) as ChatTyping;

test("a group names who types, counts several, and leaves a nameless student unnamed", () => {
  const ana = typist("ana", "Ana");
  const nameless = typist("ben", null);
  assert.equal(
    chatStatusLine(group, [ana], t, "pl"),
    'chat.typingName {"name":"Ana"}',
  );
  assert.equal(
    chatStatusLine(group, [ana, nameless], t, "pl"),
    'chat.typingMany {"count":2}',
  );
  assert.equal(chatStatusLine(group, [nameless], t, "pl"), "chat.typing");
});
