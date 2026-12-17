/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import type { TFunction } from "i18next";

process.env.EXPO_PUBLIC_API_URL = "https://api.test";
process.env.EXPO_PUBLIC_PROJECT_TOKEN = "phc_test";

const { chatStatusLine } = await import("../src/utils/chatPresence");

const t = ((key: string, values?: Record<string, unknown>) =>
  values ? `${key} ${JSON.stringify(values)}` : key) as unknown as TFunction;
const group = { kind: "group" as const, memberCount: 84 };

test("a group names who types, counts several, and leaves an unloaded member unnamed", () => {
  const names = new Map([["ana", "Ana"]]);
  assert.equal(
    chatStatusLine(group, ["ana"], names, t, "pl"),
    'chat.typingName {"name":"Ana"}',
  );
  assert.equal(
    chatStatusLine(group, ["ana", "ben"], names, t, "pl"),
    'chat.typingMany {"count":2}',
  );
  assert.equal(chatStatusLine(group, ["ben"], names, t, "pl"), "chat.typing");
});
