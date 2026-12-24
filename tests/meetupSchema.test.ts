/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";

process.env.EXPO_PUBLIC_API_URL = "https://api.test";
process.env.EXPO_PUBLIC_PROJECT_TOKEN = "phc_test";

const { meetupSchema } = await import("../src/schemas/meetups");

const startError = (days: number) =>
  meetupSchema.safeParse({
    goal: "Kawa",
    point: { latitude: 51.2, longitude: 22.5 },
    place: "Rynek 1",
    startsAt: new Date(Date.now() + days * 86_400_000),
    durationMinutes: 90,
    capacity: 6,
  }).error?.issues[0]?.message;

test("a meetup starts in the future, at most 92 days ahead, as the API allows", () => {
  assert.equal(startError(-1), "chat.eventInPast");
  assert.equal(startError(91), undefined);
  assert.equal(startError(93), "meetups.tooFar");
});
