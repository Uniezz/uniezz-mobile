import { api } from "./client";

// with DOCUMENT universities: the app signs in with Google and Apple, and screens without them filter these out
export async function getUniversities() {
  const { data } = await api.GET("/auth/universities", {
    params: { query: { includeDocument: true } },
  });

  return data!;
}
