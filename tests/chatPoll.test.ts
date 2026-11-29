/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";

process.env.EXPO_PUBLIC_API_URL = "https://api.test";
process.env.EXPO_PUBLIC_PROJECT_TOKEN = "phc_test";
// utils/chat reaches the API client, which reads the env when it loads
const { answeredEvent, votedPoll } = await import("../src/utils/chat");

const poll = {
  question: "Where?",
  anonymous: false,
  multipleChoice: true,
  closed: false,
  closedAt: null,
  closesAt: null,
  totalVoters: 3,
  voters: [],
  myVote: [1],
  options: [
    { id: 1, text: "Library", votes: 2 },
    { id: 2, text: "Cafe", votes: 1 },
    { id: 3, text: "Park", votes: 0 },
  ],
};

test("changing a vote moves it between options and keeps the voter count", () => {
  const voted = votedPoll(poll, [2, 3]);
  assert.deepEqual(
    voted.options?.map(({ votes }) => votes),
    [1, 2, 1],
  );
  assert.equal(voted.totalVoters, 3);
  assert.deepEqual(voted.myVote, [2, 3]);
});

test("a first vote adds a voter and taking it back removes them", () => {
  const first = votedPoll({ ...poll, myVote: [] }, [3]);
  assert.equal(first.totalVoters, 4);
  assert.equal(votedPoll(poll, []).totalVoters, 2);
});

const event = {
  title: "Study session",
  startsAt: "2026-12-01T10:00:00Z",
  endsAt: null,
  place: null,
  canceledAt: null,
  ended: false,
  attendees: [],
  going: 2,
  maybe: 1,
  no: 0,
  myAnswer: "maybe" as const,
};

test("changing an answer moves it between counts, and null takes it back", () => {
  const going = answeredEvent(event, "going");
  assert.deepEqual([going.going, going.maybe, going.no], [3, 0, 0]);
  assert.equal(going.myAnswer, "going");
  const back = answeredEvent(event, null);
  assert.deepEqual([back.going, back.maybe, back.no], [2, 0, 0]);
});
