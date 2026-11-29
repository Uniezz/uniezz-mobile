/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { chatLinkLabel, splitChatText } from "../src/utils/chatText";

test("a link is split from the text around it, without the closing mark", () => {
  assert.deepEqual(splitChatText("see https://umcs.pl/en/. ok"), [
    { kind: "text", value: "see " },
    { kind: "link", value: "https://umcs.pl/en/" },
    { kind: "text", value: ". ok" },
  ]);
});

test("a long link's label keeps the host and path and ends in an ellipsis", () => {
  const label = chatLinkLabel(
    "https://www.google.com/maps/place/Stokrotka/@51.2451639,22.5472106,463m/data=!3m2?entry=ttu",
  );
  assert.equal(label.length, 40);
  assert.ok(label.startsWith("google.com/maps/place/Stokrotka/"));
  assert.ok(label.endsWith("…"));
  assert.equal(chatLinkLabel("https://umcs.pl/en/?a=1"), "umcs.pl/en");
});
