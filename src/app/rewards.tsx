import { FlashList } from "@shopify/flash-list";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Share,
  View,
} from "react-native";
import PagerView, {
  type PagerViewOnPageSelectedEvent,
} from "react-native-pager-view";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import {
  ChallengesCard,
  CoinBalance,
  GrantRow,
  QuestCard,
  RedeemInviteCard,
  RewardsPinnedBar,
  ShopPreview,
} from "@/components/rewards";
import {
  useMyChallenges,
  useMyCoinGrants,
  useMyDailyQuests,
  useMyInviteCode,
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
  UIPressable,
  Icon,
  UISkeletonText,
} from "@/ui";
import { canRedeemInvite, HEADER_COMPACT_OFFSET, inviteUrl } from "@/utils";

export default function RewardsScreen() {
  const { t } = useTranslation();
  // the header floats over the list; the list starts below it and turns the header compact once scrolled
  const [headerHeight, setHeaderHeight] = useState(0);
  const [isHeaderCompact, setIsHeaderCompact] = useState(false);
  // 0: earn (quests and history), 1: spend (a blurred preview until there is a shop).
  // The tabs and a swipe both change the page, as on FAQ
  const [tab, setTab] = useState(0);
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
    data: invite,
    isPending: isInvitePending,
    isError: isInviteError,
    refetch: refetchInvite,
  } = useMyInviteCode();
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
  const {
    data,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useMyCoinGrants();
  const grants = data?.pages.flatMap((page) => page.items ?? []) ?? [];

  const handleBackPress = () => router.back();
  // the header and the pinned lines follow the page on screen
  const showOffset = (index: number, offset: number) => {
    setIsHeaderCompact(offset > HEADER_COMPACT_OFFSET);
    setIsInvitePinned(inviteBottom > 0 && offset > inviteBottom);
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
    return Promise.all([
      refetch(),
      refetchQuests(),
      refetchChallenges(),
    ]).finally(() => setRefreshing(false));
  };
  const handleInvitePress = () => {
    if (!invite) return;
    const link = inviteUrl(invite.code);
    // iOS gets the link as its own item, so the share sheet and messengers build the preview card from it;
    // Android shares one text, and the messenger previews the link inside it
    return Share.share(
      Platform.OS === "ios"
        ? { message: t("rewards.invitePitch"), url: link }
        : {
            message: t("rewards.inviteMessage", { link }),
            title: t("rewards.inviteFriends"),
          },
    );
  };
  const handleCopyPress = () => {
    if (!invite) return;
    return Clipboard.setStringAsync(invite.code).then(() =>
      toast.success(t("chat.copied")),
    );
  };
  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };

  // one page of the pager; both show the balance and the invite above their own content
  const renderPage = (index: number) => {
    const isEarn = index === 0;
    return (
      <FlashList
        data={isEarn ? grants : []}
        keyExtractor={(grant, position) => `${grant.createdAt}-${position}`}
        onScroll={handlePageScroll(index)}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        progressViewOffset={headerHeight}
        contentContainerStyle={styles.list(headerHeight)}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        onEndReached={isEarn ? handleEndReached : undefined}
        ListHeaderComponent={
          <View style={styles.header(isEarn)}>
            {isInvitePending ? (
              <UISkeleton height={116} />
            ) : isInviteError ? (
              <UIQueryError
                message={t("apiState.error")}
                onRetry={refetchInvite}
              />
            ) : invite ? (
              // the whole card shares the link, amber, the coins' colour, as the call to earn them;
              // the icon copies just the code. The pinned line repeats it
              <UIPressable
                style={styles.invite}
                accessibilityRole="button"
                accessibilityLabel={t("rewards.inviteFriends")}
                onPress={handleInvitePress}
                onLayout={handleInviteLayout}
              >
                <UIText weight="semibold" color="black" style={styles.grow}>
                  {invite.code}
                </UIText>
                <UIPressable
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel={`${t("chat.copy")}: ${invite.code}`}
                  onPress={handleCopyPress}
                >
                  <Icon
                    name="copy"
                    size={20}
                    uniProps={(theme) => ({ color: theme.colors.ink })}
                  />
                </UIPressable>
              </UIPressable>
            ) : null}
            {profile && canRedeemInvite(profile.createdAt) ? (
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
                <UIText weight="semibold" style={styles.inset}>
                  {t("rewards.historyTitle")}
                </UIText>
              </>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          !isEarn ? (
            <ShopPreview />
          ) : isPending ? (
            <View style={styles.inset}>
              <UISkeletonText count={5} />
            </View>
          ) : isError ? (
            <UIQueryError message={t("apiState.error")} onRetry={refetch} />
          ) : (
            // under the quests, not screen-centred: the header above fills the screen
            <UIEmpty message={t("rewards.historyEmpty")} />
          )
        }
        ListFooterComponent={
          isEarn && isFetchingNextPage ? (
            <View style={styles.inset}>
              <UISkeletonText />
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <View style={styles.inset}>
            <GrantRow grant={item} />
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
        initialPage={0}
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
          inviteCode={invite?.code}
          onInvitePress={handleInvitePress}
          onCopyPress={handleCopyPress}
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
  list: (headerHeight: number) => ({
    paddingTop: Math.max(headerHeight - rt.insets.top, 0) + theme.vs(8),
    // cards sit 4pt from the screen edges, like the feed
    paddingHorizontal: theme.s(4),
    paddingBottom: theme.vs(40),
  }),
  // rows, section titles and their skeletons stay 16pt from the screen edges, as plain rows do
  inset: { paddingHorizontal: theme.s(12) },

  // Earn ends on the history title, close to its rows; Spend's shop preview keeps the cards' gap
  header: (isEarn: boolean) => ({
    gap: theme.vs(16),
    paddingBottom: theme.vs(isEarn ? 4 : 16),
  }),
  invite: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(10),
    padding: theme.s(16),
    borderRadius: theme.vs(16),
    backgroundColor: theme.colors.amber,
  },
  grow: { flex: 1 },
}));
