// a file without React Native imports: apiErrors and the schemas read it, and both run in bun tests
// a username as the API accepts it (internal/profile/profile.go): 3–30 lowercase letters, digits, _ or .
export const USERNAME_PATTERN = /^[a-z0-9_.]{3,30}$/;

// a first or last name: Latin letters with any accents (ą, ł, é), spaces, hyphens, apostrophes and dots; "" clears it
export const NAME_PATTERN = /^[A-Za-zÀ-ÖØ-öø-ɏḀ-ỿ .'’-]*$/;

// the longest username, so the field stops there
export const USERNAME_MAX_LENGTH = 30;
// the format rules listed under the username field; together they are USERNAME_PATTERN
export const USERNAME_RULES = [
  {
    key: "onboarding.usernameRuleLength",
    test: (username: string) =>
      username.length >= 3 && username.length <= USERNAME_MAX_LENGTH,
  },
  {
    key: "onboarding.usernameRuleChars",
    test: (username: string) => /^[a-z0-9_.]+$/.test(username),
  },
];
// the schema's message for a username off USERNAME_RULES: the rules under the field show it, not an error text
export const USERNAME_FORMAT_ERROR = "username_format";
// usernames the API refuses whatever their format
export const RESERVED_USERNAMES = ["admin", "uniezz", "moderator"];
// PATCH /profile/me codes about the username, shown under the username field
export const PROFILE_UPDATE_CODES: Record<string, string> = {
  username_taken: "onboarding.usernameTaken",
  username_change_too_soon: "onboarding.usernameTooSoon",
};
