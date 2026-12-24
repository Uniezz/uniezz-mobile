import { useTranslation } from "react-i18next";
import { toast } from "sonner-native";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  $api,
  deleteFeedPost,
  getFeaturedFeedPosts,
  getFeedPost,
  getFeedPosts,
  getLikedFeedPosts,
  getSavedFeedPosts,
  setFeedLike,
  setFeedSave,
  updateFeedPost,
} from "@/api";
import type { FeedFilters, FeedPostsPageParam } from "@/@types";
import { findCachedPost, patchFeedItem, removeFromLists } from "@/utils";
import { applyCoinsEarned } from "./useRewards";

export function useUpdateFeedPost() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "post_update" },
    mutationFn: updateFeedPost,
    // the post's detail and every list holding it
    onSuccess: (post) => patchFeedItem(queryClient, post.id, post),
  });
}

export function useDeleteFeedPost() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "post_delete" },
    mutationFn: deleteFeedPost,
    onSuccess: (_, id) => {
      queryClient.removeQueries({
        queryKey: ["feed", "post", id],
        exact: true,
      });
      for (const list of ["posts", "featured", "liked", "saved"]) {
        removeFromLists<{ id: string }>(
          queryClient,
          ["feed", list],
          (post) => post.id === id,
        );
      }
    },
  });
}

// like a follow: a tap flips the heart and count at once, the button stays enabled, and taps queue one
// request each (scope), so the last tap wins. Only the last one settles the cache from the server
export function useFeedLike(id: string) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const mutationKey = ["feed", "like", id];
  const isLast = () => queryClient.isMutating({ mutationKey }) === 1;
  return useMutation({
    meta: { analyticsAction: "post_like_set" },
    mutationKey,
    scope: { id: `feed-like-${id}` },
    // likesCount is the count before the tap, for the optimistic patch and its rollback
    mutationFn: ({
      likesCount: _,
      ...like
    }: {
      liked: boolean;
      likesCount: number;
      kind: "post" | "comment";
    }) => setFeedLike({ id, ...like }),
    // a feed refetch already on its way would land the heart as it was before the tap
    onMutate: async ({ liked, likesCount }) => {
      await queryClient.cancelQueries({ queryKey: ["feed"] });
      patchFeedItem(queryClient, id, {
        likedByMe: liked,
        likesCount: likesCount + (liked ? 1 : -1),
      });
    },
    onError: (_, { liked, likesCount }) => {
      toast.error(t("apiState.error"));
      if (isLast()) {
        patchFeedItem(queryClient, id, { likedByMe: !liked, likesCount });
      }
    },
    onSuccess: (result, { kind }) => {
      // a refetch or the server's state while more taps wait would flip the heart back
      if (!isLast()) return;
      patchFeedItem(queryClient, id, {
        likedByMe: result.liked,
        likesCount: result.likesCount,
      });
      // a like can pay coins (only a post's like says how many) and counts toward today's quests; no
      // request for either. Featured ranking follows this week's post likes: it refreshes on its next show
      return Promise.all([
        applyCoinsEarned(
          queryClient,
          "coinsEarned" in result && typeof result.coinsEarned === "number"
            ? result.coinsEarned
            : 0,
        ),
        kind === "post" &&
          queryClient.invalidateQueries({
            queryKey: ["feed", "featured"],
            refetchType: "none",
          }),
      ]);
    },
  });
}

// works like a like: flips at once, stays enabled, queues taps, and the last one settles the cache
export function useFeedSave(id: string) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const mutationKey = ["feed", "save", id];
  const isLast = () => queryClient.isMutating({ mutationKey }) === 1;
  return useMutation({
    meta: { analyticsAction: "post_save_set" },
    mutationKey,
    scope: { id: `feed-save-${id}` },
    mutationFn: (saved: boolean) => setFeedSave({ id, saved }),
    onMutate: async (saved) => {
      await queryClient.cancelQueries({ queryKey: ["feed"] });
      patchFeedItem(queryClient, id, { savedByMe: saved });
    },
    onError: (_, saved) => {
      toast.error(t("apiState.error"));
      if (isLast()) patchFeedItem(queryClient, id, { savedByMe: !saved });
    },
    onSuccess: ({ saved }) => {
      if (!isLast()) return;
      patchFeedItem(queryClient, id, { savedByMe: saved });
      // The saved list gains or loses this post.
      return queryClient.invalidateQueries({ queryKey: ["feed", "saved"] });
    },
  });
}

// who liked a post, latest first; always asked again, so a like given a moment ago is in it
export const useFeedPostLikes = (id: string) =>
  $api.useInfiniteQuery(
    "get",
    "/feed/posts/{id}/likes",
    { params: { path: { id }, query: { limit: 30 } } },
    {
      staleTime: 0,
      gcTime: 5 * 60_000,
      initialPageParam: null,
      getNextPageParam: (page) => page.nextCursor,
    },
  );

export function useFeedPosts(
  filters: FeedFilters = {},
  { enabled = true, maxPages }: { enabled?: boolean; maxPages?: number } = {},
) {
  return useInfiniteQuery({
    enabled,
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    queryKey: ["feed", "posts", filters],
    queryFn: ({ pageParam }) => getFeedPosts(filters, pageParam),
    // Keeps the current posts on screen while a filter change loads, instead of a skeleton flash.
    placeholderData: keepPreviousData,
    initialPageParam: {} as FeedPostsPageParam,
    getNextPageParam: (page): FeedPostsPageParam | undefined =>
      page.nextCursor ? { cursor: page.nextCursor } : undefined,
    getPreviousPageParam: (page): FeedPostsPageParam | undefined =>
      page.previousCursor ? { beforeCursor: page.previousCursor } : undefined,
    maxPages,
  });
}

export function useFeaturedFeedPosts() {
  return useQuery({
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    queryKey: ["feed", "featured"],
    queryFn: getFeaturedFeedPosts,
  });
}

// `enabled: false` skips it, e.g. to prefetch a neighbour only once its id is known
export function useFeedPost(id: string, enabled = true) {
  const queryClient = useQueryClient();
  return useQuery({
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    queryKey: ["feed", "post", id],
    queryFn: () => getFeedPost(id),
    // opened from a list, the post shows at once while its own request runs
    placeholderData: () => findCachedPost(queryClient, id),
    enabled,
  });
}

export function useLikedFeedPosts() {
  return useInfiniteQuery({
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    queryKey: ["feed", "liked"],
    queryFn: ({ pageParam }) => getLikedFeedPosts(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

export function useSavedFeedPosts() {
  return useInfiniteQuery({
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    queryKey: ["feed", "saved"],
    queryFn: ({ pageParam }) => getSavedFeedPosts(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}
