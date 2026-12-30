import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type {
  ApiChatMessage,
  ApiChatUnread,
  ApiConversation,
  UpdateMyChatConversationInput,
} from "@/@types";
import { $api } from "@/api/client";
import { getChatMessage } from "@/api/chat";
import {
  chatKeys,
  chatReplyPreview,
  findCachedConversation,
  findChatMessage,
  mergeChatMessages,
  updateChatMessage,
  withViewerState,
} from "./chat";

type ConversationPages = InfiniteData<{
  items: ApiConversation[] | null;
  nextCursor: string | null;
}>;

// changes one conversation in the list and in its own cached detail; with toTop, its row moves to the
// top of the list, as a new message does
const patchConversation = (
  queryClient: QueryClient,
  id: string,
  patch: (conversation: ApiConversation) => ApiConversation,
  toTop = false,
) => {
  queryClient.setQueriesData<ConversationPages>(
    { queryKey: chatKeys.conversations },
    (data) => {
      if (!data) return data;
      const row = data.pages
        .flatMap((page) => page.items ?? [])
        .find((conversation) => conversation.id === id);
      if (!row) return data;
      const patched = patch(row);
      return {
        ...data,
        pages: data.pages.map((page, index) => {
          const items = page.items ?? [];
          if (!toTop) {
            return {
              ...page,
              items: items.map((item) => (item.id === id ? patched : item)),
            };
          }
          const rest = items.filter((item) => item.id !== id);
          if (index !== 0) return { ...page, items: rest };
          // pinned chats stay above the rest, as the server lists them
          const at = patched.pinned
            ? 0
            : rest.filter((item) => item.pinned).length;
          return {
            ...page,
            items: [...rest.slice(0, at), patched, ...rest.slice(at)],
          };
        }),
      };
    },
  );
  queryClient.setQueryData<ApiConversation>(
    chatKeys.conversation(id),
    (conversation) => conversation && patch(conversation),
  );
};

// the chat tab's badge: unread messages, and conversations with any
const patchChatUnread = (
  queryClient: QueryClient,
  messages: number,
  conversations: number,
) =>
  queryClient.setQueryData<ApiChatUnread>(
    chatKeys.unread,
    (unread) =>
      unread && {
        totalUnread: Math.max(0, unread.totalUnread + messages),
        unreadConversations: Math.max(
          0,
          unread.unreadConversations + conversations,
        ),
      },
  );

export const applyChatMessageEvent = (
  queryClient: QueryClient,
  conversationId: string,
  changeSeq: number,
  message: ApiChatMessage,
  isNew: boolean,
  myId: string | undefined,
) => {
  mergeChatMessages(queryClient, conversationId, [message], undefined, true);
  const listed = findCachedConversation(
    queryClient,
    ({ id }) => id === conversationId,
  );
  if (!listed) return false;
  // a deleted last message: the list shows the one before it, which only the server knows
  if (message.deletedAt && listed.lastMessage?.id === message.id) {
    refreshChatConversation(queryClient, conversationId).catch(() =>
      refetchChatLists(queryClient),
    );
  }
  if (!isNew) {
    patchConversation(queryClient, conversationId, (conversation) => ({
      ...conversation,
      changeSeq: Math.max(conversation.changeSeq, changeSeq),
      lastMessage:
        conversation.lastMessage?.id === message.id
          ? withViewerState(message, conversation.lastMessage)
          : conversation.lastMessage,
    }));
    return true;
  }
  const isMine = message.sender.id === myId;
  // the server counts every message from someone else, but no system line, as unread; a list fetched
  // after the message was sent already holds it (its lastSeq reached it), so it is not counted twice
  const isUnread =
    !isMine && message.kind !== "system" && message.seq > listed.lastSeq;
  patchConversation(
    queryClient,
    conversationId,
    (conversation) => ({
      ...conversation,
      changeSeq: Math.max(conversation.changeSeq, changeSeq),
      lastSeq: Math.max(conversation.lastSeq, message.seq),
      lastMessage: message,
      // an answer accepts a message request: yours to theirs, or theirs to yours
      status:
        conversation.status === "pending" && conversation.incoming === isMine
          ? "approved"
          : conversation.status,
      // your own message means you have read everything up to it
      lastReadSeq: isMine
        ? Math.max(conversation.lastReadSeq, message.seq)
        : conversation.lastReadSeq,
      unreadCount: isMine ? 0 : conversation.unreadCount + (isUnread ? 1 : 0),
    }),
    true,
  );
  if (isUnread) patchChatUnread(queryClient, 1, listed.unreadCount ? 0 : 1);
  else if (isMine && listed.unreadCount) {
    patchChatUnread(queryClient, -listed.unreadCount, -1);
  }
  return true;
};

// a stream event sends a reply's quote as unavailable, as the API resolves it per viewer: the quote is
// filled from the answered message, found in the loaded thread or fetched once. An answered message
// that is gone or hidden stays unavailable
export const fillChatReplyPreview = async (
  queryClient: QueryClient,
  conversationId: string,
  message: ApiChatMessage,
) => {
  const replyTo = message.replyTo;
  if (!replyTo || replyTo.available) return;
  const answered =
    findChatMessage(queryClient, conversationId, replyTo.id) ??
    (await getChatMessage(replyTo.id).catch(() => undefined));
  if (!answered) return;
  updateChatMessage(queryClient, conversationId, message.id, (current) =>
    current.replyTo?.available
      ? current
      : { ...current, replyTo: chatReplyPreview(answered) },
  );
};

// a stream event sends a new message's shared card as unavailable, as the API resolves it per viewer:
// the message is fetched once for its card, for the thread and the chat list's preview
export const fillChatCard = async (
  queryClient: QueryClient,
  conversationId: string,
  message: ApiChatMessage,
) => {
  if (!message.card || message.card.available) return;
  const card = (await getChatMessage(message.id).catch(() => undefined))?.card;
  if (!card?.available) return;
  updateChatMessage(queryClient, conversationId, message.id, (current) => ({
    ...current,
    card,
  }));
  patchConversation(queryClient, conversationId, (conversation) =>
    conversation.lastMessage?.id === message.id
      ? { ...conversation, lastMessage: { ...conversation.lastMessage, card } }
      : conversation,
  );
};

export const applyMyChatRead = (
  queryClient: QueryClient,
  conversationId: string,
  lastReadSeq: number,
  unreadCount = 0,
) => {
  const listed = findCachedConversation(
    queryClient,
    ({ id }) => id === conversationId,
  );
  if (!listed) return false;
  patchConversation(queryClient, conversationId, (conversation) => ({
    ...conversation,
    lastReadSeq: Math.max(conversation.lastReadSeq, lastReadSeq),
    unreadCount,
  }));
  patchChatUnread(
    queryClient,
    unreadCount - listed.unreadCount,
    (unreadCount ? 1 : 0) - (listed.unreadCount ? 1 : 0),
  );
  return true;
};

// the caller's pin or mute shows at once; a pinned row moves to the top, an unpinned one stays until
// the list refetches into the server's order
export const applyMyChatConversation = (
  queryClient: QueryClient,
  id: string,
  { muted, mutedUntil, pinned }: UpdateMyChatConversationInput,
) =>
  patchConversation(
    queryClient,
    id,
    (conversation) => ({
      ...conversation,
      pinned: pinned ?? conversation.pinned,
      muted: muted ?? conversation.muted,
      mutedUntil:
        muted === undefined ? conversation.mutedUntil : (mutedUntil ?? null),
    }),
    pinned === true,
  );

export const refreshChatConversation = async (
  queryClient: QueryClient,
  id: string,
) => {
  const fresh = await queryClient.fetchQuery({
    ...$api.queryOptions("get", "/chat/conversations/{id}", {
      params: { path: { id } },
    }),
    staleTime: 0,
  });
  if (!findCachedConversation(queryClient, (listed) => listed.id === id))
    return false;
  patchConversation(queryClient, id, () => fresh);
  return true;
};

export const refetchChatLists = (queryClient: QueryClient) =>
  Promise.all(
    [chatKeys.conversations, chatKeys.unread].map((queryKey) =>
      queryClient.invalidateQueries({ queryKey }, { cancelRefetch: false }),
    ),
  );
