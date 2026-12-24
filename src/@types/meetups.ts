import type { components } from "./schema";

export type Meetup = components["schemas"]["Meetup"];
export type MeetupPin = components["schemas"]["MeetupPin"];
export type MeetupCell = components["schemas"]["MeetupCell"];
export type MeetupJoinRequest = components["schemas"]["MeetupJoinRequest"];
export type MeetupRequest = components["schemas"]["MeetupRequest"];

// the visible part of the map, as listMeetups takes it
export type MeetupBox = {
  minLatitude: number;
  maxLatitude: number;
  minLongitude: number;
  maxLongitude: number;
};

export type MeetupFormValues = {
  goal: string;
  /** picked on the map before the fields show */
  point: MeetupPoint | null;
  place: string;
  startsAt: Date | null;
  durationMinutes: number;
  capacity: number;
};

export type MeetupPoint = { latitude: number; longitude: number };

// which meetups the map shows, by when they start
export type MeetupFilter = "today" | "week" | "all";

// what a pin says about its meetup: anyone's, one the student asked to join, goes to or organizes, one put on by
// uniezz, one that is over, or a count of meetups in an area
export type MeetupPinKind =
  "plain" | "requested" | "joined" | "mine" | "official" | "over" | "count";

// how a pin is drawn: its kind, the text under it, and the number of requests or, on a count, of meetups
export type MeetupPinLook = {
  kind: MeetupPinKind;
  label?: string;
  count?: number;
};

// a pin on the map: its id, "cell:0" for a count of meetups
export type MeetupMark = {
  id: string;
  point: MeetupPoint;
  look: MeetupPinLook;
};

// the pages of a meetup's card
export type MeetupCardPage = "details" | "people" | "requests";

export type MeetupPhase = "upcoming" | "live" | "ended" | "canceled";

// the chip beside a meetup's date: its translation key and text colour
export type MeetupChip = {
  label: string;
  color: "error" | "secondary" | "success" | "link" | "amber";
};
