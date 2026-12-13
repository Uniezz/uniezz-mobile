import type { AppleLoginBody } from "@/@types";

type PendingSocialLogin = {
  method: "google" | "apple";
  credential: Omit<AppleLoginBody, "university">;
};

// the Google or Apple credential of a new account, held in memory only while the student picks a university,
// so the sign-in sends it again without a second Google or Apple prompt
let pending: PendingSocialLogin | null = null;

export const setPendingSocialLogin = (login: PendingSocialLogin) => {
  pending = login;
};

// read once: a failed retry asks Google or Apple again, as its token may have expired
export const takePendingSocialLogin = (method: "google" | "apple") => {
  const credential = pending?.method === method ? pending.credential : null;
  pending = null;
  return credential;
};
