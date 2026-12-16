import type { FeedComment } from "@/@types";
import {
  addFeedComment,
  idempotencyKey,
  patchFeedItem,
  removeFeedComment,
} from "@/utils";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createFeedComment,
  deleteFeedComment,
  getCommentReplies,
  getFeedComments,
  updateFeedComment,
} from "@/api";
import { applyCoinsEarned } from "./useRewards";

export function useFeedComments(id: string) {
  return useInfiniteQuery({
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    queryKey: ["feed", "comments", id],
    queryFn: ({ pageParam }) => getFeedComments(id, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

export function useCommentReplies(id: string, enabled: boolean) {
  return useInfiniteQuery({
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    queryKey: ["feed", "replies", id],
    queryFn: ({ pageParam }) => getCommentReplies(id, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled,
  });
}

export function useUpdateFeedComment() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "comment_update" },
    mutationFn: updateFeedComment,
    onSuccess: (comment) => patchFeedItem(queryClient, comment.id, comment),
  });
}

export function useDeleteFeedComment() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "comment_delete" },
    mutationFn: (comment: FeedComment) => deleteFeedComment(comment.id),
    // in place, not refetched: a refetch would move the comments sent a moment ago from the top
    onSuccess: (_data, comment) => {
      removeFeedComment(queryClient, comment);
      return queryClient.invalidateQueries({
        queryKey: ["feed", "post", comment.postId],
      });
    },
  });
}

export function useCreateComment() {
  const queryClient = useQueryClient();
  const { mutateAsync, variables, isError, isPending } = useMutation({
    mutationKey: ["feed", "create-comment"],
    meta: { analyticsAction: "comment_create" },
    mutationFn: createFeedComment,
    // the field clears once the new comment is in the list; the post's count and rewards refresh behind it
    onSuccess: ({ coinsEarned, ...comment }, { id }) => {
      queryClient
        .invalidateQueries({ queryKey: ["feed", "post", id] })
        .catch(() => undefined);
      // a reply can pay coins and counts toward today's quests; neither needs a request
      applyCoinsEarned(queryClient, coinsEarned).catch(() => undefined);
      addFeedComment(queryClient, comment);
      // the thread itself refetches, oldest first as it reads; a reply to a reply joins its root's thread
      if (comment.parentId)
        return queryClient.invalidateQueries({
          queryKey: ["feed", "replies", comment.parentId],
        });
    },
  });

  function createComment(
    input: Omit<Parameters<typeof createFeedComment>[0], "key">,
  ) {
    const key =
      isError &&
      variables?.id === input.id &&
      variables.content === input.content &&
      variables.replyToCommentId === input.replyToCommentId
        ? variables.key
        : idempotencyKey();
    return mutateAsync({ ...input, key });
  }

  return { createComment, isPending };
}
