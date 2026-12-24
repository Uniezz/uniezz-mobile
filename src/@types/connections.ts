import type { components, operations } from "./schema";

export type DiscoverCard = components["schemas"]["Card"];
export type Connection = components["schemas"]["Connection"];
export type ConnectionMode = Connection["mode"];
export type CandidateActionInput =
  components["schemas"]["ActOnCandidateInputBody"];
// a swipe on a discover card: right likes, left passes; superLike is its star button, thrown to the right
export type CandidateAction = CandidateActionInput["action"];
export type CandidateActionResult = components["schemas"]["ActionResult"];
export type ConnectionPreferences = components["schemas"]["Preferences"];
export type SaveConnectionPreferencesInput =
  components["schemas"]["SavePreferencesInputBody"];
export type DiscoverFilters = Omit<
  NonNullable<operations["discoverConnections"]["parameters"]["query"]>,
  "limit"
>;
export type DiscoverDeck = components["schemas"]["DiscoverOutputBody"];
export type StudyLevel = NonNullable<DiscoverFilters["level"]>[number];
export type ConnectionFilterValues = {
  mode: ConnectionMode;
  gender: NonNullable<DiscoverFilters["gender"]> | null;
  universities: string[];
  faculty: string | null;
  levels: StudyLevel[];
  matchInterests: boolean;
};
export type ConnectionPreferencesFormValues = {
  intent: string;
};
export type BirthDateFormValues = {
  birthDate: Date | null;
};
// the Meet tab's pages: the meetups map, and the cards of students
export type MeetPage = "map" | "people";
