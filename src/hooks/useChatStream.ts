import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState } from "react-native";
import EventSource from "react-native-sse";
import type { ChatStreamEvent, Profile } from "@/@types";
import { API_BASE_URL } from "@/api";
import { useSession } from "@/contexts";
import { useChatTypingStore } from "@/store";
import {
  applyChatMessageEvent,
  fillChatCard,
  fillChatReplyPreview,
  applyMyChatRead,
  catchUpChatThread,
  chatKeys,
  forgetChatConversation,
  patchChatPresence,
  refetchChatLists,
  refreshChatConversation,
  updateChatMessage,
} from "@/utils";

type ChatEventName = ChatStreamEvent["event"];

// the conversation id inside a messages query key: [method, path, { params: { path: { id } } }]
const chatThreadId = (queryKey: readonly unknown[]) =>
  String(
    (queryKey[2] as { params?: { path?: { id?: string } } } | undefined)?.params
      ?.path?.id,
  );

const CHAT_EVENTS: ChatEventName[] = [
  "ready",
  "message.created",
  "message.updated",
  "conversation.updated",
  "conversation.removed",
  "group.joined",
  "read.updated",
  "location.updated",
  "typing",
  "presence.updated",
  "reconnect",
  "auth_expired",
];

// keeps GET /chat/stream open while the app is in the foreground and marks what an event changed stale,
// so what is on screen refetches; react-native-sse parses the frames and reconnects on its own after a drop.
// shortcut: events refetch instead of writing their data into the cache; patch the cache if the requests cost too much
export function useChatStream(isEnabled: boolean) {
  const queryClient = useQueryClient();
  const { session } = useSession();
  const token = session?.token;

  useEffect(() => {
    if (!isEnabled || !token) return;
    const source = new EventSource<ChatEventName>(
      `${API_BASE_URL}/chat/stream`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;

    const myId = () => queryClient.getQueryData<Profile>(["profile", "me"])?.id;
    const handleEvent = (event: ChatStreamEvent) => {
      switch (event.event) {
        // the stream is no delivery guarantee: every (re)connect catches up. Loaded threads ask only
        // for what changed (changedAfter); the other chat queries go stale and what is on screen refetches
        case "ready": {
          const messagesPath = chatKeys.messages("")[1];
          // a request already on its way is fresh enough; cancelling it only to start it again was half
          // of the aborted requests the API logged
          queryClient.invalidateQueries(
            {
              predicate: ({ queryKey }) =>
                String(queryKey[1]).startsWith("/chat/") &&
                queryKey[1] !== messagesPath,
            },
            { cancelRefetch: false },
          );
          const threadIds = queryClient
            .getQueryCache()
            .findAll({ queryKey: ["get", messagesPath] })
            .map(({ queryKey }) => chatThreadId(queryKey));
          return Promise.all(
            [...new Set(threadIds)].map((id) =>
              catchUpChatThread(queryClient, id),
            ),
          );
        }
        // a message comes whole: the thread, the list and the badge change in place, with no request.
        // Only a conversation the list does not hold yet (a new chat or a request) refetches the lists.
        // A sent message also ends its sender's typing at once
        case "message.created":
        case "message.updated": {
          const { conversationId, changeSeq, message } = event.data;
          const isNew = event.event === "message.created";
          if (isNew && message.sender.id) {
            useChatTypingStore
              .getState()
              .clearTyping(conversationId, message.sender.id);
          }
          const isListed = applyChatMessageEvent(
            queryClient,
            conversationId,
            changeSeq,
            message,
            isNew,
            myId(),
          );
          // a reply's quote and a shared card come unavailable: filled once the message is in the thread
          if (isNew) {
            fillChatReplyPreview(queryClient, conversationId, message);
            fillChatCard(queryClient, conversationId, message);
          }
          return isListed || refetchChatLists(queryClient);
        }
        // a name, the members or a request's status: one request for the conversation itself
        case "conversation.updated": {
          const { conversationId } = event.data;
          queryClient.invalidateQueries(
            { queryKey: chatKeys.members(conversationId) },
            { cancelRefetch: false },
          );
          return refreshChatConversation(queryClient, conversationId)
            .then((isListed) =>
              isListed ? undefined : refetchChatLists(queryClient),
            )
            .catch(() => refetchChatLists(queryClient));
        }
        // the other student read the chat: kept for the "Read" mark, it changes nothing else
        case "read.updated": {
          const { conversationId, userId, lastReadSeq, unreadCount } =
            event.data;
          // you read it, here or on another device: the unread counts drop in place
          if (userId === myId()) {
            return (
              applyMyChatRead(
                queryClient,
                conversationId,
                lastReadSeq,
                unreadCount,
              ) || refetchChatLists(queryClient)
            );
          }
          return queryClient.setQueryData<number>(
            chatKeys.peerRead(conversationId),
            (current) => Math.max(current ?? 0, lastReadSeq),
          );
        }
        // a live position is patched in place: it changes no changeSeq, so a catch-up would miss it
        case "location.updated": {
          const { conversationId, messageId, lat, lng, ...live } = event.data;
          return updateChatMessage(
            queryClient,
            conversationId,
            messageId,
            (message) =>
              message.location?.live
                ? {
                    ...message,
                    location: {
                      ...message.location,
                      lat,
                      lng,
                      live: { ...message.location.live, ...live },
                    },
                  }
                : message,
          );
        }
        case "conversation.removed":
          return forgetChatConversation(queryClient, event.data.conversationId);
        // a group the list does not hold yet
        case "group.joined":
          return refetchChatLists(queryClient);
        case "typing":
          return useChatTypingStore
            .getState()
            .setTyping(event.data.conversationId, event.data.userId);
        case "presence.updated": {
          const { userId, online, lastSeenAt } = event.data;
          return patchChatPresence(queryClient, userId, {
            online,
            lastSeenAt: lastSeenAt ?? null,
          });
        }
        // the server is restarting and says when to come back
        case "reconnect":
          source.close();
          reconnectTimer = setTimeout(() => source.open(), event.data.afterMs);
          return;
        // the session ended: stop, and let the next API call's 401 sign the student out
        case "auth_expired":
          source.close();
          return queryClient.invalidateQueries({ queryKey: chatKeys.unread });
      }
    };

    for (const name of CHAT_EVENTS) {
      source.addEventListener(name, ({ data }) => {
        try {
          handleEvent({
            event: name,
            data: data ? JSON.parse(data) : {},
          } as ChatStreamEvent);
        } catch {
          // a frame with broken JSON is dropped; the catch-up after the next reconnect covers it
        }
      });
    }
    // a rejected token stays rejected, so polling again would only hammer the API
    source.addEventListener("error", (event) => {
      if ("xhrStatus" in event && event.xhrStatus === 401) source.close();
    });

    // a stream in the background only drains the battery and counts toward the 5-stream limit
    let isPaused = AppState.currentState !== "active";
    if (isPaused) source.close();
    const subscription = AppState.addEventListener("change", (state) => {
      const isActive = state === "active";
      if (isActive === !isPaused) return;
      isPaused = !isActive;
      clearTimeout(reconnectTimer);
      if (isActive) source.open();
      else source.close();
    });

    return () => {
      clearTimeout(reconnectTimer);
      subscription.remove();
      source.removeAllEventListeners();
      source.close();
    };
  }, [isEnabled, token, queryClient]);
}
