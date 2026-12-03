import type {
  ApiChatMessage,
  ChatEventAnswer,
  ChatReactionEmoji,
  SendChatMessageInput,
  UpdateMyChatConversationInput,
} from "@/@types";
import { api } from "./client";

// the rest of chat goes through openapi-react-query hooks (src/hooks/useChat.ts); these run inside
// larger steps: a catch-up through every page, and a send after its photos upload

// one message, e.g. the one a reply from the stream quotes, which the event leaves unavailable
export async function getChatMessage(id: string) {
  const { data } = await api.GET("/chat/messages/{id}", {
    params: { path: { id } },
  });
  return data!;
}

// catch-up mode: everything created or changed after a changeSeq, deleted messages included,
// oldest change first, read through every page
export async function getChatMessageChanges(id: string, changedAfter: number) {
  const changes: ApiChatMessage[] = [];
  let cursor: string | undefined;
  do {
    const { data } = await api.GET("/chat/conversations/{id}/messages", {
      params: {
        path: { id },
        query: { changedAfter: String(changedAfter), cursor, limit: 50 },
      },
    });
    changes.push(...(data!.items ?? []));
    cursor = data!.nextCursor ?? undefined;
  } while (cursor);
  return changes;
}

// a retry with the same key and body returns the stored message instead of sending twice
export async function sendChatMessage(
  id: string,
  body: SendChatMessageInput,
  key: string,
) {
  const { data } = await api.POST("/chat/conversations/{id}/messages", {
    params: { path: { id }, header: { "Idempotency-Key": key } },
    body,
  });

  return data!;
}

// pins or mutes a conversation for the caller only
export async function updateMyChatConversation(
  id: string,
  body: UpdateMyChatConversationInput,
) {
  const { data } = await api.PATCH("/chat/conversations/{id}/me", {
    params: { path: { id } },
    body,
  });

  return data!;
}

// the viewer's whole choice in a poll, replacing an earlier vote; an empty list takes it back
export async function voteChatPoll(messageId: string, optionIds: number[]) {
  const { data } = await api.PUT("/chat/messages/{id}/poll/vote", {
    params: { path: { id: messageId } },
    body: { optionIds },
  });

  return data!;
}

// the viewer's answer to an event, replacing an earlier one; null takes it back
export async function answerChatEvent(
  messageId: string,
  answer: ChatEventAnswer | null,
) {
  const params = { path: { id: messageId } };
  if (answer) {
    await api.PUT("/chat/messages/{id}/rsvp", { params, body: { answer } });
    return;
  }
  await api.DELETE("/chat/messages/{id}/rsvp", { params });
}

// the viewer's reaction to a message, replacing an earlier one; null takes it back
export async function reactToChatMessage(
  messageId: string,
  emoji: ChatReactionEmoji | null,
) {
  const params = { path: { id: messageId } };
  if (emoji) {
    await api.PUT("/chat/messages/{id}/reaction", { params, body: { emoji } });
    return;
  }
  await api.DELETE("/chat/messages/{id}/reaction", { params });
}

// jump mode: the page around a message (it and older ones, then newer ones), newest first; older
// (nextCursor) and newer (newerCursor) pages go by cursor alone, as the API refuses aroundId with one
export async function getChatMessagesAround(
  id: string,
  aroundId: string,
  cursor: string | null,
) {
  const { data } = await api.GET("/chat/conversations/{id}/messages", {
    params: {
      path: { id },
      query: cursor ? { cursor, limit: 50 } : { aroundId, limit: 50 },
    },
  });
  return data!;
}
