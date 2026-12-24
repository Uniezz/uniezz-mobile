import createFetchClient, { type Middleware } from "openapi-fetch";
import createQueryClient from "openapi-react-query";
// direct paths, not barrels: schema.d.ts is generated and not in @/@types; the @/schemas and @/utils barrels
// load React Native (tests can't) and utils/apiErrorKey imports this file back
import type { paths } from "@/@types/schema";
import { env } from "@/schemas/env";
import { ENDPOINT_ERRORS, PURCHASE_ERRORS } from "@/utils/apiErrors";

export const API_BASE_URL = env.EXPO_PUBLIC_API_URL;

export class ApiRequestError extends Error {
  constructor(
    operation: string,
    detail: string,
    public readonly translationKey?: string,
    cause?: unknown,
    public readonly status?: number,
  ) {
    super(`${operation}: ${detail}`, { cause });
    this.name = "ApiRequestError";
  }
}

export function apiError(
  operation: string,
  response: Response,
  error?: { error: string },
  translationKey?: string,
): ApiRequestError {
  const status = `${response.status} ${response.statusText}`.trim();
  const detail = error
    ? `HTTP ${status}, backend code ${error.error}`
    : response.ok
      ? `HTTP ${status}, expected response body is missing`
      : `HTTP ${status}, backend returned no error body`;
  return new ApiRequestError(
    operation,
    detail,
    translationKey,
    error,
    response.status,
  );
}

let accessToken: string | null = null;

export function setApiAccessToken(token: string | null): void {
  accessToken = token;
}

const apiMiddleware: Middleware = {
  onRequest({ request, schemaPath }) {
    // sign-in under /auth/ is public; the invite and /auth/me/ endpoints are the signed-in student's, as on the backend
    if (
      !accessToken ||
      (schemaPath.startsWith("/auth/") &&
        !schemaPath.startsWith("/auth/invites/") &&
        !schemaPath.startsWith("/auth/me/"))
    ) {
      return;
    }

    request.headers.set("Authorization", `Bearer ${accessToken}`);
    return request;
  },
  async onResponse({ request, response, schemaPath }) {
    if (response.ok) {
      if (response.status === 204) {
        const allowsNoContent =
          (request.method === "POST" &&
            [
              "/auth/otp/request",
              "/auth/me/otp",
              "/auth/me/usos/confirm",
              "/chat/conversations/{id}/typing",
            ].includes(schemaPath)) ||
          (request.method === "PUT" &&
            [
              "/auth/me/apple",
              "/auth/me/google",
              "/connections/blocks/{id}",
              "/profile/onboarding",
              "/profile/photos",
              "/profiles/{id}/follow",
              "/push/tokens/me",
              "/rewards/me/items/{id}/worn",
              "/campaigns/{id}/opened",
            ].includes(schemaPath)) ||
          (request.method === "DELETE" &&
            [
              "/feed/comments/{id}",
              "/feed/posts/{id}",
              "/profile/avatar",
              "/profile/me",
              "/profile/programmes/{id}",
              "/profile/photos/{id}",
              "/chat/conversations/{id}",
              "/chat/requests/{id}",
              "/meetups/{id}",
              "/meetups/{id}/participation",
              "/meetups/{id}/participants/{userId}",
              "/meetups/{id}/requests/{userId}",
              "/chat/conversations/{id}/members/me",
              "/chat/conversations/{id}/members/{userId}",
              "/chat/messages/{id}",
              "/chat/messages/{id}/reaction",
              "/chat/messages/{id}/rsvp",
              "/profile/banner",
              "/push/tokens/me",
              "/study/courses/{id}",
              "/study/courses/{id}/rating",
              "/study/professors/{id}/rating",
              "/push/notifications/me",
              "/push/notifications/{id}",
              "/connections/{id}",
              "/connections/blocks/{id}",
              "/study/comments/{id}",
              "/study/files/{id}",
              "/study/professors/{id}/review",
              "/profiles/{id}/follow",
              "/chat/conversations/{id}/avatar",
              "/housing/dorms/{id}/review",
              "/rewards/me/items/{id}/worn",
              "/rewards/me/name-color",
              "/rewards/me/message-color",
            ].includes(schemaPath));
        if (!allowsNoContent) {
          throw apiError(`${request.method} ${schemaPath}`, response);
        }
      } else if (
        request.method !== "HEAD" &&
        // adding a profile photo answers 201 with no body; the photo list is fetched again
        !(request.method === "POST" && schemaPath === "/profile/photos")
      ) {
        const body = (await response.clone().text()).trim();
        if (!body || body === "null") {
          throw apiError(`${request.method} ${schemaPath}`, response);
        }
      }
      return;
    }
    if (
      request.method === "DELETE" &&
      schemaPath === "/profile/programmes/{id}" &&
      response.status === 404
    ) {
      return;
    }

    const body: unknown = await response
      .clone()
      .json()
      .catch(() => null);
    const code =
      body &&
      typeof body === "object" &&
      "error" in body &&
      typeof body.error === "string"
        ? body.error
        : undefined;
    const errors = ENDPOINT_ERRORS[schemaPath];
    const translationKey =
      // every endpoint that takes student text refuses blocked words with this code
      (code === "content_not_allowed"
        ? "apiState.contentNotAllowed"
        : undefined) ??
      // every write that reaches other students refuses an unverified account with this code
      (code === "not_verified" ? "verify.required" : undefined) ??
      // every purchase refuses a short balance or an old price with these codes
      (code ? PURCHASE_ERRORS[code] : undefined) ??
      (code ? errors?.codes?.[code] : undefined) ??
      errors?.statuses[response.status] ??
      errors?.fallback;
    throw apiError(
      `${request.method} ${schemaPath}`,
      response,
      code ? { error: code } : undefined,
      translationKey,
    );
  },
  onError({ request, schemaPath, error }) {
    const translationKey = ENDPOINT_ERRORS[schemaPath]?.fallback;
    return new ApiRequestError(
      `${request.method} ${schemaPath}`,
      `request failed before an HTTP response: ${error instanceof Error ? error.message : String(error)}`,
      translationKey,
      error,
    );
  },
};

// fetch is read per request, not when the client is created, so a later polyfill or test stub applies
export const api = createFetchClient<paths>({
  baseUrl: API_BASE_URL,
  fetch: (request) => globalThis.fetch(request),
});
api.use(apiMiddleware);

export const $api = createQueryClient(api);
