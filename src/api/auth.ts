import type {
  AppleLoginBody,
  GoogleLoginBody,
  LinkAppleBody,
  LinkGoogleBody,
  VerifyStudentEmailBody,
} from "@/@types";
import { api } from "./client";

export async function logInWithGoogle(body: GoogleLoginBody) {
  const { data } = await api.POST("/auth/google", { body });
  return data!;
}

export async function logInWithApple(body: AppleLoginBody) {
  const { data } = await api.POST("/auth/apple", { body });
  return data!;
}

export async function linkMyGoogleAccount(body: LinkGoogleBody) {
  await api.PUT("/auth/me/google", { body });
}

export async function linkMyAppleAccount(body: LinkAppleBody) {
  await api.PUT("/auth/me/apple", { body });
}

export async function getMyLinkedLogins() {
  const { data } = await api.GET("/auth/me/logins");
  return data!;
}

export async function verifyMyStudentEmail(body: VerifyStudentEmailBody) {
  await api.POST("/auth/me/otp", { body });
}

export async function startMyUsosVerification(university: string) {
  const { data } = await api.POST("/auth/me/usos", {
    body: { platform: "mobile", university },
  });
  return data!.authorizeUrl;
}

export async function confirmMyUsosVerification(linkCode: string) {
  await api.POST("/auth/me/usos/confirm", { body: { linkCode } });
}
