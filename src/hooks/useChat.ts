import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useThrottledCallback } from "@tanstack/react-pacer";
import { launchImageLibraryAsync } from "expo-image-picker";
import { setBadgeCountAsync } from "expo-notifications";
import { usePostHog } from "posthog-react-native";
import { useCallback, useEffect, useState } from "react";
import { router } from "expo-router";
import { useChatDraftStore } from "@/store";
import { useTranslation } from "react-i18next";
import { toast } from "sonner-native";
import ExpoQuickLook from "@magrinj/expo-quick-look";
import { useUploadImages } from "./useMedia";
import type {
  ApiChatAttachment,
  ApiChatMessage,
  ApiConversation,
  ChatContentInput,
  ChatSettings,
  ChatEventAnswer,
  ChatReactionEmoji,
  CreateChatGroupInput,
  PickedImage,
  Profile,
  UpdateChatGroupInput,
  UpdateMyChatConversationInput,
} from "@/@types";
import {
  $api,
  ApiRequestError,
  answerChatEvent,
  getChatMessage,
  getChatMessagesAround,
  reactToChatMessage,
  sendChatMessage,
  updateMyChatConversation,
  voteChatPoll,
  uploadChatFile,
  uploadImage,
} from "@/api";
import {
  CHAT_TYPING_INTERVAL,
  DRAFT_CHAT_ID,
  answeredEvent,
  apiErrorKey,
  applyMyChatConversation,
  applyMyChatRead,
  captureAction,
  catchUpChatThread,
  toSearchQuery,
  chatChoiceKeys,
  chatReplyPreview,
  chatKeys,
  findCachedConversation,
  forgetChatConversation,
  idempotencyKey,
  mergeChatMessages,
  pendingChatContent,
  pendingChatMessage,
  pendingChatSender,
  reactedMessage,
  refetchChatConversation,
  refetchChatLists,
  removeChatMessage,
  removeFromLists,
  updateChatMessage,
  votedPoll,
  PERSISTED_QUERY_MAX_AGE,
} from "@/utils";

// mutations and useChatStream mark what changed stale, and what is on screen refetches; the stale
// times only cover a stream that is down. A null cursor is left out of the request, where an
// undefined one would send 0

// newest activity first
// `q` searches on the server; blank (or only short words) shares the cache of the whole list. `kind`
// lists only direct chats or only groups
export const useChatConversations = (
  q?: string,
  kind?: ApiConversation["kind"],
) =>
  $api.useInfiniteQuery(
    "get",
    "/chat/conversations",
    { params: { query: { limit: 20, q: toSearchQuery(q ?? ""), kind } } },
    {
      staleTime: 15_000,
      gcTime: 10 * 60_000,
      initialPageParam: null,
      getNextPageParam: (page) => page.nextCursor,
    },
  );

// who may send you a message request
export const useMyChatSettings = () =>
  $api.useQuery("get", "/chat/settings/me", undefined, {
    staleTime: 5 * 60_000,
    // saved between launches, so it stays in the cache as long as the saved copy is used
    gcTime: PERSISTED_QUERY_MAX_AGE,
  });

export function useUpdateMyChatSettings() {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = $api.useMutation(
    "patch",
    "/chat/settings/me",
    {
      meta: { analyticsAction: "chat_settings_update" },
      onSuccess: (settings) =>
        queryClient.setQueryData(
          $api.queryOptions("get", "/chat/settings/me").queryKey,
          settings,
        ),
    },
  );
  return {
    updateSettings: (settings: ChatSettings) => mutateAsync({ body: settings }),
    isPending,
  };
}

// message requests sent to you, newest first; they stay out of the chat list until you accept or reply
export const useChatRequests = (q?: string) =>
  $api.useInfiniteQuery(
    "get",
    "/chat/requests",
    { params: { query: { limit: 20, q: toSearchQuery(q ?? "") } } },
    {
      staleTime: 15_000,
      gcTime: 10 * 60_000,
      initialPageParam: null,
      getNextPageParam: (page) => page.nextCursor,
    },
  );

// a message request is created together with its first message; a retry of the same failed text
// reuses its key, so it is not sent twice
export function useCreateChatRequest() {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending, isError, variables } = $api.useMutation(
    "post",
    "/chat/requests",
    {
      meta: { analyticsAction: "chat_request_create" },
      onSuccess: ({ id }) => refetchChatConversation(queryClient, id),
    },
  );
  const previousKey = variables?.params?.header?.["Idempotency-Key"];
  return {
    isPending,
    createRequest: (userId: string, body: string) =>
      mutateAsync({
        body: { userId, body },
        params: {
          header: {
            "Idempotency-Key":
              isError &&
              previousKey &&
              variables?.body.userId === userId &&
              variables.body.body === body
                ? previousKey
                : idempotencyKey(),
          },
        },
      }),
  };
}

// the request becomes a normal chat and moves into the list
export function useAcceptChatRequest(id: string) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = $api.useMutation(
    "put",
    "/chat/requests/{id}/acceptance",
    {
      meta: { analyticsAction: "chat_request_accept" },
      onSuccess: () => refetchChatConversation(queryClient, id),
    },
  );
  return {
    accept: () => mutateAsync({ params: { path: { id } } }),
    isPending,
  };
}

// silent: the sender still sees it pending; it leaves your requests with its cache
export function useDeclineChatRequest(id: string) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = $api.useMutation(
    "delete",
    "/chat/requests/{id}",
    {
      meta: { analyticsAction: "chat_request_decline" },
      onSuccess: () => forgetChatConversation(queryClient, id),
    },
  );
  return {
    decline: () => mutateAsync({ params: { path: { id } } }),
    isPending,
  };
}

// the header shows at once from the loaded chat list while the conversation itself loads
export function useChatConversation(id: string, isEnabled = true) {
  const queryClient = useQueryClient();
  return $api.useQuery(
    "get",
    "/chat/conversations/{id}",
    { params: { path: { id } } },
    {
      enabled: isEnabled,
      staleTime: 15_000,
      gcTime: 10 * 60_000,
      placeholderData: () =>
        findCachedConversation(queryClient, (row) => row.id === id),
    },
  );
}

// newest first, as the API pages them
export const useChatMessages = (id: string, isEnabled = true) =>
  $api.useInfiniteQuery(
    "get",
    "/chat/conversations/{id}/messages",
    // the API's maximum, so a scroll loads as much as it can at once
    { params: { path: { id }, query: { limit: 50 } } },
    {
      enabled: isEnabled,
      staleTime: 5_000,
      gcTime: 6 * 60_000,
      initialPageParam: null,
      getNextPageParam: (page) => page.nextCursor,
    },
  );

// sends something other than text: a card for a post, course or notes, a poll, an event or a location.
// The thread and the list catch up on it rather than taking the response (it would move the cursor)
export function useSendChatContent() {
  const queryClient = useQueryClient();
  const { mutate, mutateAsync, isPending } = useMutation({
    meta: { analyticsAction: "chat_content_send" },
    mutationFn: ({
      conversationId,
      content,
      key,
    }: {
      conversationId: string;
      content: ChatContentInput;
      key: string;
    }) => sendChatMessage(conversationId, content, key),
    // a poll or event shows at once, as a text message does; a card waits, as its title comes from
    // the API, and is sent from outside the chat anyway
    onMutate: async ({ conversationId, content, key }) => {
      const pending = pendingChatContent(content);
      if (!pending) return;
      await queryClient.cancelQueries({
        queryKey: chatKeys.messages(conversationId),
      });
      mergeChatMessages(queryClient, conversationId, [
        pendingChatMessage({
          conversationId,
          key,
          text: "",
          photos: [],
          sender: pendingChatSender(
            queryClient.getQueryData<Profile>(["profile", "me"]),
          ),
          content: pending,
        }),
      ]);
    },
    onError: (_error, { conversationId, key }) =>
      removeChatMessage(queryClient, conversationId, `pending:${key}`),
    onSuccess: (_message, { conversationId }) =>
      catchUpChatThread(queryClient, conversationId),
  });
  // each send gets its own idempotency key, shared by the pending message and the request
  type SendVariables = { conversationId: string; content: ChatContentInput };
  return {
    sendContent: (
      variables: SendVariables,
      options?: { onError?: (error: Error) => void },
    ) => mutate({ ...variables, key: idempotencyKey() }, options),
    sendContentAsync: (variables: SendVariables) =>
      mutateAsync({ ...variables, key: idempotencyKey() }),
    isPending,
  };
}

// like a follow: a tap shows the vote at once; taps queue one request each (scope), so the last choice
// wins, and only the last one catches up, which a waiting tap would otherwise flip back
export function useVoteChatPoll(conversationId: string, messageId: string) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [mutationKey] = chatChoiceKeys(messageId);
  return useMutation({
    meta: { analyticsAction: "chat_poll_vote" },
    mutationKey,
    scope: { id: `chat-poll-vote-${messageId}` },
    mutationFn: (optionIds: number[]) => voteChatPoll(messageId, optionIds),
    onMutate: async (optionIds) => {
      await queryClient.cancelQueries({
        queryKey: chatKeys.messages(conversationId),
      });
      updateChatMessage(queryClient, conversationId, messageId, (message) =>
        message.poll
          ? { ...message, poll: votedPoll(message.poll, optionIds) }
          : message,
      );
    },
    onError: (error) => toast.error(t(apiErrorKey(error))),
    onSettled: () =>
      queryClient.isMutating({ mutationKey }) === 1 &&
      catchUpChatThread(queryClient, conversationId, messageId),
  });
}

// the poll's creator closes it; votes are refused from then on
export function useCloseChatPoll(conversationId: string) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = $api.useMutation(
    "post",
    "/chat/messages/{id}/poll/close",
    {
      meta: { analyticsAction: "chat_poll_close" },
      onSuccess: () => catchUpChatThread(queryClient, conversationId),
    },
  );
  return {
    closePoll: (messageId: string) =>
      mutateAsync({ params: { path: { id: messageId } } }),
    isPending,
  };
}

// an answer to an event works like a poll vote: shown at once, queued in one scope, and only the last
// one catches up
export function useAnswerChatEvent(conversationId: string, messageId: string) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [, mutationKey] = chatChoiceKeys(messageId);
  return useMutation({
    meta: { analyticsAction: "chat_event_answer" },
    mutationKey,
    scope: { id: `chat-event-answer-${messageId}` },
    mutationFn: (answer: ChatEventAnswer | null) =>
      answerChatEvent(messageId, answer),
    onMutate: async (answer) => {
      await queryClient.cancelQueries({
        queryKey: chatKeys.messages(conversationId),
      });
      updateChatMessage(queryClient, conversationId, messageId, (message) =>
        message.event
          ? { ...message, event: answeredEvent(message.event, answer) }
          : message,
      );
    },
    onError: (error) => toast.error(t(apiErrorKey(error))),
    onSettled: () =>
      queryClient.isMutating({ mutationKey }) === 1 &&
      catchUpChatThread(queryClient, conversationId, messageId),
  });
}

// a reaction works like a poll vote: shown at once, queued in one scope, and only the last one catches
// up; null takes it back
export function useReactToChatMessage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  // built per message, as useMutation does, so the thread's one handler reacts to any of them while
  // each message keeps its own key and scope: its reactions run in order and it refetches once
  const react = (message: ApiChatMessage, emoji: ChatReactionEmoji | null) => {
    const { id: messageId, conversationId } = message;
    const [, , mutationKey] = chatChoiceKeys(messageId);
    return queryClient
      .getMutationCache()
      .build(queryClient, {
        meta: { analyticsAction: "chat_reaction" },
        mutationKey,
        scope: { id: `chat-reaction-${messageId}` },
        mutationFn: (choice: ChatReactionEmoji | null) =>
          reactToChatMessage(messageId, choice),
        onMutate: async (choice: ChatReactionEmoji | null) => {
          await queryClient.cancelQueries({
            queryKey: chatKeys.messages(conversationId),
          });
          updateChatMessage(queryClient, conversationId, messageId, (item) =>
            reactedMessage(item, choice),
          );
        },
        onError: (error: unknown) => toast.error(t(apiErrorKey(error))),
        onSettled: () =>
          queryClient.isMutating({ mutationKey }) === 1 &&
          catchUpChatThread(queryClient, conversationId, messageId),
      })
      .execute(emoji)
      .catch(() => undefined);
  };
  // a reaction to the message is still on its way, e.g. from the first tap of a double tap on a chip
  const isReacting = (messageId: string) =>
    queryClient.isMutating({ mutationKey: chatChoiceKeys(messageId)[2] }) > 0;
  return { react, isReacting };
}

// the event's creator cancels it; answers are refused from then on
export function useCancelChatEvent(conversationId: string) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = $api.useMutation(
    "post",
    "/chat/messages/{id}/event/cancel",
    {
      meta: { analyticsAction: "chat_event_cancel" },
      onSuccess: () => catchUpChatThread(queryClient, conversationId),
    },
  );
  return {
    cancelEvent: (messageId: string) =>
      mutateAsync({ params: { path: { id: messageId } } }),
    isPending,
  };
}

// the messages matching a search, newest first as the thread reads them; runs only with a query
export const useChatMessageSearch = (id: string, q: string | undefined) =>
  $api.useInfiniteQuery(
    "get",
    "/chat/conversations/{id}/messages/search",
    { params: { path: { id }, query: { q: q ?? "", limit: 30 } } },
    {
      enabled: Boolean(q),
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      // 20 searches a minute; a refused one is not repeated
      retry: false,
      initialPageParam: null,
      getNextPageParam: (page) => page.nextCursor,
    },
  );

// the pages around a search match older than the loaded thread, newest first. Its key sits outside the
// thread's, so a new message or a catch-up never lands in these pages
export const useChatMessagesAround = (
  id: string,
  aroundId: string | undefined,
) =>
  useInfiniteQuery({
    queryKey: chatKeys.around(id, aroundId ?? ""),
    queryFn: ({ pageParam }) => getChatMessagesAround(id, aroundId!, pageParam),
    enabled: Boolean(aroundId),
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    // a match deleted since the search answers 404 at once, not after three retries
    retry: (failureCount, error) =>
      !(error instanceof ApiRequestError && error.status === 404) &&
      failureCount < 3,
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
    getPreviousPageParam: (page) => page.newerCursor,
  });

// unread totals over every conversation, for the chat tab's badge; off where chat is switched off
export const useChatUnread = (isEnabled: boolean) => {
  const query = $api.useQuery("get", "/chat/unread", undefined, {
    enabled: isEnabled,
    staleTime: 15_000,
    gcTime: 10 * 60_000,
  });
  const total = query.data?.totalUnread;
  // the app icon's badge follows the same count: the server's silent push after a read may never arrive
  useEffect(() => {
    if (total !== undefined) void setBadgeCountAsync(total);
  }, [total]);
  return query;
};

// who reacted to a message, latest first; with an emoji, only those who chose it
export const useChatReactions = (id: string, emoji?: ChatReactionEmoji) =>
  $api.useInfiniteQuery(
    "get",
    "/chat/messages/{id}/reactions",
    { params: { path: { id }, query: { emoji, limit: 30 } } },
    {
      enabled: Boolean(id),
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      initialPageParam: null,
      getNextPageParam: (page) => page.nextCursor,
    },
  );

// each option of a public poll with its latest voters, in one request; runs while the sheet shows the options
export const useChatPollVoters = (id: string, isEnabled = true) =>
  $api.useQuery(
    "get",
    "/chat/messages/{id}/poll/voters",
    { params: { path: { id } } },
    {
      enabled: Boolean(id) && isEnabled,
      staleTime: 30_000,
      gcTime: 5 * 60_000,
    },
  );

// who chose one option of a public poll, latest first; runs once an option is picked
export const useChatPollVotes = (id: string, optionId?: number) =>
  $api.useInfiniteQuery(
    "get",
    "/chat/messages/{id}/poll/votes",
    { params: { path: { id }, query: { optionId: optionId ?? 0, limit: 30 } } },
    {
      enabled: Boolean(id && optionId),
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      initialPageParam: null,
      getNextPageParam: (page) => page.nextCursor,
    },
  );

// owner first, 50 a page; the rest load as the members list scrolls
export const useChatMembers = (id: string, isEnabled = true) =>
  $api.useInfiniteQuery(
    "get",
    "/chat/conversations/{id}/members",
    { params: { path: { id }, query: { limit: 50 } } },
    {
      enabled: isEnabled,
      staleTime: 60_000,
      gcTime: 10 * 60_000,
      initialPageParam: null,
      getNextPageParam: (page) => page.nextCursor,
    },
  );

// who the student may put in a group: their connections and mutual follows, found by name on the server;
// with a group's id, its members are left out
export const useChatMemberCandidates = (q?: string, conversationId?: string) =>
  $api.useInfiniteQuery(
    "get",
    "/chat/members/candidates",
    { params: { query: { q, conversationId, limit: 30 } } },
    {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      initialPageParam: null,
      getNextPageParam: (page) => page.nextCursor,
    },
  );

// what read.updated events reported while the app ran: a direct chat's Conversation also carries
// peerLastReadSeq, which a group's lacks; the query never fetches
export const useChatPeerRead = (id: string) =>
  useQuery({
    queryKey: chatKeys.peerRead(id),
    queryFn: () => 0,
    enabled: false,
    staleTime: Infinity,
    gcTime: Infinity,
  });

// tells the others the student is typing, at most every CHAT_TYPING_INTERVAL; nothing is stored, so a
// failed one is left alone. No trailing call: one landing after the message went out would show
// "typing…" under it. No analytics meta, as it fires while typing
export function useSendChatTyping(id: string) {
  const { mutate } = $api.useMutation(
    "post",
    "/chat/conversations/{id}/typing",
  );
  return useThrottledCallback(() => mutate({ params: { path: { id } } }), {
    wait: CHAT_TYPING_INTERVAL,
    trailing: false,
  });
}

// a conversation opens over the Chat tab, not over the screen it was opened from, so Back leads to the
// list and a chat already open is not stacked again. dismissTo("/(tabs)/chat") alone leaves the tab that was open
export const openConversation = (id: string) => {
  if (router.canDismiss()) router.dismissAll();
  router.navigate("/(tabs)/chat");
  router.push({ pathname: "/chat/[id]", params: { id } });
};

// opens the direct conversation with a student, starting it when there is none, toasting a failure.
// One the loaded list already holds opens at once; a new one opens as soon as the API answers, and
// the list catches up after the screen has moved on
export function useOpenDirectChat() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { mutateAsync, isPending, variables } = $api.useMutation(
    "post",
    "/chat/conversations/direct",
    { meta: { analyticsAction: "chat_direct_open" } },
  );
  // isFromProfile: opened from that student's profile, so a draft's header goes back to it
  const openChat = async (userId: string, isFromProfile = false) => {
    // a second tap while the chat is being found would push it twice
    if (isPending) return;
    const cached = findCachedConversation(
      queryClient,
      (row) => row.kind === "direct" && row.peer?.id === userId,
    );
    if (cached) return openConversation(cached.id);
    try {
      const { id } = await mutateAsync({ body: { userId } });
      openConversation(id);
      return refetchChatConversation(queryClient, id);
    } catch (error) {
      // not a Connection and no chat yet: nothing exists until the first message goes out as a request
      if (error instanceof ApiRequestError && error.status === 409) {
        return router.push({
          pathname: "/chat/[id]",
          // no conversation id exists yet; the screen opens as a draft for this student
          params: {
            id: DRAFT_CHAT_ID,
            userId,
            ...(isFromProfile ? { fromProfile: "1" } : {}),
          },
        });
      }
      toast.error(t(apiErrorKey(error)));
    }
  };
  return {
    openChat,
    isPending,
    // the student whose chat is being found, for a spinner on what was tapped
    openingUserId: isPending ? variables?.body.userId : undefined,
  };
}

export function useCreateChatGroup() {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending, isError, variables } = $api.useMutation(
    "post",
    "/chat/conversations/groups",
    {
      meta: { analyticsAction: "chat_group_create" },
      onSuccess: ({ id }) => refetchChatConversation(queryClient, id),
    },
  );
  const previousKey = variables?.params?.header?.["Idempotency-Key"];
  return {
    isPending,
    // a retry of the same failed group reuses its key, so it is not created twice
    createGroup: (body: CreateChatGroupInput) =>
      mutateAsync({
        body,
        params: {
          header: {
            "Idempotency-Key":
              isError &&
              previousKey &&
              JSON.stringify(variables?.body) === JSON.stringify(body)
                ? previousKey
                : idempotencyKey(),
          },
        },
      }),
  };
}

// the read position only moves forward
export function useMarkChatRead(id: string) {
  const queryClient = useQueryClient();
  const { mutate } = $api.useMutation("put", "/chat/conversations/{id}/read", {
    meta: { analyticsAction: "chat_read" },
    // the counts drop at once; the stream's read.updated confirms them, so nothing refetches. A list or
    // badge already on its way (a reconnect refetches them) was asked for before the read and would
    // land over it with the old counts: it is cancelled, then asked for again once the API has the read
    onMutate: async ({ body }) => {
      const listKeys = [chatKeys.conversations, chatKeys.unread];
      const isRefetchCancelled = listKeys.some(
        (queryKey) => queryClient.isFetching({ queryKey }) > 0,
      );
      await Promise.all(
        listKeys.map((queryKey) => queryClient.cancelQueries({ queryKey })),
      );
      if (!applyMyChatRead(queryClient, id, body.seq)) {
        await refetchChatLists(queryClient);
      }
      return { isRefetchCancelled };
    },
    onSuccess: (_data, _variables, { isRefetchCancelled }) =>
      isRefetchCancelled ? refetchChatLists(queryClient) : undefined,
    onError: () => refetchChatLists(queryClient),
  });
  // fire and forget: a failed mark waits for the next message
  const markRead = useCallback(
    (seq: number) => mutate({ params: { path: { id } }, body: { seq } }),
    [mutate, id],
  );
  return { markRead };
}

// only the owner may rename; the system message arrives through the stream
// the owner changes the group's name, description or photo; each change also lands in the thread as a
// system message
export function useUpdateChatGroup(id: string) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = $api.useMutation(
    "patch",
    "/chat/conversations/{id}",
    {
      meta: { analyticsAction: "chat_group_update" },
      onSuccess: () => refetchChatConversation(queryClient, id),
    },
  );
  return {
    update: (body: UpdateChatGroupInput) =>
      mutateAsync({ params: { path: { id } }, body }),
    isPending,
  };
}

// the owner picks a square photo from the library; it uploads, then the group takes it. The new photo
// itself shows the success, a failure says so
export function usePickChatGroupPhoto(id: string) {
  const { t } = useTranslation();
  const {
    mutateAsync: uploadImages,
    isPending: isUploading,
    variables: uploading,
  } = useUploadImages("group_avatar");
  const { update, isPending: isSaving } = useUpdateChatGroup(id);
  // the picker resolves a while after it closes, as it prepares the photos: callers spin meanwhile
  const [isPicking, setIsPicking] = useState(false);
  const pickPhoto = async () => {
    setIsPicking(true);
    const result = await launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    }).finally(() => setIsPicking(false));
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;
    const { uri, mimeType, fileSize } = asset;
    try {
      const [avatarMediaId] = await uploadImages([{ uri, mimeType, fileSize }]);
      await update({ avatarMediaId });
    } catch (error) {
      toast.error(t(apiErrorKey(error)));
    }
  };
  const isPending = isUploading || isSaving;
  // the picked photo shows at once, with a spinner, until the group has the uploaded one
  return {
    pickPhoto,
    isPending: isPicking || isPending,
    pendingUri: isPending ? uploading?.[0]?.uri : undefined,
  };
}

// only the owner removes it; the default avatar shows itself, a failure says so
export function useRemoveChatGroupPhoto(id: string) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = $api.useMutation(
    "delete",
    "/chat/conversations/{id}/avatar",
    {
      meta: { analyticsAction: "chat_group_avatar_remove" },
      onSuccess: () => refetchChatConversation(queryClient, id),
    },
  );
  return {
    removePhoto: () => mutateAsync({ params: { path: { id } } }),
    isPending,
  };
}

// any member may add their own connections; the system messages arrive through the stream
export function useAddChatMembers(id: string) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = $api.useMutation(
    "post",
    "/chat/conversations/{id}/members",
    {
      meta: { analyticsAction: "chat_members_add" },
      onSuccess: () => refetchChatConversation(queryClient, id),
    },
  );
  return {
    addMembers: (userIds: string[]) =>
      mutateAsync({ params: { path: { id } }, body: { userIds } }),
    isPending,
  };
}

// only the owner may remove a member; the system message arrives through the stream
export function useRemoveChatMember(id: string) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending, variables } = $api.useMutation(
    "delete",
    "/chat/conversations/{id}/members/{userId}",
    {
      meta: { analyticsAction: "chat_member_remove" },
      onSuccess: () => refetchChatConversation(queryClient, id),
    },
  );
  return {
    removeMember: (userId: string) =>
      mutateAsync({ params: { path: { id, userId } } }),
    isPending,
    // the member being removed, for a spinner on their row
    removingUserId: isPending ? variables?.params.path.userId : undefined,
  };
}

// pin and mute work like a follow: the row changes at once, taps queue one request each (scope), and
// only the last one refetches the list, which also puts an unpinned row back in its place
export function useUpdateMyChatConversation(id: string) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const mutationKey = ["chat", "conversation-me", id];
  const { mutate } = useMutation({
    meta: { analyticsAction: "chat_conversation_me_update" },
    mutationKey,
    scope: { id: `chat-conversation-me-${id}` },
    mutationFn: (body: UpdateMyChatConversationInput) =>
      updateMyChatConversation(id, body),
    onMutate: async (body) => {
      await queryClient.cancelQueries({ queryKey: chatKeys.conversations });
      applyMyChatConversation(queryClient, id, body);
    },
    onError: (error) => toast.error(t(apiErrorKey(error))),
    onSettled: () =>
      queryClient.isMutating({ mutationKey }) === 1 &&
      queryClient.invalidateQueries({ queryKey: chatKeys.conversations }),
  });
  return { updateMyConversation: mutate };
}

// the group leaves the list with its cached detail, messages and members
export function useLeaveChatGroup(id: string) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = $api.useMutation(
    "delete",
    "/chat/conversations/{id}/members/me",
    {
      meta: { analyticsAction: "chat_leave" },
      onSuccess: () => forgetChatConversation(queryClient, id),
    },
  );
  return {
    leave: () => mutateAsync({ params: { path: { id } } }),
    isPending,
  };
}

// deletes a conversation for the caller, or a direct one for both students (forEveryone). The row
// leaves the list at once; a failed delete refetches the list, which brings it back
export function useDeleteChatConversation() {
  const queryClient = useQueryClient();
  const { mutateAsync } = $api.useMutation(
    "delete",
    "/chat/conversations/{id}",
    {
      meta: { analyticsAction: "chat_delete" },
      onMutate: async ({ params }) => {
        await queryClient.cancelQueries({ queryKey: chatKeys.conversations });
        removeFromLists<ApiConversation>(
          queryClient,
          chatKeys.conversations,
          (conversation) => conversation.id === params.path.id,
        );
      },
      onError: () =>
        queryClient.invalidateQueries({ queryKey: chatKeys.conversations }),
      onSuccess: (_, { params }) =>
        forgetChatConversation(queryClient, params.path.id),
    },
  );
  return {
    deleteChat: ({ id, forEveryone }: { id: string; forEveryone: boolean }) =>
      mutateAsync({
        params: {
          path: { id },
          query: forEveryone ? { forEveryone } : undefined,
        },
      }),
  };
}

// a deleted message stays as an empty tombstone, so positions keep
export function useDeleteChatMessage(conversationId: string) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending, variables } = $api.useMutation(
    "delete",
    "/chat/messages/{id}",
    {
      meta: { analyticsAction: "chat_message_delete" },
      onSuccess: () => refetchChatConversation(queryClient, conversationId),
    },
  );
  return {
    deleteMessage: (messageId: string) =>
      mutateAsync({ params: { path: { id: messageId } } }),
    isPending,
    // the message being deleted, dimmed in the thread
    deletingId: isPending ? variables?.params.path.id : undefined,
  };
}

// the new text of the student's own message; the field keeps it until the API takes it, as a send does,
// and the thread catches up on the change instead of merging the response
export function useEditChatMessage(conversationId: string) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = $api.useMutation(
    "patch",
    "/chat/messages/{id}",
    {
      meta: { analyticsAction: "chat_message_edit" },
      onSuccess: () => catchUpChatThread(queryClient, conversationId),
    },
  );
  return {
    editMessage: (messageId: string, body: string) =>
      mutateAsync({ params: { path: { id: messageId } }, body: { body } }),
    isPending,
  };
}

type SendChatVariables = {
  text: string;
  /** photos and files (a file has a name), in the order picked */
  photos: PickedImage[];
  /** the message this one answers */
  replyTo?: ApiChatMessage;
  key: string;
};

// optimistic: the message shows at once, dimmed, with the picked photos from the device; the stored
// one takes its place (matched by clientId), and a failed one leaves the thread
export function useSendChatMessage(id: string) {
  const queryClient = useQueryClient();
  const posthog = usePostHog();
  const showPendingMessage = ({
    text,
    photos,
    replyTo,
    key,
  }: SendChatVariables) =>
    mergeChatMessages(queryClient, id, [
      pendingChatMessage({
        conversationId: id,
        key,
        text,
        photos,
        replyTo: replyTo && chatReplyPreview(replyTo),
        sender: pendingChatSender(
          queryClient.getQueryData<Profile>(["profile", "me"]),
        ),
      }),
    ]);
  const { mutate, isError, variables } = useMutation({
    meta: { analyticsAction: "chat_message_send" },
    // photos upload one at a time: each is decoded into a bitmap of tens of MB while it is compressed
    mutationFn: async ({ text, photos, replyTo, key }: SendChatVariables) => {
      const timings = { prepareMs: 0, urlMs: 0, putMs: 0, bytes: 0 };
      const attachmentIds: string[] = [];
      for (const photo of photos) {
        const { name } = photo;
        attachmentIds.push(
          await (name
            ? uploadChatFile({ ...photo, name }, timings)
            : uploadImage(photo, "chat", timings)),
        );
      }
      const sentAt = Date.now();
      const message = await sendChatMessage(
        id,
        {
          body: text || undefined,
          attachmentIds: attachmentIds.length ? attachmentIds : undefined,
          replyToId: replyTo?.id,
        },
        key,
      );
      // which step makes a photo send slow (UNI-318): preparing, the upload link, the upload or the send
      if (photos.length) {
        captureAction(posthog, "chat_photo_send_timing", "succeeded", {
          ...timings,
          sendMs: Date.now() - sentAt,
          photos: photos.length,
        });
      }
      return message;
    },
    // every message shows at once, as in Telegram: photos with a spinner while they upload. A refused
    // one (such as a banned word) leaves the thread again and goes back into the field
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: chatKeys.messages(id) });
      showPendingMessage(variables);
    },
    // nothing is lost: the message leaves the thread and goes back into the composer's draft, photos
    // and quote included, beside whatever was typed since
    onError: (_, { text, photos, replyTo, key }) => {
      removeChatMessage(queryClient, id, `pending:${key}`);
      useChatDraftStore.getState().restoreDraft(id, { text, photos, replyTo });
    },
    // the sent message comes with the catch-up, not from this response: merging it first would move
    // the changedAfter cursor past a message someone else sent a moment earlier, which is then skipped.
    // not awaited, so the field clears as the message shows rather than after the catch-up. The message
    // is sent by then: a failed catch-up is not a failed send, and the stream or the next catch-up
    // brings it
    // the stream brings the stored message to the list too; only the thread catches up, in case the
    // stream is between connections
    onSuccess: () => {
      catchUpChatThread(queryClient, id).catch(() => undefined);
    },
  });
  // a text-only resend of a failed message reuses its key, so it is not sent twice; with photos the
  // uploads are new, and the API refuses an old key with another body
  const keyFor = (
    text: string,
    photos: PickedImage[],
    replyTo?: ApiChatMessage,
  ) =>
    isError &&
    variables &&
    photos.length === 0 &&
    variables.photos.length === 0 &&
    variables.text === text &&
    variables.replyTo?.id === replyTo?.id
      ? variables.key
      : idempotencyKey();
  return {
    sendMessage: (
      {
        text,
        photos,
        replyTo,
      }: { text: string; photos: PickedImage[]; replyTo?: ApiChatMessage },
      options?: {
        onSuccess?: () => void;
        onError?: (error: Error) => void;
      },
    ) =>
      mutate(
        { text, photos, replyTo, key: keyFor(text, photos, replyTo) },
        options,
      ),
  };
}

// a chat file downloads before the system preview opens, which takes a while: its row spins until
// then, and further taps wait. An expired link is swapped for a fresh one from the message first
export function useOpenChatFile() {
  const { t } = useTranslation();
  const { mutate, isPending, variables } = useMutation({
    meta: { analyticsAction: "chat_file_open" },
    mutationFn: async ({
      messageId,
      file,
    }: {
      messageId: string;
      file: ApiChatAttachment;
    }) => {
      const url =
        Date.parse(file.expiresAt) > Date.now()
          ? file.url
          : (await getChatMessage(messageId)).attachments?.find(
              ({ mediaId }) => mediaId === file.mediaId,
            )?.url;
      if (!url) {
        throw new ApiRequestError(
          "GET /chat/messages/{id}",
          "the file is no longer in the message",
          "apiState.error",
        );
      }
      await ExpoQuickLook.previewFile({ uri: url, editingMode: "disabled" });
    },
    onError: () => toast.error(t("apiState.error")),
  });
  const openFile = (messageId: string, file: ApiChatAttachment) => {
    if (!isPending) mutate({ messageId, file });
  };
  return {
    openFile,
    openingId: isPending ? variables.file.mediaId : undefined,
  };
}
