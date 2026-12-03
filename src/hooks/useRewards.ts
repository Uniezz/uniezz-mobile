import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import {
  getMyChallenges,
  getMyCoinGrants,
  getMyDailyQuests,
  getMyInviteCode,
  redeemInvite,
} from "@/api";
import type { Profile } from "@/@types";

export function useMyInviteCode() {
  return useQuery({
    staleTime: 10 * 60_000,
    gcTime: 60 * 60_000,
    queryKey: ["rewards", "inviteCode"],
    queryFn: getMyInviteCode,
  });
}

export function useMyDailyQuests() {
  return useQuery({
    staleTime: 30_000,
    gcTime: 10 * 60_000,
    queryKey: ["rewards", "quests"],
    queryFn: getMyDailyQuests,
  });
}

// shortcut: only the first page; switch to useInfiniteQuery once there are more running challenges than a page holds
export function useMyChallenges() {
  return useQuery({
    staleTime: 30_000,
    gcTime: 10 * 60_000,
    queryKey: ["rewards", "challenges"],
    queryFn: getMyChallenges,
  });
}

export function useMyCoinGrants() {
  return useInfiniteQuery({
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    queryKey: ["rewards", "grants"],
    queryFn: ({ pageParam }) => getMyCoinGrants(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

// for mutations that can pay coins: the quests, the history and the balance on the profile change
// an action that may pay coins, settled without a request: what it paid adds to the cached balance, which
// every tab's header shows, and quests and history only go stale, so they refetch once their screen opens
export const applyCoinsEarned = (
  queryClient: QueryClient,
  coinsEarned: number,
) => {
  if (coinsEarned > 0) {
    queryClient.setQueryData<Profile>(
      ["profile", "me"],
      (profile) =>
        profile && { ...profile, coins: profile.coins + coinsEarned },
    );
  }
  return queryClient.invalidateQueries({
    queryKey: ["rewards"],
    refetchType: "none",
  });
};

export const invalidateRewards = (queryClient: QueryClient) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: ["rewards"] }),
    queryClient.invalidateQueries({ queryKey: ["profile", "me"] }),
  ]);

// the provider's coin toast shows what it paid; the balance and history change with it
export function useRedeemInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "invite_redeem" },
    mutationFn: redeemInvite,
    onSuccess: () => invalidateRewards(queryClient),
  });
}
