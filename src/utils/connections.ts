import type { Href } from "expo-router";
import type {
  ConnectionFilterValues,
  ConnectionMode,
  ConnectionPreferences,
  ConnectionPreferencesFormValues,
  DiscoverFilters,
  MeetPage,
  StudyLevel,
} from "@/@types";

// each mode with its label, and the icon and theme color its chip shows
export const CONNECTION_MODES = [
  ["friends", "app.friends", "face-slightly-smiling", "amber"],
  ["studyBuddy", "app.study", "book-open", "green"],
  ["dating", "app.dating", "heart", "red"],
] as const satisfies readonly (readonly [
  ConnectionMode,
  string,
  string,
  string,
])[];

// the Meet tab's pages with their labels, in the switch's order
export const MEET_PAGES = [
  ["map", "meetups.title", "/(tabs)/meet/map"],
  ["people", "connections.people", "/(tabs)/meet/people"],
] as const satisfies readonly (readonly [MeetPage, string, Href])[];

// opened together with the birth date, so the deck has cards without a trip to the filters;
// dating stays off: the backend needs an adult with a complete profile for it
export const DEFAULT_OPEN_TO = [
  "friends",
  "studyBuddy",
] as const satisfies readonly ConnectionMode[];

// the backend allows this many likes per 24 hours
export const DAILY_LIKE_LIMIT = 50;

export const CANDIDATE_ERRORS: Record<number, string> = {
  404: "connections.cardExpired",
  429: "connections.likeLimit",
};

export const CANDIDATE_CODES: Record<string, string> = {
  super_like_limit: "connections.superLikeLimit",
};

export const CONNECTION_PREFERENCES_ERRORS: Record<number, string> = {
  400: "connections.datingRequiresAdult",
};

// all are 400 on PUT /connections/me
export const CONNECTION_PREFERENCES_CODES: Record<string, string> = {
  dating_requires_adult: "connections.datingRequiresAdult",
  dating_requires_profile: "connections.datingRequiresProfile",
  birth_date_immutable: "connections.birthDateImmutable",
};

export const INITIAL_CONNECTION_FILTERS: ConnectionFilterValues = {
  mode: "friends",
  gender: null,
  universities: [],
  faculty: null,
  levels: [],
  matchInterests: false,
};

export const CONNECTION_GENDERS = [
  [null, "connections.everyone"],
  ["female", "connections.women"],
  ["male", "connections.men"],
] as const satisfies readonly (readonly [
  ConnectionFilterValues["gender"],
  string,
])[];

// one Doctoral chip covers both PhD tracks, as on the web
export const STUDY_LEVEL_OPTIONS = [
  [["first_cycle"], "app.studyLevelFirstCycle"],
  [["second_cycle"], "app.studyLevelSecondCycle"],
  [["long_cycle"], "app.studyLevelLongCycle"],
  [["third_cycle", "phd_school"], "app.studyLevelDoctoral"],
] as const satisfies readonly (readonly [readonly StudyLevel[], string])[];

// removes the values when all are selected, otherwise adds the missing ones
export const toggleValues = <T>(list: T[], values: readonly T[]) =>
  values.every((value) => list.includes(value))
    ? list.filter((item) => !values.includes(item))
    : [...list, ...values.filter((value) => !list.includes(value))];

// empty filters are left out; faculty and level only narrow the study buddy search
export const toDiscoverFilters = ({
  mode,
  gender,
  universities,
  faculty,
  levels,
  matchInterests,
}: ConnectionFilterValues): DiscoverFilters => {
  const isStudyBuddy = mode === "studyBuddy";
  return {
    mode,
    university: universities.length > 0 ? universities : undefined,
    faculty: isStudyBuddy && faculty ? faculty : undefined,
    level: isStudyBuddy && levels.length > 0 ? levels : undefined,
    gender: gender ?? undefined,
    sharedInterests: matchInterests || undefined,
  };
};

// birth dates travel as a calendar day ("2004-05-17"), read and written in local time so the day never shifts
export const toCalendarDay = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

export const toPreferencesValues = (
  preferences?: ConnectionPreferences,
): ConnectionPreferencesFormValues => ({
  intent: preferences?.intent ?? "",
});

// how much a discover card's first photo blurs behind its about slide, so the text over it reads
export const DISCOVER_ABOUT_BLUR = 30;
