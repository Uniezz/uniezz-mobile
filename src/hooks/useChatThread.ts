import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ApiRequestError } from "@/api";
import { isInChatAround, toSearchQuery, trimChatThread } from "@/utils";
import {
  useChatMessageSearch,
  useChatConversation,
  useChatMessages,
  useChatMessagesAround,
} from "./useChat";

// a search in one chat: the matches, newest first, and the one shown. The arrows wrap around, as in
// Telegram: past the oldest match comes the newest again. `jump` counts every shown match, so the
// thread scrolls to it once, even when it stays the same
export const useChatThreadSearch = (id: string) => {
  const [query, setQuery] = useState<string>();
  const [matchIndex, setMatchIndex] = useState(0);
  const [jump, setJump] = useState(0);
  const {
    data,
    error: searchError,
    isFetching: isSearchFetching,
    fetchNextPage,
    hasNextPage: hasOlderMatches,
  } = useChatMessageSearch(id, query);
  const matches = data?.pages.flatMap((page) => page.items ?? []) ?? [];

  const showMatch = (index: number) => {
    setMatchIndex(index);
    setJump((value) => value + 1);
  };
  const search = (text: string) => {
    setQuery(toSearchQuery(text));
    showMatch(0);
  };
  const clearSearch = () => {
    setQuery(undefined);
    setMatchIndex(0);
  };
  const showOlderMatch = async () => {
    if (matchIndex + 1 < matches.length) return showMatch(matchIndex + 1);
    if (!hasOlderMatches) return showMatch(0);
    const { data: next } = await fetchNextPage();
    if (next?.pages.at(-1)?.items?.length) showMatch(matchIndex + 1);
  };
  const showNewerMatch = () =>
    showMatch(
      matchIndex > 0 ? matchIndex - 1 : Math.max(0, matches.length - 1),
    );

  return {
    query,
    matchIndex,
    matchCount: matches.length,
    matchId: query ? matches[matchIndex]?.id : undefined,
    jump,
    hasOlderMatches,
    isSearchFetching,
    searchError,
    search,
    clearSearch,
    showOlderMatch,
    showNewerMatch,
  };
};

// the thread's messages, newest first, as the API pages them and the inverted thread reads them. A
// match older than the loaded thread opens the pages around it instead; those stay while the next
// match is in them too, so the thread only scrolls
export const useChatThreadMessages = (
  id: string,
  matchId: string | undefined,
  isEnabled: boolean,
) => {
  const queryClient = useQueryClient();
  const live = useChatMessages(id, isEnabled);
  // runs once the screen unmounts, after the back animation, so it never holds up navigation
  useEffect(
    () => () => {
      trimChatThread(queryClient, id);
      queryClient.removeQueries({
        queryKey: ["chat", "around", id],
        exact: false,
      });
    },
    [queryClient, id],
  );
  const liveMessages =
    live.data?.pages.flatMap((page) => page.items ?? []) ?? [];
  const [previousAroundId, setPreviousAroundId] = useState<string>();
  const aroundId =
    !matchId || liveMessages.some((message) => message.id === matchId)
      ? undefined
      : previousAroundId &&
          isInChatAround(queryClient, id, previousAroundId, matchId)
        ? previousAroundId
        : matchId;
  if (aroundId !== previousAroundId) setPreviousAroundId(aroundId);
  const around = useChatMessagesAround(id, aroundId);
  // a match deleted since the search: the thread stays whole
  const isMatchDeleted =
    around.error instanceof ApiRequestError && around.error.status === 404;
  const isAroundMatch = Boolean(aroundId) && !isMatchDeleted;
  const thread = isAroundMatch ? around : live;
  // messages the student deleted for themselves on another device, while this one was away, can still
  // sit in the cache: the catch-up asks only for changes, so they are dropped here. So is a deleted message:
  // the history leaves it out, and the tombstone a catch-up or the stream brings only takes it away
  const { data: conversation } = useChatConversation(id, isEnabled);
  const clearedSeq = conversation?.clearedSeq ?? 0;
  const messages = (
    isAroundMatch
      ? (around.data?.pages.flatMap((page) => page.items ?? []) ?? [])
      : liveMessages
  ).filter(({ seq, deletedAt }) => seq > clearedSeq && !deletedAt);

  // the inverted thread's end is its top, where older pages load
  const loadOlder = () => {
    if (thread.hasNextPage && !thread.isFetchingNextPage)
      return thread.fetchNextPage();
  };
  // around a match, its start is the bottom, where newer pages load
  const loadNewer = () => {
    if (around.hasPreviousPage && !around.isFetchingPreviousPage)
      return around.fetchPreviousPage();
  };

  return {
    messages,
    isPending: thread.isPending,
    isAroundMatch,
    isMatchDeleted,
    aroundError: isAroundMatch ? around.error : null,
    refetchAround: around.refetch,
    isFetchingOlder: thread.isFetchingNextPage,
    isFetchingNewer: around.isFetchingPreviousPage,
    loadOlder,
    loadNewer,
    matchIndexInThread: matchId
      ? messages.findIndex((message) => message.id === matchId)
      : -1,
  };
};
