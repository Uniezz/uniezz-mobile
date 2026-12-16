import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { ApiFeedPost, FeedFilterValues } from "@/@types";
import { isSameDay } from "./chat";

export const FEED_TYPES = ["all", "announcement", "question", "event"] as const;
export const FEED_MAX_CACHED_PAGES = 5;
// the types a new post can take, in the order of the composer's segmented picker
export const POST_TYPES = ["question", "announcement", "event"] as const;

export const INITIAL_FILTERS: FeedFilterValues = {
  type: "all",
  university: null,
  date: "any",
};

export const FEED_TYPE_LABELS = {
  all: "app.all",
  announcement: "feed.filters.news",
  question: "app.question",
  event: "app.event",
} as const;

type NamedStudent = {
  firstName: string | null;
  lastName: string | null;
  username?: string | null;
};

// a student's username, always with its @; empty without one
export const atUsername = (student?: Pick<NamedStudent, "username">) =>
  student?.username ? `@${student.username}` : "";

// the full name, or the @username for a student without a name; empty without either
export const authorName = (author?: NamedStudent) =>
  [author?.firstName, author?.lastName].filter(Boolean).join(" ") ||
  atUsername(author);

// the first name and the last name's initial, e.g. "Jan K.", where the whole name does not fit; else the @username
export const shortAuthorName = (author: NamedStudent) =>
  [author.firstName, author.lastName && `${author.lastName.charAt(0)}.`]
    .filter(Boolean)
    .join(" ") || atUsername(author);

export const postDate = (
  post: { eventDate: string | null; createdAt: string },
  locale: string,
) => {
  const date = new Date(post.eventDate ?? post.createdAt);
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat(locale, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
};

// an event counts as live from its start until 2 hours later
export const isLive = (eventDate: string | null, now = Date.now()) => {
  const start = eventDate ? new Date(eventDate).getTime() : NaN;
  return start <= now && now < start + 2 * 60 * 60 * 1000;
};

const DAY = 24 * 60 * 60 * 1000;

// a featured event's chip: the time when it is today, tomorrowLabel tomorrow, otherwise the date
export const eventDayLabel = (
  eventDate: string,
  locale: string,
  tomorrowLabel: string,
  now = Date.now(),
) => {
  const start = Date.parse(eventDate);
  if (isSameDay(start, now))
    return new Intl.DateTimeFormat(locale, {
      hour: "2-digit",
      minute: "2-digit",
    }).format(start);
  if (isSameDay(start, now + DAY)) return tomorrowLabel;
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
  }).format(start);
};

export const DATE_PRESETS = [
  ["any", "feed.anyTime", null],
  ["today", "feed.today", 0],
  ["week", "feed.lastWeek", 6],
  ["month", "feed.lastMonth", 29],
] as const;

// midnight N days ago, so the value (and the query key) stays the same all day
export const datePresetFrom = (days: number | null) => {
  if (days === null) return undefined;
  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  return new Date(midnight.getTime() - days * DAY).toISOString();
};

// tags may be stored with or without their "#"; shown with exactly one
export const formatTag = (tag: string) => `#${tag.replace(/^#+/, "")}`;

// the post screen: the post from a loaded list (the feed, a student's posts, liked or saved), shown while it loads
export const findCachedPost = (queryClient: QueryClient, id: string) =>
  queryClient
    .getQueriesData<InfiniteData<{ items: ApiFeedPost[] | null }>>({
      predicate: ({ queryKey: [scope, list] }) =>
        scope === "feed" &&
        (list === "posts" || list === "liked" || list === "saved"),
    })
    .flatMap(
      ([, data]) => data?.pages.flatMap((page) => page.items ?? []) ?? [],
    )
    .find((post) => post.id === id);

// lines of a post's text shown on its screen before "more", as on Instagram
export const POST_CAPTION_LINES = 3;

// characters that fit in those lines on a phone; longer text gets "more"
export const POST_CAPTION_CHARS = 120;

// most lines the title fills on the square cover of a post without photos; it shrinks to fit
export const POST_COVER_TITLE_LINES = 8;

// the big heart that pops over a post's cover on a double tap, as on Instagram
export const LIKE_BURST_SIZE = 96;
export const LIKE_BURST_HOLD_MS = 100;
