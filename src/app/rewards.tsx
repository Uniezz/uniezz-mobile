import { FlashList } from "@shopify/flash-list";
import { useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  View,
} from "react-native";
import PagerView, {
  type PagerViewOnPageSelectedEvent,
} from "react-native-pager-view";
import { StyleSheet } from "react-native-unistyles";
import {
  ChallengesCard,
  CoinBalance,
  GrantRow,
  InviteCard,
  QuestCard,
  RedeemInviteCard,
  RewardsPinnedBar,
  Shop,
} from "@/components/rewards";
import {
  invalidateRewards,
  useMyChallenges,
  useMyCoinGrants,
  useMyCoinSpends,
  useMyDailyQuests,
  useMyProfile,
} from "@/hooks";
import {
  UICollapsingHeader,
  UIEmpty,
  UIPage,
  UIQueryError,
  UISkeleton,
  UISubTabs,
  UIText,
  UISkeletonText,
} from "@/ui";
import {
  canRedeemInvite,
  COIN_GRANT_REASON_LABELS,
  COIN_SPEND_REASON_LABELS,
  HEADER_COMPACT_OFFSET,
} from "@/utils";
import type { CoinHistoryEntry } from "@/@types";

export default function RewardsScreen() {
  const { t } = useTranslation();
  // the header floats over the list; the list starts below it and turns the header compact once scrolled
  const [headerHeight, setHeaderHeight] = useState(0);
  const [isHeaderCompact, setIsHeaderCompact] = useState(false);
  // 0: earn (quests and history), 1: spend (the shop and what was bought).
  // The tabs and a swipe both change the page, as on FAQ
  const { tab: linkedTab } = useLocalSearchParams<{ tab?: string }>();
  const initialTab = linkedTab === "spend" ? 1 : 0;
  const [tab, setTab] = useState(initialTab);
  // the spend page loads its history and shop once it is first shown, not with the earn page
  const [isSpendShown, setIsSpendShown] = useState(initialTab === 1);
  const pagerRef = useRef<PagerView>(null);
  const scrollOffsets = useRef<number[]>([0, 0]);
  const [refreshing, setRefreshing] = useState(false);
  // where the invite and quests cards end in the list; past them a one-line copy pins under the tabs
  const [inviteBottom, setInviteBottom] = useState(0);
  const [questsBottom, setQuestsBottom] = useState(0);
  const [isInvitePinned, setIsInvitePinned] = useState(false);
  const [areQuestsPinned, setAreQuestsPinned] = useState(false);
  const { data: profile } = useMyProfile();
  const {
    data: quests,
    isPending: isQuestsPending,
    isError: isQuestsError,
    refetch: refetchQuests,
  } = useMyDailyQuests();
  const {
    data: challengePage,
    isError: isChallengesError,
    refetch: refetchChallenges,
  } = useMyChallenges();
  const challenges = challengePage?.items ?? [];
  const queryClient = useQueryClient();
  const grantsQuery = useMyCoinGrants();
  const spendsQuery = useMyCoinSpends(isSpendShown);
  const grants: CoinHistoryEntry[] =
    grantsQuery.data?.pages.flatMap((page) =>
      (page.items ?? []).map(({ reason, createdAt, amount }) => ({
        label: t(COIN_GRANT_REASON_LABELS[reason] ?? "rewards.reasonOther"),
        createdAt,
        amount,
      })),
    ) ?? [];
  const spends: CoinHistoryEntry[] =
    spendsQuery.data?.pages.flatMap((page) =>
      (page.items ?? []).map(
        ({ reason, createdAt, amount, itemKind, itemValue }) => ({
          label: [
            t(COIN_SPEND_REASON_LABELS[reason] ?? "rewards.reasonOther"),
            itemKind === "badge" ? itemValue : null,
          ]
            .filter(Boolean)
            .join(" "),
          createdAt,
          amount: -amount,
        }),
      ),
    ) ?? [];

  const handleBackPress = () => router.back();
  // the header and the pinned lines follow the page on screen
  const showOffset = (index: number, offset: number) => {
    setIsHeaderCompact(offset > HEADER_COMPACT_OFFSET);
    setIsInvitePinned(index === 0 && inviteBottom > 0 && offset > inviteBottom);
    setAreQuestsPinned(
      index === 0 && questsBottom > 0 && offset > questsBottom,
    );
  };
  const handlePageScroll =
    (index: number) => (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offset = event.nativeEvent.contentOffset.y;
      scrollOffsets.current[index] = offset;
      if (index === tab) showOffset(index, offset);
    };
  const handlePageSelected = (event: PagerViewOnPageSelectedEvent) => {
    const index = event.nativeEvent.position;
    setTab(index);
    if (index === 1) setIsSpendShown(true);
    showOffset(index, scrollOffsets.current[index] ?? 0);
  };
  const handleInviteLayout = (event: LayoutChangeEvent) => {
    const { y, height } = event.nativeEvent.layout;
    setInviteBottom(y + height);
  };
  const handleQuestsLayout = (event: LayoutChangeEvent) => {
    const { y, height } = event.nativeEvent.layout;
    setQuestsBottom(y + height);
  };
  const handleTabPress = (index: number) => pagerRef.current?.setPage(index);
  const handleHeaderLayout = (event: LayoutChangeEvent) => {
    setHeaderHeight(event.nativeEvent.layout.height);
  };
  const handleRefresh = () => {
    setRefreshing(true);
    // both pages: the quests, the prices, the items and the histories
    return invalidateRewards(queryClient).finally(() => setRefreshing(false));
  };

  // one page of the pager; both show the balance and the invite above their own content
  const renderPage = (index: number) => {
    const isEarn = index === 0;
    const {
      isPending,
      isError,
      refetch,
      fetchNextPage,
      hasNextPage,
      isFetchingNextPage,
    } = isEarn ? grantsQuery : spendsQuery;
    const handleEndReached = () => {
      if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
    };
    return (
      <FlashList
        data={isEarn ? grants : spends}
        keyExtractor={(entry, position) => `${entry.createdAt}-${position}`}
        onScroll={handlePageScroll(index)}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        style={styles.list(headerHeight)}
        overrideProps={{ style: styles.unclipped }}
        contentContainerStyle={styles.listContent}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        onEndReached={handleEndReached}
        ListHeaderComponent={
          <View style={styles.header}>
            {/* inviting earns coins, so it stays on the earn tab */}
            {isEarn ? <InviteCard onLayout={handleInviteLayout} /> : null}
            {isEarn && profile && canRedeemInvite(profile.createdAt) ? (
              <RedeemInviteCard />
            ) : null}
            {isEarn ? (
              <>
                {isQuestsPending ? (
                  <UISkeleton height={180} />
                ) : isQuestsError ? (
                  <UIQueryError
                    message={t("apiState.error")}
                    onRetry={refetchQuests}
                  />
                ) : (
                  <View onLayout={handleQuestsLayout}>
                    <QuestCard quests={quests} />
                  </View>
                )}
                {isChallengesError ? (
                  <UIQueryError
                    message={t("apiState.error")}
                    onRetry={refetchChallenges}
                  />
                ) : challenges.length ? (
                  <ChallengesCard challenges={challenges} />
                ) : null}
              </>
            ) : isSpendShown ? (
              <Shop />
            ) : null}
            <UIText weight="semibold" style={styles.inset}>
              {t(isEarn ? "rewards.historyTitle" : "rewards.spendsTitle")}
            </UIText>
          </View>
        }
        ListEmptyComponent={
          isPending ? (
            <View style={styles.inset}>
              <UISkeletonText count={5} />
            </View>
          ) : isError ? (
            <UIQueryError message={t("apiState.error")} onRetry={refetch} />
          ) : (
            // under the quests, not screen-centred: the header above fills the screen
            <UIEmpty
              message={t(
                isEarn ? "rewards.historyEmpty" : "rewards.spendsEmpty",
              )}
            />
          )
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <View style={styles.inset}>
              <UISkeletonText />
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <View style={styles.inset}>
            <GrantRow entry={item} />
          </View>
        )}
      />
    );
  };

  return (
    <UIPage>
      <UICollapsingHeader
        title={t("rewards.title")}
        isCompact={isHeaderCompact}
        onBackPress={handleBackPress}
        backLabel={t("app.back")}
        onLayout={handleHeaderLayout}
        // the balance as in the profile header, without opening this screen again
        actions={
          <CoinBalance coins={profile?.coins ?? 0} isPressable={false} />
        }
      >
        <UISubTabs
          items={[t("rewards.earnTab"), t("rewards.spendTab")]}
          selectedItemIndex={tab}
          onPress={handleTabPress}
        />
      </UICollapsingHeader>
      <PagerView
        ref={pagerRef}
        style={styles.pager}
        initialPage={initialTab}
        onPageSelected={handlePageSelected}
      >
        <View key="earn" style={styles.pager}>
          {renderPage(0)}
        </View>
        <View key="spend" style={styles.pager}>
          {renderPage(1)}
        </View>
      </PagerView>
      <View style={styles.pinned(headerHeight)}>
        <RewardsPinnedBar
          isInviteShown={isInvitePinned}
          quests={quests}
          areQuestsShown={areQuestsPinned}
        />
      </View>
    </UIPage>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  // UIPage already pads the status bar; the rest of the header height is added here
  pager: { flex: 1 },
  // just under the floating header, over the list
  pinned: (headerHeight: number) => ({
    position: "absolute",
    top: headerHeight + theme.vs(8),
    left: theme.s(4),
    right: theme.s(4),
    zIndex: 1,
    pointerEvents: "box-none",
  }),
  // starts under the floating header (UIPage already pads the status bar), so the refresh spinner does too;
  // the rows still show behind the header as they scroll up
  list: (headerHeight: number) => ({
    flex: 1,
    marginTop: Math.max(headerHeight - rt.insets.top, 0),
    overflow: "visible",
  }),
  // FlashList's inner scroll view clips on its own
  unclipped: { overflow: "visible" },
  listContent: {
    paddingTop: theme.vs(8),
    // cards sit 4pt from the screen edges, like the feed
    paddingHorizontal: theme.s(4),
    paddingBottom: theme.vs(40),
  },
  // rows, section titles and their skeletons stay 16pt from the screen edges, as plain rows do
  inset: { paddingHorizontal: theme.s(12) },

  // ends on the history title, close to its rows
  header: {
    gap: theme.vs(16),
    paddingBottom: theme.vs(4),
  },
}));
