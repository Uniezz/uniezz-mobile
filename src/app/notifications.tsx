import { FlashList } from "@shopify/flash-list";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { NotificationRow } from "@/components/notifications";
import { useDeleteMyNotifications, useMyNotifications } from "@/hooks";
import {
  Icon,
  UICollapsingHeader,
  UIEmpty,
  UIIconButton,
  UIPage,
  UIQueryError,
  UISkeletonRow,
  UIAlert,
} from "@/ui";
import { HEADER_COMPACT_OFFSET, NOTIFICATION_EVENTS } from "@/utils";

// what is new for the student: matches, comments, likes, follows and invites, newest first
export default function NotificationsScreen() {
  const { t } = useTranslation();
  const [headerHeight, setHeaderHeight] = useState(0);
  const [isHeaderCompact, setIsHeaderCompact] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const {
    data,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useMyNotifications();
  const { deleteNotifications, isPending: isClearing } =
    useDeleteMyNotifications();
  // events added to the API after this build are skipped
  const notifications =
    data?.pages
      .flatMap((page) => page.items ?? [])
      .filter(({ event }) => NOTIFICATION_EVENTS.includes(event)) ?? [];

  // clearing every entry sits in the header, red, as the one destructive action, after a confirm
  const handleClearPress = () =>
    UIAlert.show(t("notifications.clearAllTitle"), undefined, [
      { text: t("postComposer.cancel"), style: "cancel" },
      {
        text: t("notifications.clearAll"),
        style: "destructive",
        onPress: deleteNotifications,
      },
    ]);
  const headerActions =
    notifications.length > 0 ? (
      <UIIconButton
        accessibilityRole="button"
        accessibilityLabel={t("notifications.clearAll")}
        loading={isClearing}
        onPress={handleClearPress}
      >
        <Icon
          name="trash"
          size={20}
          uniProps={(theme) => ({ color: theme.colors.red })}
        />
      </UIIconButton>
    ) : null;

  const handleBackPress = () => router.back();
  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) =>
    setIsHeaderCompact(
      event.nativeEvent.contentOffset.y > HEADER_COMPACT_OFFSET,
    );
  const handleHeaderLayout = (event: LayoutChangeEvent) =>
    setHeaderHeight(event.nativeEvent.layout.height);
  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };
  const handleRefresh = () => {
    setRefreshing(true);
    return refetch().finally(() => setRefreshing(false));
  };

  return (
    <UIPage>
      <UICollapsingHeader
        title={t("topbar.notifications")}
        isCompact={isHeaderCompact}
        onBackPress={handleBackPress}
        backLabel={t("app.back")}
        actions={headerActions}
        onLayout={handleHeaderLayout}
      />
      <FlashList
        data={notifications}
        keyExtractor={(notification) => notification.id}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        style={styles.list(headerHeight)}
        overrideProps={{ style: styles.unclipped }}
        contentContainerStyle={styles.listContent}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        onEndReached={handleEndReached}
        ListEmptyComponent={
          isPending ? (
            <UISkeletonRow avatarSize="lg" count={8} />
          ) : isError ? (
            <UIQueryError message={t("apiState.error")} onRetry={refetch} />
          ) : null
        }
        ListFooterComponent={
          isFetchingNextPage ? <UISkeletonRow avatarSize="lg" /> : null
        }
        renderItem={({ item }) => <NotificationRow notification={item} />}
      />
      {!isPending && !isError && notifications.length === 0 ? (
        <UIEmpty isScreenCentred message={t("notifications.empty")} />
      ) : null}
    </UIPage>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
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
    paddingHorizontal: theme.s(16),
    paddingBottom: theme.vs(40),
  },
}));
