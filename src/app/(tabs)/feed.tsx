import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import { FlashList, type FlashListRef } from "@shopify/flash-list";
import { router, useScrollToTop } from "expo-router";
import { useFeatureFlag } from "posthog-react-native";
import { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  Keyboard,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  View,
} from "react-native";
import { EaseView } from "react-native-ease";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import {
  FeaturedPosts,
  FeedFilters,
  FeedPostCard,
  PostCardSkeleton,
  FeedScrollView,
} from "@/components/feed";
import type { FeedFilterValues, SearchFormValues } from "@/@types";
import { useFeedPosts, useStudentGate } from "@/hooks";
import { ShareToChatSheet } from "@/components/chat";
import { ProfileButton } from "@/components/profile";
import { feedFiltersSchema, listSearchSchema } from "@/schemas";
import {
  Icon,
  UICollapsingHeader,
  UIEmpty,
  UIFilters,
  UIIconButton,
  UIPage,
  UIQueryError,
  UISearchOverlay,
} from "@/ui";
import {
  DATE_PRESETS,
  datePresetFrom,
  FEED_MAX_CACHED_PAGES,
  HEADER_COMPACT_OFFSET,
  HEADER_TRANSITION,
  INITIAL_FILTERS,
  toSearchQuery,
} from "@/utils";

export default function FeedScreen() {
  const { t } = useTranslation();
  const { control: searchControl, handleSubmit: handleSearchFormSubmit } =
    useForm<SearchFormValues>({
      resolver: zodResolver(listSearchSchema),
      defaultValues: { search: "" },
    });
  // the feed filters by `query`, applied only on submit; the search form holds the text being typed
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  // the sheet edits the form; the feed uses `filters`, copied across when the sheet closes
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const { control, reset, handleSubmit } = useForm<FeedFilterValues>({
    resolver: zodResolver(feedFiltersSchema),
    defaultValues: INITIAL_FILTERS,
  });
  const filtersRef = useRef<BottomSheetModal>(null);
  const isChatEnabled = useFeatureFlag("chat") === true;
  const studentGate = useStudentGate();
  const shareRef = useRef<BottomSheetModal>(null);
  // the post whose share button was pressed; one sheet serves every card
  const [sharedPostId, setSharedPostId] = useState("");
  const handleSharePress = (postId: string) => {
    setSharedPostId(postId);
    shareRef.current?.present();
  };
  // the header floats over the list; the list starts below it and turns the header compact once scrolled
  const [headerHeight, setHeaderHeight] = useState(0);
  const [isHeaderCompact, setIsHeaderCompact] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIsHeaderCompact(
      event.nativeEvent.contentOffset.y > HEADER_COMPACT_OFFSET,
    );
  };
  const handleHeaderLayout = (event: LayoutChangeEvent) => {
    setHeaderHeight(event.nativeEvent.layout.height);
  };
  const handleSearchSubmit = handleSearchFormSubmit(
    ({ search }) => {
      setQuery(search);
      Keyboard.dismiss();
    },
    // the API matches only words of 3+ letters; the overlay stays open to fix the text
    ({ search: field }) => {
      if (field?.message) toast.error(t(field.message));
    },
  );
  // the search field only exists while the keyboard is up; blurring it closes it, the query stays
  const handleSearchPress = () => setIsSearching(true);
  const handleSearchBlur = () => setIsSearching(false);
  const handleFiltersOpen = () => reset(filters);
  const handleFiltersClose = handleSubmit(setFilters);
  const handleNewPostPress = () => studentGate() || router.push("/feed/new");
  const isNewPostShown = isHeaderCompact || Boolean(query);
  const feedFilters = {
    q: toSearchQuery(query),
    type: filters.type === "all" ? undefined : filters.type,
    university: filters.university ?? undefined,
    from: datePresetFrom(
      DATE_PRESETS.find(([date]) => date === filters.date)?.[2] ?? null,
    ),
  };
  const {
    data,
    isPending,
    isError,
    refetch,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPlaceholderData,
    fetchPreviousPage,
    hasPreviousPage,
  } = useFeedPosts(feedFilters, { maxPages: FEED_MAX_CACHED_PAGES });
  const posts = data?.pages.flatMap((page) => page.items ?? []) ?? [];
  const listRef = useRef<FlashListRef<(typeof posts)[number]>>(null);
  // a second tap on the Feed tab jumps back to the newest post, without the long animated scroll (Android; iOS
  // native tabs do it themselves). useScrollToTop always animates a list, but calls a scrollToTop it is given
  const scrollToTopRef = useRef({
    scrollToTop: () =>
      listRef.current?.scrollToOffset({ offset: 0, animated: false }),
  });
  useScrollToTop(scrollToTopRef);

  const handleStartReached = () => {
    if (!isPlaceholderData && hasPreviousPage && !isFetching) {
      return fetchPreviousPage();
    }
  };
  const handleEndReached = () => {
    if (!isPlaceholderData && hasNextPage && !isFetching) {
      return fetchNextPage();
    }
  };
  const handleRefresh = () => {
    setRefreshing(true);
    return refetch().finally(() => setRefreshing(false));
  };

  const headerActions = (
    <>
      <View style={styles.actions}>
        {/* stands in for the "New post" tile once it has scrolled away (or is hidden by a search);
            positioned outside the row, so the expanded header keeps its full title width */}
        <EaseView
          animate={{
            opacity: isNewPostShown ? 1 : 0,
            scale: isNewPostShown ? 1 : 0.6,
          }}
          transition={HEADER_TRANSITION}
          pointerEvents={isNewPostShown ? "auto" : "none"}
          accessibilityElementsHidden={!isNewPostShown}
          importantForAccessibility={
            isNewPostShown ? "auto" : "no-hide-descendants"
          }
          style={styles.newPost}
        >
          <UIIconButton
            accessibilityRole="button"
            accessibilityLabel={t("app.newPost")}
            onPress={handleNewPostPress}
          >
            <Icon name="plus" size={20} />
          </UIIconButton>
        </EaseView>
        <UIIconButton
          accessibilityRole="button"
          accessibilityLabel={t("topbar.search")}
          onPress={handleSearchPress}
        >
          <Icon name="search" size={20} />
        </UIIconButton>
        <UIFilters
          ref={filtersRef}
          title={t("feed.filtersTitle")}
          onOpen={handleFiltersOpen}
          onClose={handleFiltersClose}
        >
          <FeedFilters control={control} />
        </UIFilters>
        <ProfileButton />
      </View>
    </>
  );

  return (
    <UIPage style={styles.page}>
      <UICollapsingHeader
        title={t("feed.title")}
        isCompact={isHeaderCompact}
        actions={headerActions}
        onLayout={handleHeaderLayout}
      />
      <FlashList
        ref={listRef}
        renderScrollComponent={FeedScrollView}
        onScroll={handleScroll}
        // Keep the visible post anchored while pages are prepended or evicted.
        maintainVisibleContentPosition={{ disabled: false }}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        data={posts}
        keyExtractor={(post) => post.id}
        style={styles.list(headerHeight)}
        overrideProps={{ style: styles.unclipped }}
        contentContainerStyle={styles.listContent}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        onStartReached={handleStartReached}
        onEndReached={handleEndReached}
        ListHeaderComponent={
          query ? null : (
            <View style={styles.header}>
              <FeaturedPosts />
            </View>
          )
        }
        ListEmptyComponent={
          isPending ? (
            <View style={styles.cell}>
              <PostCardSkeleton count={3} />
            </View>
          ) : isError ? (
            <UIQueryError message={t("apiState.error")} onRetry={refetch} />
          ) : null
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <View style={styles.cell}>
              <PostCardSkeleton />
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <View style={styles.cell}>
            <FeedPostCard
              post={item}
              filters={feedFilters}
              onSharePress={isChatEnabled ? handleSharePress : undefined}
            />
          </View>
        )}
      />
      {/* beside the list, not inside it, so the cat centres on the screen like every other empty state */}
      {!isPending && !isError && posts.length === 0 ? (
        <UIEmpty isScreenCentred message={t("app.empty")} />
      ) : null}
      <Controller
        control={searchControl}
        name="search"
        render={({ field: { value, onChange } }) => (
          <UISearchOverlay
            isOpen={isSearching}
            value={value}
            onChangeText={onChange}
            onSubmit={handleSearchSubmit}
            onClose={handleSearchBlur}
            placeholder={t("feed.search")}
            submitLabel={t("topbar.search")}
          />
        )}
      />
      {isChatEnabled ? (
        <ShareToChatSheet
          ref={shareRef}
          content={{ card: { itemType: "post", itemId: sharedPostId } }}
        />
      ) : null}
    </UIPage>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  // the posts run to the screen's bottom edge: a shrunk tab bar no longer covers a gap there
  page: { paddingBottom: 0 },
  // same spacing as the header row the actions sit in
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  newPost: {
    position: "absolute",
    right: "100%",
    marginRight: theme.s(8),
  },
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
    paddingHorizontal: theme.s(16),
    paddingBottom: theme.vs(110) + rt.insets.bottom,
  },
  header: {
    paddingBottom: theme.vs(20),
  },
  // posts and their skeletons sit 4pt from the screen edges, like the Meet card, so their rounded
  // corners are not clipped
  cell: {
    paddingBottom: theme.vs(16),
    marginHorizontal: -theme.s(12),
  },
}));
