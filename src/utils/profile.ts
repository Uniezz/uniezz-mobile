import type { Href } from "expo-router";
import type { TFunction } from "i18next";
import type {
  DiscoverCard,
  FollowList,
  PersonalDetailsFormValues,
  Profile,
  Programme,
  ProgrammeFormValues,
  ProgrammeInput,
} from "@/@types";
import { vs } from "@/theme/scale";
import { UNIVERSITY_SHORT_NAMES } from "./universities";

// the two tabs of the followers screen, in order
export const FOLLOW_LISTS: FollowList[] = ["followers", "following"];

// labels for UISegmented; index + 1 is the year
export const STUDY_YEARS = ["1", "2", "3", "4", "5", "6"];

// the levels the programme catalogue runs (STUDY_LEVELS without doctoral studies), offered as filter chips
export const CATALOGUE_LEVELS = [
  ["first_cycle", "app.studyLevelFirstCycle"],
  ["second_cycle", "app.studyLevelSecondCycle"],
  ["long_cycle", "app.studyLevelLongCycle"],
] as const;

export const STUDY_LEVELS = [
  ["first_cycle", "app.studyLevelFirstCycle"],
  ["second_cycle", "app.studyLevelSecondCycle"],
  ["long_cycle", "app.studyLevelLongCycle"],
  ["third_cycle", "app.studyLevelThirdCycle"],
  ["phd_school", "app.studyLevelPhdSchool"],
] as const;

export const STUDY_MODES = [
  ["full_time", "app.modeOfStudiesFullTime"],
  ["part_time", "app.modeOfStudiesPartTime"],
] as const;

export const STUDY_STATUSES = [
  ["active", "app.studyStatusActive"],
  ["graduated", "app.studyStatusGraduated"],
  ["suspended", "app.studyStatusSuspended"],
  ["cancelled", "app.studyStatusCancelled"],
] as const;

// the backend's limit, the avatar included
export const MAX_PROFILE_PHOTOS = 6;

export const GENDERS = ["male", "female"] as const;

export const GENDER_LABELS = {
  male: "students.genderMale",
  female: "students.genderFemale",
} as const;

// the settings sheet's sections that open in place, in the sheet's order
export const PROFILE_SETTINGS_SECTIONS = [
  ["details", "app.personalDetails", "pencil"],
  ["programmes", "app.studyProgrammes", "graduation-cap"],
  ["privacy", "app.profileVisibility", "shield-check"],
  ["notifications", "topbar.notifications", "bell"],
] as const;

export const PRIVACY_SETTINGS = [
  ["showEmail", "apiState.showEmail"],
  ["showFaculty", "apiState.showFaculty"],
  ["showYear", "apiState.showYear"],
] as const;

export const splitInterests = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

// the personal details form starts from the saved profile
export const toDetailsValues = (
  profile: Profile,
): PersonalDetailsFormValues => ({
  firstName: profile.firstName ?? "",
  lastName: profile.lastName ?? "",
  bio: profile.bio ?? "",
  interests: (profile.interests ?? []).join(", "),
  gender: profile.gender,
  songUrl: profile.songUrl ?? "",
});

// first sign-in onboarding, in web's order
export const ONBOARDING_STEPS = [
  // first: the API refuses to finish onboarding without one
  "username",
  "photo",
  "details",
  "programmes",
  // optional: a friend's code, for someone who didn't sign up through their link
  "invite",
  // only for an account not verified yet (Google or Apple); one signed in through the university is
  "verify",
  // only for a verified account: the API lets no one else write
  "greet",
] as const;

// how far the header titles slide while crossfading
export const PROFILE_HEADER_TITLE_SHIFT = vs(10);

// the programme form starts from the picked programme, or empty for a new one
export const toProgrammeValues = (
  programme?: Programme,
): ProgrammeFormValues => ({
  // a programme from USOS or typed before the catalogue has none until one is picked
  programmeId: programme?.programmeId ?? "",
  yearOfStudy: programme?.yearOfStudy ?? null,
  modeOfStudies: programme?.modeOfStudies ?? null,
  status: programme?.status ?? "active",
});

// the API takes missing optional fields as undefined, not null
export const toProgrammeBody = (
  values: ProgrammeFormValues,
  isPrimary: boolean,
): ProgrammeInput => ({
  programmeId: values.programmeId,
  status: values.status,
  isPrimary,
  yearOfStudy: values.yearOfStudy ?? undefined,
  modeOfStudies: values.modeOfStudies ?? undefined,
});

// a tapped author opens your own profile, or theirs
export const profileHref = (authorId: string, myId?: string): Href =>
  authorId === myId
    ? "/profile"
    : { pathname: "/student/[id]", params: { id: authorId } };

// one screen per id in a stack (a Stack.Screen's dangerouslySingular): opening a profile, post, course or chat
// that is already open, e.g. profile → post → its author, moves that screen up instead of stacking a copy
export const screenIdParam = (
  _name: string,
  params: Record<string, string | string[] | undefined>,
) => (typeof params.id === "string" ? params.id : undefined);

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

// a student without photos: the same cat as UIAvatar's fallback
export const PROFILE_CAT = require("../../assets/profile-cat.png");
// UIStaffBadge: the app's logo before the role
export const STAFF_BADGE_LOGO = require("../../assets/images/staff-logo.png");

// the onboarding footer: its button and padding, so the scroll content and keyboard clear it
export const ONBOARDING_FOOTER_HEIGHT = 80;

// the glow around the onboarding photo, and the room above it that keeps it uncut
export const ONBOARDING_PHOTO_GLOW_BLUR = 48;
export const ONBOARDING_PHOTO_GLOW_SPREAD = 8;

// ProfileHero: a name up to this many letters stays on one line; a longer one is smaller and wraps
export const PROFILE_NAME_LINE_LENGTH = 24;
