/// <reference types="node" />
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

process.env.EXPO_PUBLIC_API_URL = "https://api.test";
process.env.EXPO_PUBLIC_PROJECT_TOKEN = "phc_test";

// the client reads globalThis.fetch per request; one dispatcher swaps the handler per test.
type FetchHandler = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

let handleFetch: FetchHandler = async () => {
  throw new Error("test did not install a fetch handler");
};
globalThis.fetch = ((input, init) => handleFetch(input, init)) as typeof fetch;

const { api, ApiRequestError, setApiAccessToken } =
  await import("../src/api/client");

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

afterEach(() => {
  setApiAccessToken(null);
});

test("adds the access token to API requests and invites, but not to sign-in endpoints", async () => {
  const headers: (string | null)[] = [];
  handleFetch = async (input) => {
    const request = input as Request;
    headers.push(request.headers.get("Authorization"));
    return jsonResponse(200, { items: [] });
  };
  setApiAccessToken("secret");

  await api.GET("/feed/posts", { params: { query: {} } });
  await api.POST("/auth/otp/request", {
    body: { email: "a@b.c", university: "kul" },
  });
  // invite endpoints sit under /auth/ but belong to the signed-in student
  await api.POST("/auth/invites/redeem", { body: { code: "A1B2C3D" } });
  // so do /auth/me/ ones: verifying and linking the signed-in account
  await api.POST("/auth/me/usos", {
    body: { platform: "mobile", university: "umcs" },
  });

  assert.deepEqual(headers, [
    "Bearer secret",
    null,
    "Bearer secret",
    "Bearer secret",
  ]);
});

test("turns an HTTP error into ApiRequestError with status, operation, and backend code", async () => {
  handleFetch = async () => jsonResponse(401, { error: "unauthorized" });

  const error = await api.GET("/feed/posts", { params: { query: {} } }).then(
    () => assert.fail("expected the request to reject"),
    (reason: unknown) => reason,
  );

  assert.ok(error instanceof ApiRequestError);
  assert.equal(error.name, "ApiRequestError");
  assert.equal(error.status, 401);
  assert.match(error.message, /^GET \/feed\/posts: HTTP 401/);
  assert.match(error.message, /backend code unauthorized/);
});

test("uses the endpoint translation key for a mapped status and falls back", async () => {
  handleFetch = async () => jsonResponse(429, { error: "too_many" });

  const mapped = await api
    .POST("/auth/otp/request", { body: { email: "a@b.c", university: "kul" } })
    .catch((reason: unknown) => reason);

  assert.ok(mapped instanceof ApiRequestError);
  assert.equal(mapped.translationKey, "otp.tooManyRequests");

  handleFetch = async () => jsonResponse(500, { error: "internal" });

  const unmapped = await api
    .POST("/auth/otp/request", { body: { email: "a@b.c", university: "kul" } })
    .catch((reason: unknown) => reason);

  assert.ok(unmapped instanceof ApiRequestError);
  assert.equal(unmapped.translationKey, "otp.sendFailed");
});

test("prefers the backend code's key when one status covers several errors", async () => {
  const save = () =>
    api
      .PATCH("/connections/me", { body: { birthDate: "2000-01-01" } })
      .catch((reason: unknown) => reason);

  handleFetch = async () =>
    jsonResponse(400, { error: "birth_date_immutable" });
  const immutable = await save();
  assert.ok(immutable instanceof ApiRequestError);
  assert.equal(immutable.translationKey, "connections.birthDateImmutable");

  handleFetch = async () => jsonResponse(400, { error: "something_else" });
  const other = await save();
  assert.ok(other instanceof ApiRequestError);
  assert.equal(other.translationKey, "connections.datingRequiresAdult");
});

test("rejects a successful response that has no body", async () => {
  handleFetch = async () => new Response(null, { status: 200 });

  const error = await api
    .GET("/feed/posts", { params: { query: {} } })
    .catch((reason: unknown) => reason);

  assert.ok(error instanceof ApiRequestError);
  assert.equal(error.status, 200);
  assert.match(error.message, /expected response body is missing/);
});

test("accepts a 204 for endpoints that allow no content", async () => {
  handleFetch = async () => new Response(null, { status: 204 });

  const result = await api.DELETE("/feed/posts/{id}", {
    params: { path: { id: "post-1" } },
  });

  assert.equal(result.response.status, 204);
});

test("accepts the 204 from deleting a chat, also for both students", async () => {
  handleFetch = async () => new Response(null, { status: 204 });

  const result = await api.DELETE("/chat/conversations/{id}", {
    params: { path: { id: "chat-1" }, query: { forEveryone: true } },
  });

  assert.equal(result.response.status, 204);
});

test("accepts the 204 from declining a chat request", async () => {
  handleFetch = async () => new Response(null, { status: 204 });

  const result = await api.DELETE("/chat/requests/{id}", {
    params: { path: { id: "chat-1" } },
  });

  assert.equal(result.response.status, 204);
});

test("accepts the 204 from canceling and leaving a meetup", async () => {
  handleFetch = async () => new Response(null, { status: 204 });

  const params = { params: { path: { id: "meetup-1" } } };
  const canceled = await api.DELETE("/meetups/{id}", params);
  const left = await api.DELETE("/meetups/{id}/participation", params);

  assert.equal(canceled.response.status, 204);
  assert.equal(left.response.status, 204);
});

test("accepts the empty 201 from adding a profile photo", async () => {
  handleFetch = async () => new Response(null, { status: 201 });

  const result = await api.POST("/profile/photos", {
    body: { mediaId: "media-1" },
  });

  assert.equal(result.response.status, 201);
});

test("rejects a 204 where a response body is required", async () => {
  handleFetch = async () => new Response(null, { status: 204 });

  const error = await api
    .GET("/feed/posts", { params: { query: {} } })
    .catch((reason: unknown) => reason);

  assert.ok(error instanceof ApiRequestError);
  assert.match(error.message, /expected response body is missing/);
});

test("preserves network failures as ApiRequestError with the original cause", async () => {
  const cause = new TypeError("Network request failed");
  handleFetch = async () => {
    throw cause;
  };

  const error = await api
    .GET("/feed/posts", { params: { query: {} } })
    .catch((reason: unknown) => reason);

  assert.ok(error instanceof ApiRequestError);
  assert.equal(error.cause, cause);
  assert.match(
    error.message,
    /request failed before an HTTP response: Network request failed/,
  );
});

test("maps not_verified on any write to the verify message", async () => {
  handleFetch = async () => jsonResponse(403, { error: "not_verified" });

  const error = await api
    .PUT("/profiles/{id}/follow", { params: { path: { id: "x" } } })
    .then(
      () => assert.fail("expected the request to reject"),
      (reason: unknown) => reason,
    );

  assert.ok(error instanceof ApiRequestError);
  assert.equal(error.translationKey, "verify.required");
});

test("reads a missing verification request as none, and other errors as errors", async () => {
  const { getMyVerification } = await import("../src/api/verification");
  handleFetch = async () => jsonResponse(404, { error: "not_found" });
  assert.equal(await getMyVerification(), null);

  handleFetch = async () => jsonResponse(500, { error: "internal" });
  await assert.rejects(getMyVerification(), ApiRequestError);
});
