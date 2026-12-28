/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";

process.env.EXPO_PUBLIC_API_URL = "https://api.test";
process.env.EXPO_PUBLIC_PROJECT_TOKEN = "phc_test";

const {
  isMeetupAge,
  meetupBoxOf,
  meetupBoxOfView,
  meetupCardCenter,
  meetupFilterTo,
  meetupAreas,
  meetupMarks,
  meetupMinutesTo,
  meetupPeople,
  meetupPhase,
  meetupPinKind,
  meetupPinLabel,
  meetupToPin,
  meetupWhen,
  nearestMeetups,
  openMeetupMarks,
} = await import("../src/utils/meetups");

// Wednesday 23 December 2026, noon, in the phone's time zone
const now = new Date(2026, 11, 23, 12, 0).getTime();
const at = (day: number, hour: number, minute = 0) =>
  new Date(2026, 11, day, hour, minute).toISOString();
// shows which text and which number were picked
const t = ((key: string, values?: { count?: number; time?: string }) =>
  [key.replace("meetups.", ""), values?.count ?? values?.time]
    .filter((part) => part !== undefined)
    .join(" ")) as unknown as Parameters<typeof meetupWhen>[2];

test("turns the map's centre and span into the box the API takes, clamped to the globe", () => {
  const box = meetupBoxOf({
    latitude: 51,
    longitude: 22,
    latitudeDelta: 0.2,
    longitudeDelta: 0.4,
  });
  assert.ok(Math.abs(box.minLatitude - 50.9) < 1e-9);
  assert.ok(Math.abs(box.maxLatitude - 51.1) < 1e-9);
  assert.ok(Math.abs(box.minLongitude - 21.8) < 1e-9);
  assert.ok(Math.abs(box.maxLongitude - 22.2) < 1e-9);
  const world = meetupBoxOf({
    latitude: 0,
    longitude: 0,
    latitudeDelta: 400,
    longitudeDelta: 400,
  });
  assert.equal(world.minLatitude, -90);
  assert.equal(world.maxLongitude, 180);
});

test("takes the box from the corners in view, on a turned map too", () => {
  const point = (latitude: number, longitude: number) => ({
    latitude,
    longitude,
  });
  assert.deepEqual(
    meetupBoxOfView({
      nearLeft: point(51, 22.2),
      nearRight: point(51.1, 22.4),
      farLeft: point(51.2, 22.1),
      farRight: point(51.3, 22.3),
    }),
    {
      minLatitude: 51,
      maxLatitude: 51.3,
      minLongitude: 22.1,
      maxLongitude: 22.4,
    },
  );
});

test("says how soon a meetup is first, then its date and hours", () => {
  const when = (startsAt: string, endsAt: string, canceledAt?: string) =>
    meetupWhen({ startsAt, endsAt, canceledAt }, "en-GB", t, now);
  assert.deepEqual(when(at(23, 11), at(23, 14)), {
    title: "until 14:00",
    detail: "startedAt 11:00",
  });
  assert.equal(when(at(23, 12, 40), at(23, 14)).title, "inMinutes 40");
  assert.deepEqual(when(at(23, 18), at(23, 21)), {
    title: "today",
    detail: "18:00–21:00",
  });
  // by the calendar, not by 24 hours
  assert.equal(when(at(24, 1), at(24, 2)).title, "tomorrow");
  assert.equal(when(at(25, 23), at(26, 1)).title, "inDays 2");
  assert.equal(when(at(36, 18), at(36, 21)).title, "inDays 13");
  assert.deepEqual(when(at(44, 18), at(44, 21)), {
    title: "inWeeks 3",
    detail: "13 Jan, 18:00–21:00",
  });
  assert.equal(when(at(20, 18), at(20, 21)).title, "20 Dec");
  assert.equal(when(at(44, 18), at(44, 21), at(22, 1)).title, "13 Jan");
});

test("labels a pin with when it starts", () => {
  const label = (startsAt: string) => meetupPinLabel(startsAt, "en-GB", t, now);
  assert.equal(label(at(23, 18)), "today 18:00");
  assert.equal(label(at(23, 11)), "now");
  assert.equal(label(at(44, 18)), "inWeeksShort 3");
});

test("ends the filters at midnight today and after Sunday", () => {
  assert.equal(meetupFilterTo("all", now), undefined);
  assert.equal(meetupFilterTo("today", now), at(24, 0));
  assert.equal(meetupFilterTo("week", now), at(28, 0));
  // on a Sunday the week ends that night
  assert.equal(meetupFilterTo("week", Date.parse(at(27, 12))), at(28, 0));
});

test("knows a pin's kind and a meetup's phase", () => {
  const pin = { official: false, joined: false };
  assert.equal(meetupPinKind(pin), "plain");
  assert.equal(meetupPinKind({ ...pin, requested: true }), "requested");
  assert.equal(meetupPinKind({ ...pin, joined: true, mine: true }), "mine");
  assert.equal(meetupPinKind({ official: true, joined: true }), "joined");
  const meetup = { startsAt: at(23, 11), endsAt: at(23, 14) };
  assert.equal(meetupPhase(meetup, now), "live");
  assert.equal(meetupPhase(meetup, Date.parse(at(23, 14))), "ended");
  assert.equal(
    meetupPhase({ ...meetup, canceledAt: at(22, 1) }, now),
    "canceled",
  );
});

test("offers the nearest open meetups the student has nothing to do with", () => {
  const pin = (id: string, latitude: number, extra = {}) => ({
    id,
    goal: id,
    startsAt: new Date(Date.now() + 86_400_000).toISOString(),
    endsAt: new Date(Date.now() + 90_000_000).toISOString(),
    latitude,
    longitude: 22,
    capacity: 6,
    participantCount: 2,
    joined: false,
    mine: false,
    official: false,
    requested: false,
    requestCount: 0,
    ...extra,
  });
  const pins = [
    pin("far", 51.4),
    pin("near", 51.1),
    pin("self", 51),
    pin("full", 51.01, { participantCount: 6 }),
    pin("asked", 51.01, { requested: true }),
  ];
  assert.deepEqual(
    nearestMeetups(pins, { latitude: 51, longitude: 22 }, "self").map(
      ({ id }) => id,
    ),
    ["near", "far"],
  );
});

test("lets a student in from the 18th birthday on", () => {
  assert.equal(isMeetupAge("2008-12-23", new Date(now)), true);
  assert.equal(isMeetupAge("2008-12-24", new Date(now)), false);
});

test("moves a closer map above the card without zooming out", () => {
  const point = { latitude: 51, longitude: 22 };
  const center = meetupCardCenter(point, 0.01);
  // the place is above the middle, still in view
  assert.ok(center && center.latitude < 51 && center.latitude > 50.995);
  assert.equal(meetupCardCenter(point, 0.08), undefined);
});

test("puts a loaded meetup at the exact place when it is known, and shows who may be seen", () => {
  const author = { id: "a" };
  const meetup = {
    author,
    latitude: 51,
    longitude: 22,
    requestStatus: "pending",
  } as unknown as Parameters<typeof meetupToPin>[0];
  const pin = meetupToPin(meetup, "me");
  assert.deepEqual(
    [pin.latitude, pin.longitude, pin.mine, pin.requested],
    [51, 22, false, true],
  );
  const exact = meetupToPin(
    { ...meetup, exactLatitude: 51.2, exactLongitude: 22.2 },
    "a",
  );
  assert.deepEqual(
    [exact.latitude, exact.longitude, exact.mine],
    [51.2, 22.2, true],
  );
  assert.deepEqual(meetupPeople(meetup), [author]);
  assert.deepEqual(meetupPeople({ ...meetup, official: true }), []);
});

test("marks each meetup and count, and an open one by its exact place or only its area", () => {
  const pin = {
    id: "a",
    startsAt: new Date(Date.now() + 30 * 86_400_000).toISOString(),
    endsAt: new Date(Date.now() + 31 * 86_400_000).toISOString(),
    latitude: 51,
    longitude: 22,
    joined: false,
    official: false,
  } as unknown as Parameters<typeof openMeetupMarks>[0];
  const cell = { latitude: 52, longitude: 21, count: 640 };
  assert.deepEqual(
    meetupMarks([pin], [cell], "en", t).map(({ id, look }) => [id, look.kind]),
    [
      ["a", "plain"],
      ["cell:0", "count"],
    ],
  );
  assert.deepEqual(
    meetupAreas([
      pin,
      { ...pin, id: "b", joined: true },
      { ...pin, id: "c", official: true },
    ]).map(({ id, radius }) => [id, radius]),
    [["a", 300]],
  );
  const hidden = openMeetupMarks(pin);
  assert.deepEqual([hidden.marks.length, hidden.circles[0]?.radius], [0, 300]);
  const exact = openMeetupMarks({ ...pin, joined: true }, "In 2w");
  assert.equal(exact.marks[0]?.look.label, "In 2w");
  assert.deepEqual(
    [exact.marks[0]?.look.kind, exact.circles[0]?.radius],
    ["joined", 70],
  );
});

test("the picked end is the next such hour after the start, past midnight too", () => {
  const start = new Date(2026, 11, 31, 22, 30);
  const picked = (hour: number, minute = 0) =>
    meetupMinutesTo(start, new Date(2026, 11, 31, hour, minute));
  assert.equal(picked(23, 45), 75);
  assert.equal(picked(0, 30), 120);
  assert.equal(picked(22, 30), 1440);
});
