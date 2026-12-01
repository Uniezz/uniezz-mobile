import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { TFunction } from "i18next";
import type { ApiConversation, ApiPresence } from "@/@types";
import { chatKeys, chatTime } from "./chat";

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
    return t("chat.typingName", {
      name: names.get(firstTyping) ?? t("apiState.student"),
    });
  }
  if (conversation.kind === "group") {
    return t("chat.members", { count: conversation.memberCount ?? 0 });
  }
  const { presence } = conversation;
  if (!presence) return undefined;
  if (presence.online) return t("chat.online");
  // null while hidden or never seen: Telegram's "last seen recently"
  return presence.lastSeenAt
    ? t("chat.lastSeen", {
        time: chatTime(Date.parse(presence.lastSeenAt), locale),
      })
    : t("chat.lastSeenRecently");
};
