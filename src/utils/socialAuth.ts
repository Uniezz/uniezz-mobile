import * as AppleAuthentication from "expo-apple-authentication";
import {
  GoogleSignin,
  isCancelledResponse,
  isErrorWithCode,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import { Platform } from "react-native";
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
