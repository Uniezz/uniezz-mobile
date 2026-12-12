import * as Linking from "expo-linking";
import type { StartUsosLoginParams } from "@/@types";
// a file, not the @/schemas barrel: schemas imports utils back, so the barrel cycles
import { env } from "@/schemas/env";

// where the backend sends the browser back after USOS, for sign-in and for verifying an account
export const USOS_REDIRECT_URL = new URL(Linking.createURL("auth/callback"));

export function getUsosStartUrl({
  university,
  referralCode,
}: Pick<StartUsosLoginParams, "university" | "referralCode">): string {
  const url = new URL("/auth/usos/start", env.EXPO_PUBLIC_API_URL);
  url.searchParams.set("university", university);
  url.searchParams.set("platform", "mobile");
  if (referralCode) {
    url.searchParams.set("referralCode", referralCode);
  }
  return url.toString();
}

// what signing in unlocks behind each tab a guest cannot open
export const GUEST_TAB_REASONS = {
  feed: "guest.reasonFeed",
  chat: "guest.reasonChat",
  meet: "guest.reasonMeet",
} as const;

// AuthTerms: the pages a student accepts before an account is made (GDPR information clause)
export const TERMS_URL = "https://uniezz.pl/terms";
export const PRIVACY_POLICY_URL = "https://uniezz.pl/privacy";
