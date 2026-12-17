import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { TFunction } from "i18next";
import type { ApiConversation, ApiPresence } from "@/@types";
import { chatKeys } from "./chat";

// typing: the composer tells the others at most this often while the student types, as the API asks
export const CHAT_TYPING_INTERVAL = 4_000;
// typing: the indicator hides this long after the last typing event, as the API asks
export const CHAT_TYPING_TTL = 6_000;

// presence.updated: the other student of each cached direct conversation with them goes online or off
export const patchChatPresence = (
  queryClient: QueryClient,
  userId: string,
  presence: ApiPresence,
) => {
  const patch = (conversation: ApiConversation) =>
    conversation.peer?.id === userId
      ? { ...conversation, presence }
      : conversation;
  queryClient.setQueriesData<InfiniteData<{ items: ApiConversation[] | null }>>(
    { queryKey: chatKeys.conversations },
    (data) =>
      data
        ? {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              items: page.items?.map(patch) ?? page.items,
            })),
          }
        : data,
  );
  queryClient.setQueriesData<ApiConversation>(
    { queryKey: chatKeys.conversationDetails },
    (conversation) => conversation && patch(conversation),
  );
};

// the line under a chat's name: who is typing, else the other student's online status in a direct chat,
// else the member count of a group
export const chatStatusLine = (
  conversation: Pick<ApiConversation, "kind" | "presence" | "memberCount">,
  typingIds: string[],
  names: ReadonlyMap<string, string>,
  t: TFunction,
  locale: string,
) => {
  const [firstTyping] = typingIds;
  if (firstTyping) {
    if (conversation.kind !== "group") return t("chat.typing");
    if (typingIds.length > 1) {
      return t("chat.typingMany", { count: typingIds.length });
    }
    // a member not loaded yet, as in the chat list, which loads none: "typing…" rather than "Student typing…"
    const name = names.get(firstTyping);
    return name ? t("chat.typingName", { name }) : t("chat.typing");
  }
  if (conversation.kind === "group") {
    return t("chat.members", { count: conversation.memberCount ?? 0 });
  }
  const { presence } = conversation;
  if (!presence) return undefined;
  if (presence.online) return t("chat.online");
  // null while hidden or never seen: Telegram's "last seen recently"
  return presence.lastSeenAt
    ? lastSeenText(Date.parse(presence.lastSeenAt), t, locale)
    : t("chat.lastSeenRecently");
};

// as Telegram words it: "last seen at 14:32" today, "yesterday at 14:32", else "12 November" (with
// the year when it is not this one)
export const lastSeenText = (
  seenAt: number,
  t: TFunction,
  locale: string,
  now = Date.now(),
) => {
  const date = new Date(seenAt);
  const today = new Date(now);
  const yesterday = new Date(now);
  yesterday.setDate(today.getDate() - 1);
  const time = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
  if (date.toDateString() === today.toDateString()) {
    return t("chat.lastSeenAt", { time });
  }
  if (date.toDateString() === yesterday.toDateString()) {
    return t("chat.lastSeenYesterday", { time });
  }
  return t("chat.lastSeenOn", {
    date: new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "long",
      year: date.getFullYear() === today.getFullYear() ? undefined : "numeric",
    }).format(date),
  });
};

// TypingDots: one entry per dot; each starts its pulse this many ms after the one before, so they ripple
export const TYPING_DOT_DELAYS = [0, 160, 320];
// TypingDots: a dot fades and grows in, then back, over and over
export const TYPING_DOT_START = { opacity: 0.3, scale: 0.7 };
export const TYPING_DOT_END = { opacity: 1, scale: 1 };
export const TYPING_DOT_DURATION = 480;
