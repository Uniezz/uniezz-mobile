import type { DrawnIconShape } from "@/@types";
import * as AppleAuthentication from "expo-apple-authentication";
import {
  GoogleSignin,
  isCancelledResponse,
  isErrorWithCode,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import { Platform } from "react-native";
// a file, not the @/api barrel: api/client imports utils back, so the barrel cycles
import { ApiRequestError } from "@/api/client";
// a file, not the @/schemas barrel: schemas imports utils back, so the barrel cycles
import { env } from "@/schemas/env";

// Google needs the web client ID for Android to return an ID token; without it the button stays hidden
export const isGoogleSignInConfigured = !!env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
// Sign in with Apple is native on iOS only; Android would need a web flow with a Services ID
export const isAppleSignInAvailable = Platform.OS === "ios";

if (isGoogleSignInConfigured) {
  GoogleSignin.configure({
    webClientId: env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    iosClientId: env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  });
}

// a Google or Apple sign-in without a university reached no account: the student picks one, then it is sent again
export const isUniversityRequired = (error: unknown) =>
  error instanceof ApiRequestError &&
  (error.cause as { error?: string } | undefined)?.error ===
    "university_required";

// the Google ID token for the backend, or null when the student closes the picker
export const getGoogleIdToken = async (): Promise<string | null> => {
  try {
    await GoogleSignin.hasPlayServices();
    const response = await GoogleSignin.signIn();
    if (isCancelledResponse(response)) return null;
    return response.data.idToken;
  } catch (error) {
    if (isErrorWithCode(error) && error.code === statusCodes.IN_PROGRESS) {
      return null;
    }
    throw error;
  } finally {
    // the backend session is what keeps the student signed in; signing out lets the next tap pick another account
    await GoogleSignin.signOut().catch(() => undefined);
  }
};

// Apple's credential, or null when the student cancels; the name comes only on the first sign-in
export const getAppleCredential = async () => {
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });
    if (!credential.identityToken) return null;
    return {
      idToken: credential.identityToken,
      authorizationCode: credential.authorizationCode ?? undefined,
      firstName: credential.fullName?.givenName ?? undefined,
      lastName: credential.fullName?.familyName ?? undefined,
    };
  } catch (error) {
    if (isErrorWithCode(error) && error.code === "ERR_REQUEST_CANCELED") {
      return null;
    }
    throw error;
  }
};

// DrawnIcon: every 9s the icon quickly erases, traces its lines again in 1.5s and fills in, then rests;
// length is the path's length in its viewBox units, measured once
export const drawIconAnimation = (length: number, delayMs: number) =>
  ({
    animationName: {
      "0%": { strokeDashoffset: 0, fillOpacity: 1 },
      "6%": { strokeDashoffset: length, fillOpacity: 0 },
      "22%": { strokeDashoffset: 0, fillOpacity: 0 },
      "28%": { strokeDashoffset: 0, fillOpacity: 1 },
      "100%": { strokeDashoffset: 0, fillOpacity: 1 },
    },
    animationDuration: "9s",
    animationDelay: `${delayMs}ms`,
    animationIterationCount: "infinite",
    animationTimingFunction: "ease-in-out",
  }) as const;

// the login screen's icons; a path without its own color takes the DrawnIcon's
// a star-shaped seal, filled with the icon's color, and a white check drawn over it
export const UNIVERSITY_ICON: DrawnIconShape = {
  viewBox: "0 0 24 24",
  width: 22,
  height: 22,
  strokeWidth: 1.6,
  filled: true,
  paths: [
    {
      d: "M12 2.5l2.1 2.2 3-.5.6 3 2.7 1.5-1.3 2.8 1.3 2.8-2.7 1.5-.6 3-3-.5L12 21.5l-2.1-2.2-3 .5-.6-3-2.7-1.5L5 12.5 3.6 9.7l2.7-1.5.6-3 3 .5Z",
      length: 63,
    },
    { d: "m9 12 2 2 4-4", length: 9, color: "#FFFFFF", filled: false },
  ],
};
export const APPLE_ICON: DrawnIconShape = {
  viewBox: "0 0 814 1000",
  width: 17,
  height: 20,
  strokeWidth: 28,
  filled: true,
  paths: [
    {
      d: "M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2z",
      length: 2773,
    },
    {
      d: "M554.1 159.4c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 136.5-71.3z",
      length: 683,
    },
  ],
};
// Google's G in its four brand colors, which its guidelines keep fixed
export const GOOGLE_ICON: DrawnIconShape = {
  viewBox: "0 0 48 48",
  width: 19,
  height: 19,
  strokeWidth: 1.5,
  filled: true,
  paths: [
    {
      d: "M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z",
      length: 92,
      color: "#EA4335",
    },
    {
      d: "M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z",
      length: 88,
      color: "#4285F4",
    },
    {
      d: "M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z",
      length: 52,
      color: "#FBBC05",
    },
    {
      d: "M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z",
      length: 91,
      color: "#34A853",
    },
  ],
};
// one path after another within an icon
export const DRAWN_ICON_PATH_STAGGER_MS = 150;
// the login buttons' icons take turns, top to bottom: each starts once the one above has drawn
export const DRAWN_ICON_TURN_MS = 2200;
