import { FlashList } from "@shopify/flash-list";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { NotificationRow } from "@/components/notifications";
import { useDeleteMyNotifications, useMyNotifications } from "@/hooks";
import {
  UICollapsingHeader,
  UIEmpty,
  UIPage,
  UIQueryError,
  UISkeletonRow,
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
  const { deleteNotifications } = useDeleteMyNotifications();
  // events added to the API after this build are skipped
  const notifications =
    data?.pages
      .flatMap((page) => page.items ?? [])
      .filter(({ event }) => NOTIFICATION_EVENTS.includes(event)) ?? [];

  // leaving the screen marks the whole list as seen; opening one entry pushes over it, so it stays
  useEffect(() => () => deleteNotifications({}), [deleteNotifications]);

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
        onLayout={handleHeaderLayout}
      />
      <FlashList
        data={notifications}
        keyExtractor={(notification) => notification.id}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        progressViewOffset={headerHeight}
        contentContainerStyle={styles.list(headerHeight)}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        onEndReached={handleEndReached}
        ListEmptyComponent={
          isPending ? (
            <UISkeletonRow isGlass count={8} />
          ) : isError ? (
            <UIQueryError message={t("apiState.error")} onRetry={refetch} />
          ) : null
        }
        ListFooterComponent={
          isFetchingNextPage ? <UISkeletonRow isGlass /> : null
        }
        renderItem={({ item }) => (
          <View style={styles.cell}>
            <NotificationRow notification={item} />
          </View>
        )}
      />
      {!isPending && !isError && notifications.length === 0 ? (
        <UIEmpty isScreenCentred message={t("notifications.empty")} />
      ) : null}
    </UIPage>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  // UIPage already pads the status bar; the rest of the header height is added here
  list: (headerHeight: number) => ({
    paddingTop: Math.max(headerHeight - rt.insets.top, 0) + theme.vs(8),
    paddingHorizontal: theme.s(16),
    paddingBottom: theme.vs(40),
  }),
  cell: {
    paddingBottom: theme.vs(10),
  },
}));
