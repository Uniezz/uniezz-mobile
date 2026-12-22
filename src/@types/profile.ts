import type { ComponentProps } from "react";
import type { Icon } from "@/ui";
import type { components } from "./schema";
import type { ApiFeedPost } from "./feed";

export type Profile = components["schemas"]["Profile"];
export type Programme = components["schemas"]["Programme"];
export type UpdateProfileInput = components["schemas"]["UpdateMeBody"];
export type ProgrammeInput = components["schemas"]["ProgrammeRequest"];
// a programme of a university, from the catalogue the student picks theirs from
export type CatalogueProgramme = components["schemas"]["CatalogueProgramme"];
export type PersonalDetailsFormValues = {
  firstName: string;
  lastName: string;
  bio: string;
  interests: string;
  gender: Profile["gender"];
  songUrl: string;
};
// onboarding's first step: the API requires a username before onboarding can finish
export type UsernameFormValues = { username: string };
// the personal details page of the settings, where the username can also change
export type ProfileDetailsFormValues = PersonalDetailsFormValues &
  UsernameFormValues;
export type ProgrammeFormValues = { programmeId: string } & Pick<
  Programme,
  "yearOfStudy" | "modeOfStudies" | "status"
>;
/** programmes sheet: a programme's id to edit it, "new" for an empty form, null for the list */
export type ProgrammeSelection = Programme["id"] | "new" | null;
export type ProfileSummary = components["schemas"]["ProfileSummary"];
// what a student bought for coins: the name's hue, the badge after it and the avatar's frame
export type StudentStyle = components["schemas"]["StudentStyle"];
// what every profile shape carries beside a name: the staff role, built-in keys in roles and a role made in
// the admin panel by its name, and the bought style, missing from a profile saved by an older version
export type StaffRole = Pick<Profile, "roles" | "roleName"> & {
  style?: StudentStyle;
};
export type PublicProfile = components["schemas"]["PublicProfile"];
export type FollowList = "followers" | "following";
export type PublicProgramme = components["schemas"]["PublicProgramme"];
export type ProfileListItem = "overview" | "tabs" | ApiFeedPost;
export type ProfilePhoto = components["schemas"]["ProfilePhoto"];
export type ProfilePhotosList =
  components["schemas"]["ListProfilePhotosOutputBody"];
export type ReorderProfilePhotosBody =
  components["schemas"]["ReorderProfilePhotosInputBody"];
/** a photo in the profile strip; one with an id can be removed */
export type ProfileGalleryPhoto = { url: string; id?: string };
/** one row of the profile's settings sheet; a tap closes the sheet and runs the route's handler for its id */
// a page of the settings sheet that opens in place: the list, then each section
export type ProfileSettingsPage =
  | "root"
  | "language"
  | "details"
  | "programmes"
  | "privacy"
  | "notifications"
  | "link"
  | "account";

export type ProfileSettingsAction = {
  id: string;
  label: string;
  icon: ComponentProps<typeof Icon>["name"];
  isDestructive?: boolean;
  isDisabled?: boolean;
  /** the action is still running, e.g. the banner preparing and uploading: a spinner, and no second press */
  isLoading?: boolean;
};
