import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import {
  buyShopItem,
  getCoinRates,
  getMyChallenges,
  getMyCoinGrants,
  getMyCoinSpends,
  getMyDailyQuests,
  getMyInviteCode,
  getMyShopItems,
  giftShopItem,
  redeemInvite,
  removeMyMessageColor,
  removeMyNameColor,
  setMyMessageColor,
  setMyNameColor,
  setShopItemWorn,
} from "@/api";
import type {
  CoinRate,
  MyShopItem,
  MyShopItemsPage,
  ShopItemKind,
  Profile,
  ShopItemPurchase,
  StudentStyle,
} from "@/@types";
// the files, not the @/utils barrel, which loads React Native in tests
import { patchFeedAuthor } from "@/utils/patchFeed";
import { coinRate, isWearable } from "@/utils/shop";
import { NO_STYLE } from "@/utils/style";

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

// one amount set in the admin panel, such as what a name colour costs; undefined until it loads.
// Off while coins are switched off, so nothing is fetched for a price nobody sees
export function useCoinRate(key: CoinRate["key"], isEnabled = true) {
  return useQuery({
    enabled: isEnabled,
    staleTime: 5 * 60_000,
    gcTime: 60 * 60_000,
    queryKey: ["rewards", "rates"],
    queryFn: getCoinRates,
    select: ({ items }) => coinRate(items, key),
  });
}

// off until the spend tab is first shown
export function useMyCoinSpends(isEnabled = true) {
  return useInfiniteQuery({
    enabled: isEnabled,
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    queryKey: ["rewards", "spends"],
    queryFn: ({ pageParam }) => getMyCoinSpends(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

// one shelf of the shop, paged on its own as the student scrolls it sideways
export function useMyShopItems(kind: ShopItemKind, isEnabled = true) {
  return useInfiniteQuery({
    enabled: isEnabled,
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    queryKey: ["rewards", "items", kind],
    queryFn: ({ pageParam }) => getMyShopItems(kind, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

// what the student wears shows at once on their profile and in their loaded posts and comments
const applyMyStyle = (
  queryClient: QueryClient,
  change: Partial<StudentStyle>,
) => {
  const profile = queryClient.getQueryData<Profile>(["profile", "me"]);
  if (!profile) return;
  const style = { ...(profile.style ?? NO_STYLE), ...change };
  queryClient.setQueryData<Profile>(["profile", "me"], { ...profile, style });
  patchFeedAuthor(queryClient, profile.id, { style });
};

// a purchase answers with the balance left; of the rest only the spend history changes
const applyBalance = (queryClient: QueryClient, coins: number) => {
  queryClient.setQueryData<Profile>(
    ["profile", "me"],
    (profile) => profile && { ...profile, coins },
  );
  return queryClient.invalidateQueries({ queryKey: ["rewards", "spends"] });
};

// a spend whose answer has no balance, such as a superlike: the balance and the history are read again
export const refreshBalance = (queryClient: QueryClient) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: ["profile", "me"] }),
    queryClient.invalidateQueries({ queryKey: ["rewards", "spends"] }),
  ]);

// a refused purchase may mean a new price or a balance that changed elsewhere: the prices, the shelf of the
// item and the balance refetch
export const refreshPrices = (queryClient: QueryClient, kind?: string) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: ["rewards", "rates"] }),
    kind &&
      queryClient.invalidateQueries({ queryKey: ["rewards", "items", kind] }),
    queryClient.invalidateQueries({ queryKey: ["profile", "me"] }),
  ]);

export function useSetMyNameColor() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "name_color_buy" },
    mutationFn: setMyNameColor,
    onSuccess: ({ coins }, { hue }) => {
      applyMyStyle(queryClient, { nameHue: hue });
      return applyBalance(queryClient, coins);
    },
    onError: () => refreshPrices(queryClient),
  });
}

export function useRemoveMyNameColor() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "name_color_remove" },
    mutationFn: removeMyNameColor,
    onSuccess: () => applyMyStyle(queryClient, { nameHue: null }),
  });
}

// the bubbles of every chat, seen by everyone; nobody is told it changed
export function useSetMyMessageColor() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "message_color_buy" },
    mutationFn: setMyMessageColor,
    onSuccess: ({ coins }, { hue }) => {
      applyMyStyle(queryClient, { messageHue: hue });
      return applyBalance(queryClient, coins);
    },
    onError: () => refreshPrices(queryClient),
  });
}

export function useRemoveMyMessageColor() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "message_color_remove" },
    mutationFn: removeMyMessageColor,
    onSuccess: () => applyMyStyle(queryClient, { messageHue: null }),
  });
}

export function useBuyShopItem() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "shop_item_buy" },
    // the kind names the shelf whose item is now owned
    mutationFn: ({ id, price }: ShopItemPurchase & Pick<MyShopItem, "kind">) =>
      buyShopItem({ id, price }),
    onSuccess: ({ coins }, { kind }) =>
      Promise.all([
        applyBalance(queryClient, coins),
        queryClient.invalidateQueries({ queryKey: ["rewards", "items", kind] }),
      ]),
    onError: (_, { kind }) => refreshPrices(queryClient, kind),
  });
}

// a toggle, like a follow: the badge or frame shows at once, taps queue one request each (scope), and only
// the last one refetches, so a refetch never flips it back while more wait
export function useWearShopItem() {
  const queryClient = useQueryClient();
  const mutationKey = ["rewards", "wear"];
  return useMutation({
    meta: { analyticsAction: "shop_item_wear" },
    mutationKey,
    scope: { id: "rewards-wear" },
    mutationFn: ({ item, worn }: { item: MyShopItem; worn: boolean }) =>
      setShopItemWorn(item.id, worn),
    onMutate: async ({ item, worn }) => {
      await queryClient.cancelQueries({ queryKey: ["rewards", "items"] });
      // one of a kind at a time: wearing this one takes the other off its shelf
      queryClient.setQueryData<InfiniteData<MyShopItemsPage>>(
        ["rewards", "items", item.kind],
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              items:
                page.items?.map((other) => ({
                  ...other,
                  worn: worn && other.id === item.id,
                })) ?? null,
            })),
          },
      );
      if (isWearable(item))
        applyMyStyle(queryClient, { [item.kind]: worn ? item.value : null });
    },
    onSettled: (_, __, { item }) =>
      queryClient.isMutating({ mutationKey }) === 1
        ? Promise.all([
            queryClient.invalidateQueries({
              queryKey: ["rewards", "items", item.kind],
            }),
            queryClient.invalidateQueries({ queryKey: ["profile", "me"] }),
          ])
        : undefined,
  });
}

// the student wears a gift only once they put it on, so their profile does not change
export function useGiftShopItem(studentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "shop_item_gift" },
    mutationFn: ({ id, price }: ShopItemPurchase & Pick<MyShopItem, "kind">) =>
      giftShopItem(studentId, { id, price }),
    onSuccess: ({ coins }) => applyBalance(queryClient, coins),
    onError: (_, { kind }) => refreshPrices(queryClient, kind),
  });
}
