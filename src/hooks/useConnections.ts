import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  ConnectionPreferences,
  DiscoverDeck,
  DiscoverFilters,
} from "@/@types";
import {
  actOnCandidate,
  ApiRequestError,
  deleteConnection,
  getConnectionPreferences,
  getConnections,
  getDiscoverCards,
  setStudentBlocked,
  updateConnectionPreferences,
} from "@/api";
import { CANDIDATE_CODES, removeFromLists } from "@/utils";
import { invalidateRewards, refreshBalance, refreshPrices } from "./useRewards";

export function useDiscoverCards(filters: DiscoverFilters, isEnabled = true) {
  return useQuery({
    enabled: isEnabled,
    // a deck has no cursor; each fetch issues new candidate ids, so it is not refetched on focus. An empty one is:
    // new students and those passed days ago can be dealt again
    staleTime: ({ state }) => (state.data?.items?.length ? Infinity : 0),
    gcTime: 10 * 60_000,
    queryKey: ["connections", "discover", filters],
    queryFn: () => getDiscoverCards(filters),
  });
}

export function useActOnCandidate(filters: DiscoverFilters) {
  const queryClient = useQueryClient();
  const queryKey = ["connections", "discover", filters];

  return useMutation({
    mutationKey: ["connections", "act"],
    meta: { analyticsAction: "connection_act" },
    mutationFn: actOnCandidate,
    // the swiped card is gone at once, so the next one swipes while the API answers; a like is counted
    onMutate: ({ id, action }) => {
      const card = queryClient
        .getQueryData<DiscoverDeck>(queryKey)
        ?.items?.find((item) => item.candidateId === id);
      queryClient.setQueryData<DiscoverDeck>(
        queryKey,
        (deck) =>
          deck && {
            ...deck,
            items:
              deck.items?.filter((item) => item.candidateId !== id) ?? null,
            // a superlike takes a like too
            likesRemaining: deck.likesRemaining - (action === "pass" ? 0 : 1),
            superLikesRemaining:
              deck.superLikesRemaining - (action === "superLike" ? 1 : 0),
          },
      );
      return { card };
    },
    onSuccess: (result, { action }) =>
      Promise.all([
        result.matched &&
          queryClient.invalidateQueries({ queryKey: ["connections", "list"] }),
        action === "superLike" && refreshBalance(queryClient),
      ]),
    // a refused action brings the card back on top and its like back; an expired card (404) cannot be
    // acted on again, and the daily limit (429) leaves none of what
    // ran out. A refused superlike may mean a new price
    onError: (error, { action }, context) => {
      const status = error instanceof ApiRequestError ? error.status : 0;
      const card = status === 404 ? undefined : context?.card;
      const isOutOfSuperLikes =
        error instanceof ApiRequestError &&
        error.translationKey === CANDIDATE_CODES.super_like_limit;
      queryClient.setQueryData<DiscoverDeck>(
        queryKey,
        (deck) =>
          deck && {
            ...deck,
            items: card ? [card, ...(deck.items ?? [])] : deck.items,
            likesRemaining:
              status === 429 && !isOutOfSuperLikes
                ? 0
                : deck.likesRemaining + (action === "pass" ? 0 : 1),
            superLikesRemaining: isOutOfSuperLikes
              ? 0
              : deck.superLikesRemaining + (action === "superLike" ? 1 : 0),
          },
      );
      if (action === "superLike") return refreshPrices(queryClient);
    },
    // the last card is gone: the next ones are dealt, once the API has every swipe, so none of them comes back.
    // Not returned: the toast of a match does not wait for them
    onSettled: () => {
      if (
        queryClient.isMutating({ mutationKey: ["connections", "act"] }) === 1 &&
        !queryClient.getQueryData<DiscoverDeck>(queryKey)?.items?.length
      )
        queryClient.invalidateQueries({ queryKey });
    },
  });
}

export function useConnections() {
  return useInfiniteQuery({
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    queryKey: ["connections", "list"],
    queryFn: ({ pageParam }) => getConnections(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

export function useDeleteConnection() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "connection_delete" },
    mutationFn: deleteConnection,
    onSuccess: (_, id) =>
      removeFromLists<{ id: string }>(
        queryClient,
        ["connections", "list"],
        (connection) => connection.id === id,
      ),
  });
}

export function useConnectionPreferences() {
  return useQuery({
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    queryKey: ["connections", "me"],
    queryFn: getConnectionPreferences,
  });
}

export function useUpdateConnectionPreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "connection_preferences_update" },
    mutationFn: updateConnectionPreferences,
    onSuccess: (preferences) => {
      queryClient.setQueryData<ConnectionPreferences>(
        ["connections", "me"],
        preferences,
      );
      // the decks depend on which modes the student is open to; the first birth date pays coins
      return Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["connections", "discover"],
        }),
        invalidateRewards(queryClient),
      ]);
    },
  });
}

export function useBlockStudent() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "student_block" },
    mutationFn: (id: string) => setStudentBlocked({ id, blocked: true }),
    // a block hides both students from each other everywhere
    onSuccess: () =>
      Promise.all(
        [
          ["connections"],
          ["profiles"],
          ["feed"],
          ["get", "/meetups"],
          ["get", "/meetups/{id}"],
        ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      ),
  });
}
