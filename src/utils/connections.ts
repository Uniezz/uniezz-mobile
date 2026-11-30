import type {
  ConnectionFilterValues,
  ConnectionMode,
  ConnectionPreferences,
  ConnectionPreferencesFormValues,
  DiscoverCard,
  DiscoverFilters,
  StudyLevel,
} from "@/@types";
import type { TFunction } from "i18next";
import { STUDY_LEVELS } from "./profile";
import { UNIVERSITY_SHORT_NAMES } from "./universities";

export const CONNECTION_MODES = [
  ["friends", "app.friends", "face-slightly-smiling"],
  ["studyBuddy", "app.study", "book-open"],
  ["dating", "app.dating", "heart"],
] as const satisfies readonly (readonly [ConnectionMode, string, string])[];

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
export const toDiscoverFilters = (
  mode: ConnectionMode,
  {
    gender,
    universities,
    faculty,
    levels,
    matchInterests,
  }: ConnectionFilterValues,
): DiscoverFilters => {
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

// the line under a discover card's name, such as "20 · II stopień · UMCS"
export const discoverCardFacts = (card: DiscoverCard, t: TFunction) => {
  const level = STUDY_LEVELS.find(([value]) => value === card.level)?.[1];
  return [
    card.age === null ? null : String(card.age),
    level ? t(level) : null,
    UNIVERSITY_SHORT_NAMES[card.universityId] ?? card.universityId,
  ]
    .filter(Boolean)
    .join(" · ");
};
