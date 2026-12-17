import assert from "node:assert/strict";
import { test } from "node:test";
import { isEmojiMessage } from "../src/utils/chatText";

test("one or two emojis alone are an emoji message", () => {
  const emojis = ["😡", "👍🏽", "🇵🇱", "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "👨‍👩‍👧", "🤷🏽‍♀️", "1️⃣", "❤️", "❤", "❤️‍🔥"];
  for (const emoji of emojis) {
    assert.ok(isEmojiMessage(emoji), emoji);
    assert.ok(isEmojiMessage(` ${emoji} ${emoji}\n`), `${emoji} twice`);
    assert.ok(!isEmojiMessage(emoji.repeat(3)), `${emoji} three times`);
    assert.ok(!isEmojiMessage(`${emoji} ok`), `${emoji} with text`);
  }
});

test("text, digits and signs are not emojis", () => {
  for (const text of ["", " ", "1", "12", "#", "*", "©", "™", "ok", ":)"])
    assert.ok(!isEmojiMessage(text), text);
});
