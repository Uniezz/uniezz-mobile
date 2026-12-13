import { usePostHog } from "posthog-react-native";
import {
  apiErrorKey,
  captureAction,
  getAppleCredential,
  getGoogleIdToken,
  getUsosStartUrl,
  isUniversityRequired,
  USOS_REDIRECT_URL,
} from "@/utils";
import {
  $api,
  getMyLinkedLogins,
  linkMyAppleAccount,
  linkMyGoogleAccount,
  logInWithApple,
  logInWithGoogle,
  requestOtpCode,
  verifyOtpCode,
} from "@/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { IssuedSession, LoginMethod } from "@/@types";
import { useSession } from "@/contexts";
import { router } from "expo-router";
import { toast } from "sonner-native";
import { useEffect, useRef } from "react";
import { openAuthSessionAsync } from "expo-web-browser";
import { Platform } from "react-native";
import i18n from "@/internationalization";
import { useRegisterPushToken } from "./usePush";
import {
  setLastLoginMethod,
  setPendingSocialLogin,
  showGuestSheet,
  showVerifySheet,
  takePendingSocialLogin,
} from "@/store";
import { useMyProfile } from "./useMyProfile";
import { useConfirmUsosVerification } from "./useVerification";

function showLoginError(messageKey: string): void {
  toast.error(i18n.t("auth.usosSignInError"), {
    description: i18n.t(messageKey),
  });
}

function useStartSession(method: LoginMethod) {
  const { saveSession } = useSession();
  const { mutate: registerPushToken } = useRegisterPushToken();

  return async (session: IssuedSession) => {
    try {
      await saveSession(session);
    } catch {
      toast.error(i18n.t("auth.signInError"), {
        description: i18n.t("auth.sessionSaveError"),
      });
      router.replace("/(auth)");
      return;
    }
    setLastLoginMethod(method);
    registerPushToken();

    // onboarding sends a complete profile straight on to the feed
    router.replace("/onboarding");
  };
}

export function useExchangeLoginCode() {
  const startSession = useStartSession("university");

  return $api.useMutation("post", "/auth/exchange", {
    meta: { analyticsAction: "login_exchange" },
    onSuccess: startSession,
    onError: () => {
      showLoginError("common.tryAgain");
      router.replace("/(auth)");
    },
  });
}

export function useRequestOtpCode() {
  return useMutation({
    meta: { analyticsAction: "otp_request" },
    mutationFn: requestOtpCode,
  });
}

export function useVerifyOtpCode() {
  const startSession = useStartSession("university");

  return useMutation({
    meta: { analyticsAction: "otp_verify" },
    mutationFn: verifyOtpCode,
    onSuccess: startSession,
  });
}

export function useFinishLogin(
  code?: string,
  error?: string,
  linkCode?: string,
): void {
  const posthog = usePostHog();
  const { session } = useSession();
  const { mutate: exchangeLoginCode } = useExchangeLoginCode();
  const { mutate: confirmVerification } = useConfirmUsosVerification();
  const hasHandledCallback = useRef(false);
  const isSignedIn = !!session;

  useEffect(() => {
    if (hasHandledCallback.current) {
      return;
    }
    hasHandledCallback.current = true;

    // signed in, the USOS callback finishes verifying the account (Android; iOS confirms in the hook)
    if (isSignedIn) {
      if (linkCode) return confirmVerification(linkCode);
      toast.error(i18n.t("verify.failed"));
      router.dismissTo("/verify");
      return;
    }

    if (error || !code) {
      captureAction(posthog, "login_callback", "failed");
      showLoginError(error ? "auth.usosSignInError" : "auth.missingLoginCode");
      router.replace("/(auth)");
      return;
    }

    exchangeLoginCode({ body: { code } });
  }, [
    code,
    error,
    linkCode,
    isSignedIn,
    exchangeLoginCode,
    confirmVerification,
    posthog,
  ]);
}

// USOS sign-in in the system browser: ASWebAuthenticationSession on iOS, a Chrome Custom Tab on
// Android, where saved passwords work and the university's own page shows. iOS keeps the session
// ephemeral, so each sign-in starts clean; on Android it shares Chrome's cookies, which is fine as a
// USOS account belongs to one student. The backend sends the browser back to uniezz://auth/callback
export function useUsosSignIn() {
  return async (params: { university: string; referralCode?: string }) => {
    try {
      const result = await openAuthSessionAsync(
        getUsosStartUrl(params),
        USOS_REDIRECT_URL.href,
        { preferEphemeralSession: true },
      );
      // Android has no native auth session: the redirect reaches the app as a deep link, which
      // +native-intent already routes to /finish, so routing here too would spend the one-time code
      // twice. iOS hands the redirect only to this promise
      if (Platform.OS !== "ios" || result.type !== "success") return;
      const callback = new URL(result.url);
      router.push({
        pathname: "/finish",
        params: {
          code: callback.searchParams.get("code") ?? "",
          error: callback.searchParams.get("error") ?? "",
        },
      });
    } catch {
      showLoginError("common.tryAgain");
    }
  };
}

// a guest, or an unverified student (a Google/Apple account), browses read-only: an action that needs a
// student asks the guest to sign in, or the unverified student to verify, and returns true, so the caller
// stops; `reasonKey` says what signing in unlocks, e.g. "guest.reasonReview". Reporting passes
// `allowUnverified`: an unverified account may report
export function useStudentGate() {
  const { isGuest } = useSession();
  const { data: profile } = useMyProfile();
  return (reasonKey = "", allowUnverified = false) => {
    if (isGuest) {
      showGuestSheet(reasonKey);
      return true;
    }
    if (allowUnverified || profile?.verified !== false) return false;
    showVerifySheet();
    return true;
  };
}

// Google or Apple sign-in: first without a university, which signs in an existing account; a new one answers
// university_required, keeps the credential and picks a university, then sends it again with it. A closed
// picker does nothing
export function useSocialSignIn(method: "google" | "apple") {
  const startSession = useStartSession(method);

  return useMutation({
    meta: { analyticsAction: `login_${method}` },
    mutationFn: async (university?: string) => {
      const credential =
        (university && takePendingSocialLogin(method)) ||
        (method === "google"
          ? await getGoogleIdToken().then((idToken) =>
              idToken ? { idToken } : null,
            )
          : await getAppleCredential());
      if (!credential) return null;
      try {
        return await (method === "google"
          ? logInWithGoogle({ idToken: credential.idToken, university })
          : logInWithApple({ ...credential, university }));
      } catch (error) {
        if (!university && isUniversityRequired(error))
          setPendingSocialLogin({ method, credential });
        throw error;
      }
    },
    onSuccess: (session) => (session ? startSession(session) : undefined),
    // university_required is no failure: the login screen opens the university picker
    onError: (error) =>
      isUniversityRequired(error)
        ? undefined
        : toast.error(i18n.t(apiErrorKey(error, "auth.signInError"))),
  });
}

// whether the student can log in with Google and with Apple
export function useMyLinkedLogins() {
  return useQuery({
    staleTime: 5 * 60_000,
    gcTime: 10 * 60_000,
    queryKey: ["auth", "logins"],
    queryFn: getMyLinkedLogins,
  });
}

// links Google or Apple to a verified account, so the student can also log in with it
export function useLinkAccount(method: "google" | "apple") {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: `link_${method}` },
    mutationFn: async () => {
      if (method === "google") {
        const idToken = await getGoogleIdToken();
        if (!idToken) return false;
        await linkMyGoogleAccount({ idToken });
        return true;
      }
      const credential = await getAppleCredential();
      if (!credential) return false;
      await linkMyAppleAccount({
        idToken: credential.idToken,
        authorizationCode: credential.authorizationCode,
      });
      return true;
    },
    // the button turns into "linked" once the logins refetch, so no success toast
    onSuccess: (linked) =>
      linked
        ? queryClient.invalidateQueries({ queryKey: ["auth", "logins"] })
        : undefined,
    onError: (error) => toast.error(i18n.t(apiErrorKey(error))),
  });
}
