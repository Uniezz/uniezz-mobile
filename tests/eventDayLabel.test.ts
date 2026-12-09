import assert from "node:assert/strict";
import { test } from "node:test";

// utils/feed imports utils/chat, which reads the environment
process.env.EXPO_PUBLIC_API_URL = "https://api.test";
process.env.EXPO_PUBLIC_PROJECT_TOKEN = "phc_test";

const { eventDayLabel } = await import("../src/utils/feed");

test("a featured event shows the time today, tomorrow, or the date", () => {
  const now = new Date(2026, 11, 9, 22, 0).getTime();
  const at = (day: number, hour: number) =>
    new Date(2026, 11, day, hour, 30).toISOString();
  assert.equal(eventDayLabel(at(9, 23), "pl", "Jutro", now), "23:30");
  assert.equal(eventDayLabel(at(10, 0), "pl", "Jutro", now), "Jutro");
  assert.equal(eventDayLabel(at(14, 18), "pl", "Jutro", now), "14 gru");
});
