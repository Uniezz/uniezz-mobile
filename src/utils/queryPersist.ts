import type { Query } from "@tanstack/react-query";

// how long a saved query cache is used after the app last wrote it
export const PERSISTED_QUERY_MAX_AGE = 24 * 60 * 60_000;

// what is kept between launches: data that rarely changes or opens your own screens at once. Chats,
// the feed and notifications change all the time and are always fetched fresh
const PERSISTED_QUERY_ROOTS = [
  "universities",
  "profile",
  "/push/settings/me",
  "/chat/settings/me",
];

// ["universities"] and ["profile", …] are our keys; openapi-react-query keys start with the method
export const shouldPersistQuery = ({ queryKey, state }: Query) =>
  state.status === "success" &&
  (PERSISTED_QUERY_ROOTS.includes(String(queryKey[0])) ||
    (queryKey[0] === "get" &&
      PERSISTED_QUERY_ROOTS.includes(String(queryKey[1]))));
