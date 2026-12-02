import type { Href } from "expo-router";
import type { ApiNotification, PushCategory } from "@/@types";

// the push categories under the main switch in the profile menu, with their labels
export const PUSH_CATEGORIES: readonly (readonly [PushCategory, string])[] = [
  ["messages", "app.pushMessages"],
  ["matches", "app.pushMatches"],
  ["social", "app.pushSocial"],
  ["rewards", "app.pushRewards"],
];

// the in-app notification list's query, every page and cursor under it
export const notificationKeys = ["get", "/push/notifications/me"];

// the in-app notification events this app can draw; the API may add more, which the list skips
export const NOTIFICATION_EVENTS = [
  "match",
  "comment",
  "reply",
  "follow",
  "post_like",
  "comment_like",
  "course_comment",
  "referral",
];

// where a notification leads: the post for comments and likes, the course for its comments, and the
// actor's profile for a match, a follow or an invite
export const notificationHref = ({
  event,
  actor,
  postId,
  courseId,
}: ApiNotification): Href => {
  if (postId) return { pathname: "/post/[id]", params: { id: postId } };
  if (event === "course_comment" && courseId)
    return { pathname: "/course/[id]", params: { id: courseId } };
  return { pathname: "/student/[id]", params: { id: actor.id } };
};
