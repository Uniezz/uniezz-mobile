import { FlashList, type FlashListRef } from "@shopify/flash-list";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewProps,
  View,
} from "react-native";
import { EaseView } from "react-native-ease";
import { KeyboardChatScrollView } from "react-native-keyboard-controller";
import { type SharedValue, useDerivedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import type { FeedComment } from "@/@types";
import { ApiRequestError } from "@/api";
import { useFeedPost, useFeedComments, useMyProfile } from "@/hooks";
import {
  UIEmpty,
  UIQueryError,
  UIRollingNumber,
  UIText,
  UISkeletonRow,
} from "@/ui";
import { HEADER_TRANSITION, formatCompactCount } from "@/utils";
import { CommentItem } from "./CommentItem";
import { PostCard } from "./PostCard";
import { PostSummary } from "./PostSummary";
import { PostPageSkeleton } from "./PostPageSkeleton";

// lifts the visible comments with the keyboard, so the one being read stays in view;
// the list ends above the home indicator (UIPage pads it), which the keyboard already covers.
// `freeze` (passed through FlashList) keeps the off-screen pages from reacting to the keyboard, and
// `blankSpace`, the free space under a short post, takes the keyboard in, so a post that fits stays put
// instead of going under the header. `blankSpace` is a shared value, so it skips FlashList's props:
// they go through React Native's Animated, which reads every prop while rendering.
const CommentsScrollView = (
  props: ScrollViewProps & {
    freeze?: boolean;
    blankSpace?: SharedValue<number>;
  },
) => {
  const { bottom } = useSafeAreaInsets();
  return <KeyboardChatScrollView {...props} offset={bottom} />;
};

type PostPageProps = {
  id: string;
  /** the page on screen; only it follows the keyboard */
  isCurrent: boolean;
  width: number;
  height: number;
  /** the composer floats over the list's end, so the list reserves its height */
  composerHeight: number;
  onReply: (comment: FeedComment) => void;
  onEdit: (comment: FeedComment) => void;
  onReport: (comment: FeedComment) => void;
  /** opened from the author's profile, which is the screen behind */
  isAuthorDisabled?: boolean;
  /** Send to chat from the post's card; left out while chat is off */
  onSharePress?: () => void;
};

// one post in the post pager: its card, then its comments
export const PostPage = ({
  id,
  isCurrent,
  width,
  height,
  composerHeight,
  onReply,
  onEdit,
  onReport,
  isAuthorDisabled,
  onSharePress,
}: PostPageProps) => {
  const { t } = useTranslation();
  const { data: post, isPending, isError, error, refetch } = useFeedPost(id);
  // deleted, e.g. since a notification about it was sent
  const isGone = error instanceof ApiRequestError && error.status === 404;
  const { data: profile } = useMyProfile();
  const {
    data: commentPages,
    isPending: areCommentsPending,
    isError: areCommentsError,
    refetch: refetchComments,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useFeedComments(id);
  const comments =
    commentPages?.pages.flatMap((page) => page.items ?? []) ?? [];
  const listRef = useRef<FlashListRef<FeedComment>>(null);
  // once the full card has scrolled away, a compact summary of the post is pinned at the top
  const [cardHeight, setCardHeight] = useState(0);
  const [isSummaryShown, setIsSummaryShown] = useState(false);

  const handleCardLayout = (event: LayoutChangeEvent) => {
    setCardHeight(event.nativeEvent.layout.height);
  };
  // plain numbers in, so nothing reads a shared value while rendering
  const [contentHeight, setContentHeight] = useState(0);
  const blankSpace = useDerivedValue(
    () => Math.max(0, height - contentHeight),
    [height, contentHeight],
  );
  const handleContentSizeChange = (_width: number, contentSize: number) =>
    setContentHeight(contentSize);
  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIsSummaryShown(
      cardHeight > 0 && event.nativeEvent.contentOffset.y > cardHeight,
    );
  };
  const handleSummaryPress = () =>
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };

  const listHeader = isPending ? (
    <PostPageSkeleton />
  ) : isGone ? (
    <UIEmpty message={t("apiState.unavailable")} />
  ) : isError || !post ? (
    <UIQueryError message={t("apiState.error")} onRetry={refetch} />
  ) : (
    <View style={styles.listHeader}>
      <View onLayout={handleCardLayout}>
        <PostCard
          post={post}
          isAuthorDisabled={isAuthorDisabled}
          onSharePress={onSharePress}
        />
      </View>
      <View style={styles.commentsHeading}>
        <UIText size="title3" weight="semibold">
          {t("app.comments")}
        </UIText>
        <UIRollingNumber
          value={formatCompactCount(post.commentsCount)}
          size="sm"
          color="secondary"
        />
      </View>
    </View>
  );

  const renderScrollComponent = (props: ScrollViewProps) => (
    <CommentsScrollView {...props} blankSpace={blankSpace} />
  );

  return (
    <View style={styles.page(width, height)}>
      <FlashList
        ref={listRef}
        renderScrollComponent={renderScrollComponent}
        // FlashList forwards these to its scroll component; a typed prop for it doesn't exist
        overrideProps={{ freeze: !isCurrent }}
        data={post ? comments : []}
        keyExtractor={(comment) => comment.id}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list(composerHeight)}
        onContentSizeChange={handleContentSizeChange}
        onEndReached={handleEndReached}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          !post ? null : areCommentsPending ? (
            <UISkeletonRow avatarSize="sm" count={4} />
          ) : areCommentsError ? (
            <UIQueryError
              message={t("apiState.error")}
              onRetry={refetchComments}
            />
          ) : (
            <UIEmpty message={t("app.empty")} />
          )
        }
        ListFooterComponent={
          isFetchingNextPage ? <UISkeletonRow avatarSize="sm" /> : null
        }
        renderItem={({ item }) => (
          <CommentItem
            comment={item}
            myId={profile?.id}
            onReply={onReply}
            onEdit={onEdit}
            onReport={onReport}
          />
        )}
      />
      {post ? (
        <EaseView
          animate={{
            opacity: isSummaryShown ? 1 : 0,
            translateY: isSummaryShown ? 0 : -8,
          }}
          transition={HEADER_TRANSITION}
          pointerEvents={isSummaryShown ? "auto" : "none"}
          style={styles.summary}
        >
          <PostSummary post={post} onPress={handleSummaryPress} />
        </EaseView>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  // transparent over UIPage's backdrop; the route's skeleton leaves once the pager draws (onLoad)
  page: (width: number, height: number) => ({
    width,
    height,
  }),
  // its own height, not the page's, which the blank space is measured from
  list: (composerHeight: number) => ({
    paddingHorizontal: theme.s(16),
    paddingBottom: composerHeight + theme.vs(16),
  }),
  listHeader: {
    gap: theme.vs(16),
    paddingBottom: theme.vs(16),
  },
  commentsHeading: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: theme.s(8),
  },
  summary: {
    position: "absolute",
    top: 0,
    left: theme.s(16),
    right: theme.s(16),
  },
}));
