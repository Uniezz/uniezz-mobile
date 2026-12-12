import type { VerificationRequest } from "@/@types";
import { api, ApiRequestError } from "./client";

// the latest student ID request, or null when the student never sent one (404 not_found)
export async function getMyVerification(): Promise<VerificationRequest | null> {
  try {
    const { data } = await api.GET("/moderation/verifications/me");
    return data!;
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) return null;
    throw error;
  }
}

// the front and the back of the student ID, in one request for the moderator
export async function requestMyVerification(
  mediaId: string,
  backMediaId: string,
) {
  const { data } = await api.POST("/moderation/verifications", {
    body: { mediaId, backMediaId },
  });
  return data!;
}
