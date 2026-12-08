import {
  FlashList,
  type FlashListRef,
  type ListRenderItemInfo,
} from "@shopify/flash-list";
import type { ReactElement, Ref } from "react";
import { useTranslation } from "react-i18next";
import { NativeScrollEvent, NativeSyntheticEvent, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { FeedFilters, ProfileListItem } from "@/@types";
import { FeedPostCard, PostCardSkeleton } from "@/components/feed";
import { useFeedPosts } from "@/hooks";
import { UIEmpty, UIQueryError } from "@/ui";

type PostsQuery = ReturnType<typeof useFeedPosts>;

type ProfilePostListProps = {
  ref?: Ref<FlashListRef<ProfileListItem>>;
  query: PostsQuery;
  emptyMessage: string;
  filters?: FeedFilters;
  overview: ReactElement;
  overviewHeight: number;
  renderTabBar: (isPinned: boolean) => ReactElement;
  headerOffset: number;
  tabBarHeight: number;
  onScroll: (offset: number) => void;
  onSharePress?: (postId: string) => void;
};

export function ProfilePostList({
  ref,
  query,
  emptyMessage,
  filters,
  overview,
  overviewHeight,
  renderTabBar,
  headerOffset,
  tabBarHeight,
  onScroll,
  onSharePress,
}: ProfilePostListProps) {
  const { t } = useTranslation();
  const {
    data,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = query;
  const posts = data?.pages.flatMap((page) => page.items ?? []) ?? [];
  const items: ProfileListItem[] = ["overview", "tabs", ...posts];

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) =>
    onScroll(event.nativeEvent.contentOffset.y);
  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };
  const handleRetry = () => refetch();

  const renderItem = ({ item, target }: ListRenderItemInfo<ProfileListItem>) =>
    item === "overview" ? (
      overview
    ) : item === "tabs" ? (
      renderTabBar(target === "StickyHeader")
    ) : (
      <View style={styles.cell}>
        <FeedPostCard
          post={item}
          filters={filters}
          onSharePress={onSharePress}
        />
      </View>
    );

  return (
    <FlashList
      ref={ref}
      data={items}
      keyExtractor={(item) => (typeof item === "string" ? item : item.id)}
      getItemType={(item) => (typeof item === "string" ? item : "post")}
      renderItem={renderItem}
      stickyHeaderIndices={[1]}
      stickyHeaderConfig={{ offset: headerOffset }}
      // a tab switch swaps every post; keeping the old anchor moved the list off the offset it was given
      maintainVisibleContentPosition={{ disabled: true }}
      onScroll={handleScroll}
      scrollEventThrottle={16}
      onEndReached={handleEndReached}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.content(overviewHeight)}
      ListFooterComponent={
        <View
          style={styles.footer(
            posts.length === 0 ? headerOffset + tabBarHeight : null,
          )}
        >
          {isPending || isFetchingNextPage ? (
            <PostCardSkeleton count={2} />
          ) : isError ? (
            <UIQueryError message={t("apiState.error")} onRetry={handleRetry} />
          ) : posts.length === 0 ? (
            <UIEmpty message={emptyMessage} />
          ) : null}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  // a short tab still scrolls past the overview, as on Instagram, so the tabs stay pinned when it opens
  content: (overviewHeight: number) => ({
    minHeight:
      overviewHeight + rt.screen.height - rt.insets.top - rt.insets.bottom,
    paddingBottom: theme.vs(60),
  }),
  // posts and their skeletons sit 4pt from the screen edges, like the feed
  cell: {
    paddingTop: theme.vs(16),
    paddingHorizontal: theme.s(4),
  },
  footer: (coveredHeight: number | null) => ({
    minHeight:
      coveredHeight === null
        ? undefined
        : rt.screen.height - rt.insets.top - rt.insets.bottom - coveredHeight,
    paddingTop: theme.vs(16),
    paddingHorizontal: theme.s(4),
  }),
}));
