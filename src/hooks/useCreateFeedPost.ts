import { idempotencyKey } from "@/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFeedPost } from "@/api";
import type { CreatePostInput } from "@/@types";
import { applyCoinsEarned } from "./useRewards";

export function useCreateFeedPost() {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending, isError, variables } = useMutation({
    mutationKey: ["feed", "create-post"],
    meta: { analyticsAction: "post_create" },
    mutationFn: ({ body, key }: { body: CreatePostInput; key: string }) =>
      createFeedPost(body, key),
    onSuccess: (post) => {
      queryClient.setQueryData(["feed", "post", post.id], post);
      // the lists it can join refetch where they show; other posts, comments and likes stay as they are.
      // A post can pay coins and counts toward today's quests, which needs no request
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ["feed", "posts"] }),
        queryClient.invalidateQueries({ queryKey: ["feed", "featured"] }),
        applyCoinsEarned(queryClient, post.coinsEarned),
      ]);
    },
  });
  return {
    isPending,
    createPost: (body: CreatePostInput) =>
      mutateAsync({
        body,
        key:
          isError &&
          variables &&
          JSON.stringify(variables.body) === JSON.stringify(body)
            ? variables.key
            : idempotencyKey(),
      }),
  };
}
