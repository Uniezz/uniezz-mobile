import type { Href } from "expo-router";
import type { ApiNotification, PushCategory } from "@/@types";

// the push categories under the main switch in the profile menu, with their labels
export const PUSH_CATEGORIES: readonly (readonly [PushCategory, string])[] = [
  ["messages", "app.pushMessages"],
  ["matches", "app.pushMatches"],
  ["social", "app.pushSocial"],
  ["rewards", "app.pushRewards"],
  ["campaigns", "app.pushCampaigns"],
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
  "gift",
  "super_like",
  "campaign",
];

// the shop, on the rewards screen's second tab
export const SHOP_HREF: Href = {
  pathname: "/rewards",
  params: { tab: "spend" },
};

// the Meet tab with the deck a superlike came from
export const superLikeHref = (mode: unknown): Href => ({
  pathname: "/(tabs)/meet/people",
  params: typeof mode === "string" ? { mode } : {},
});

// where a notification leads: the post for comments and likes, the course for its comments, and the
// actor's profile for a match, a follow or an invite; the shop for a gift, and the deck of its mode for a superlike,
// whose sender is the first card
export const notificationHref = ({
  event,
  actor,
  postId,
  courseId,
  mode,
}: ApiNotification): Href => {
  if (event === "gift") return SHOP_HREF;
  if (event === "super_like") return superLikeHref(mode);
  if (postId) return { pathname: "/post/[id]", params: { id: postId } };
  if (event === "course_comment" && courseId)
    return { pathname: "/course/[id]", params: { id: courseId } };
  return { pathname: "/student/[id]", params: { id: actor.id } };
};
