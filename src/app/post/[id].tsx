import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { FlashList, type FlashListRef } from "@shopify/flash-list";
import { zodResolver } from "@hookform/resolvers/zod";
import { router, useLocalSearchParams } from "expo-router";
import { useFeatureFlag, usePostHog } from "posthog-react-native";
import { useForm } from "react-hook-form";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Keyboard,
  AccessibilityActionEvent,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  useWindowDimensions,
  View,
} from "react-native";
import {
  KeyboardController,
  KeyboardStickyView,
} from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { CommentFormValues, FeedComment, FeedFilters } from "@/@types";
import { ShareToChatSheet } from "@/components/chat";
import {
  AuthorRow,
  CommentComposer,
  PostLikesSheet,
  PostPage,
  PostPageSkeleton,
} from "@/components/feed";
import { ReportSheet } from "@/components/report";
import {
  useDeleteFeedPost,
  useFeedPost,
  useFeedPosts,
  useCreateComment,
  useStudentGate,
  useUpdateFeedComment,
  useMyProfile,
} from "@/hooks";
import { commentSchema } from "@/schemas";
import { captureAction, authorName, apiErrorKey, postDate } from "@/utils";
import { Icon, UIAlert, UIIconButton, UIPage, UISkeleton, UIText } from "@/ui";

export default function PostScreen() {
  const { id, ...filters } = useLocalSearchParams<
    Omit<FeedFilters, "limit"> & { id: string }
  >();
  const { t, i18n } = useTranslation();
  const posthog = usePostHog();
  const { width } = useWindowDimensions();
  const { data: post, isPending: isPostPending } = useFeedPost(id);
  const { data: profile } = useMyProfile();
  // the pager pages through the list the post was opened from (its filters come along in the params),
  // already cached by that screen; a post outside it (e.g. a featured event) gets a single page
  const {
    data: feedPages,
    isPending: isFeedPending,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useFeedPosts(filters);
  const feedIds =
    feedPages?.pages.flatMap(
      (page) => page.items?.map((item) => item.id) ?? [],
    ) ?? [];
  const ids = feedIds.includes(id) ? feedIds : [id];
  const index = ids.indexOf(id);
  const previousId = ids[index - 1] ?? "";
  const nextId = ids[index + 1] ?? "";

  const { createComment, isPending: isSending } = useCreateComment();
  const studentGate = useStudentGate();
  const { mutateAsync: updateComment, isPending: isUpdating } =
    useUpdateFeedComment();
  const {
    control,
    handleSubmit,
    reset,
    setFocus,
    formState: { isValid },
  } = useForm<CommentFormValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { content: "" },
    mode: "onChange",
  });
  const { mutateAsync: deletePost, isPending: isDeleting } =
    useDeleteFeedPost();
  const pagerRef = useRef<FlashListRef<string>>(null);
  const postReportRef = useRef<BottomSheetModal>(null);
  const likesRef = useRef<BottomSheetModal>(null);
  const shareRef = useRef<BottomSheetModal>(null);
  const isChatEnabled = useFeatureFlag("chat") === true;
  const commentReportRef = useRef<BottomSheetModal>(null);
  const [replyTo, setReplyTo] = useState<FeedComment | null>(null);
  const [editing, setEditing] = useState<FeedComment | null>(null);
  const commentsRef = useRef<FlashListRef<FeedComment>>(null);
  const scrollToFirstComment = () =>
    commentsRef.current?.scrollToIndex({ index: 0, animated: true });
  // while a sheet is open its own field owns the keyboard, so the comments and composer behind stay put
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const handleSheetDismiss = () => setIsSheetOpen(false);
  const [reportTarget, setReportTarget] = useState<FeedComment | null>(null);
  const isAuthor = Boolean(post && profile?.id === post.author.id);
  const [composerHeight, setComposerHeight] = useState(0);
  // a horizontal list doesn't stretch its pages, so each gets the pager's measured height
  const [pagerHeight, setPagerHeight] = useState(0);
  const handlePagerLayout = (event: LayoutChangeEvent) => {
    setPagerHeight(event.nativeEvent.layout.height);
  };
  const [isPagerDrawn, setIsPagerDrawn] = useState(false);
  const handlePagerLoad = () => setIsPagerDrawn(true);
  const { bottom: bottomInset } = useSafeAreaInsets();
  const handleComposerLayout = (event: LayoutChangeEvent) => {
    setComposerHeight(event.nativeEvent.layout.height);
  };

  const handleBackPress = () => router.back();
  // swaps the post in place (no navigation), so back still returns to the list
  const openPost = (postId: string) => {
    if (!postId || postId === id) return;
    router.setParams({ id: postId });
    handleCancel();
  };
  const handlePagerEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };
  const handlePageSettled = (event: NativeSyntheticEvent<NativeScrollEvent>) =>
    openPost(ids[Math.round(event.nativeEvent.contentOffset.x / width)] ?? "");
  // VoiceOver/TalkBack can't swipe the pager, so the title offers the same moves as actions
  const navigationActions = [
    ...(previousId
      ? [{ name: "previous", label: t("feed.previousPost") }]
      : []),
    ...(nextId ? [{ name: "next", label: t("feed.nextPost") }] : []),
  ];
  const handleNavigationAction = ({
    nativeEvent,
  }: AccessibilityActionEvent) => {
    const toNext = nativeEvent.actionName === "next";
    pagerRef.current?.scrollToIndex({ index: index + (toNext ? 1 : -1) });
    openPost(toNext ? nextId : previousId);
  };
  const handleEditPress = () =>
    router.push({ pathname: "/post/edit/[id]", params: { id } });
  // the comment field's keyboard would cover the sheet
  const handleReportPress = async () => {
    // freeze the screen only once the keyboard is gone, or the list and the composer miss it closing
    await KeyboardController.dismiss();
    setIsSheetOpen(true);
    postReportRef.current?.present();
  };
  const handleSharePress = () => {
    Keyboard.dismiss();
    shareRef.current?.present();
  };
  // the API shows the list to verified students only
  const handleLikesPress = () => {
    if (studentGate()) return;
    Keyboard.dismiss();
    likesRef.current?.present();
  };
  const handleCommentReport = async (comment: FeedComment) => {
    // freeze the screen only once the keyboard is gone, or the list and the composer miss it closing
    await KeyboardController.dismiss();
    setIsSheetOpen(true);
    setReportTarget(comment);
    commentReportRef.current?.present();
  };
  // the field either replies to, edits or adds a comment; picking one drops the other
  const handleCancel = () => {
    if (editing) reset({ content: "" }, { keepFieldsRef: true });
    setEditing(null);
    setReplyTo(null);
  };
  const handleReply = (comment: FeedComment) => {
    handleCancel();
    setReplyTo(comment);
    setFocus("content");
  };
  const handleEdit = (comment: FeedComment) => {
    setReplyTo(null);
    setEditing(comment);
    reset({ content: comment.content ?? "" }, { keepFieldsRef: true });
    setFocus("content");
  };
  const sendComment = async ({ content }: CommentFormValues) => {
    try {
      if (editing) await updateComment({ id: editing.id, content });
      else if (studentGate()) return;
      else {
        await createComment({
          id,
          content,
          replyToCommentId: replyTo?.id,
        });
        // a root comment goes first, at the top of the comments, maybe far above; a reply shows in its
        // thread. With none before it, the list has no first row yet and the comment shows under the post
        if (!replyTo && post?.commentsCount) scrollToFirstComment();
      }
      reset({ content: "" });
      setEditing(null);
      setReplyTo(null);
      // a new comment shows first in the list; a reply may land in a collapsed thread, an edit off screen
      if (editing || replyTo)
        toast.success(t(editing ? "app.saved" : "apiState.commentSent"));
    } catch (error) {
      toast.error(t(apiErrorKey(error)));
    }
  };
  const handleSendPress = () =>
    handleSubmit(sendComment, () =>
      captureAction(posthog, "comment_form", "validation_failed"),
    )();

  const confirmDelete = async () => {
    try {
      await deletePost(id);
      toast.success(t("apiState.postDeleted"));
      router.back();
    } catch {
      toast.error(t("apiState.error"));
    }
  };
  // the alert takes the field's focus and iOS gives it back after, so the keyboard would close and reopen
  const handleDeletePress = async () => {
    await KeyboardController.dismiss();
    UIAlert.show(
      t("apiState.deletePostTitle"),
      t("apiState.deletePostDescription"),
      [
        { text: t("postComposer.cancel"), style: "cancel" },
        { text: t("app.remove"), style: "destructive", onPress: confirmDelete },
      ],
    );
  };

  return (
    <UIPage>
      <View style={styles.screen}>
        <View style={styles.header}>
          <UIIconButton
            accessibilityRole="button"
            accessibilityLabel={t("app.back")}
            onPress={handleBackPress}
          >
            <Icon name="chevron-left" size={24} />
          </UIIconButton>
          {/* the current post's author beside Back, a placeholder while it loads, "Post" if it fails */}
          {isPostPending ? (
            <View style={[styles.grow, styles.authorSkeleton]}>
              <UISkeleton width={32} height={32} borderRadius={16} />
              <View style={styles.authorSkeletonText}>
                <UISkeleton width="50%" height={12} borderRadius={6} />
                <UISkeleton width="30%" height={10} borderRadius={5} />
              </View>
            </View>
          ) : post ? (
            <AuthorRow
              author={post.author}
              meta={postDate(
                { eventDate: null, createdAt: post.createdAt },
                i18n.resolvedLanguage ?? "en",
              )}
              disabled={Boolean(filters.authorId)}
              style={styles.grow}
              accessibilityActions={navigationActions}
              onAccessibilityAction={handleNavigationAction}
            />
          ) : (
            <UIText
              size="md"
              weight="semibold"
              style={styles.grow}
              accessibilityActions={navigationActions}
              onAccessibilityAction={handleNavigationAction}
            >
              {t("postComposer.post")}
            </UIText>
          )}
          {isAuthor ? (
            <UIIconButton
              accessibilityRole="button"
              accessibilityLabel={t("apiState.editPost")}
              onPress={handleEditPress}
            >
              <Icon name="pencil" size={20} />
            </UIIconButton>
          ) : null}
          {isAuthor ? (
            <UIIconButton
              accessibilityRole="button"
              accessibilityLabel={t("app.remove")}
              loading={isDeleting}
              onPress={handleDeletePress}
            >
              <Icon
                name="trash"
                size={20}
                uniProps={(theme) => ({ color: theme.colors.red })}
              />
            </UIIconButton>
          ) : null}
          {post && !isAuthor ? (
            <UIIconButton
              accessibilityRole="button"
              accessibilityLabel={t("report.post")}
              onPress={handleReportPress}
            >
              <Icon
                name="flag"
                size={20}
                uniProps={(theme) => ({ color: theme.colors.red })}
              />
            </UIIconButton>
          ) : null}
        </View>
        <View style={styles.grow} onLayout={handlePagerLayout}>
          {/* under the pager: FlashList keeps its pages transparent until it has measured them, so this shows
              through on those frames. The pager stays hidden until it has drawn (onLoad), then takes the
              skeleton's place in one frame: the two never show at once through the post's glass card */}
          {isPagerDrawn ? null : (
            <View style={styles.loading}>
              <PostPageSkeleton />
            </View>
          )}
          {/* waits for the list, so the pager opens on this post's page */}
          {pagerHeight && !isFeedPending ? (
            <FlashList
              ref={pagerRef}
              horizontal
              pagingEnabled
              onLoad={handlePagerLoad}
              style={styles.pager(isPagerDrawn)}
              data={ids}
              initialScrollIndex={index}
              onEndReached={handlePagerEndReached}
              // in screen widths, i.e. posts: the next feed page starts loading 5 posts before the end
              onEndReachedThreshold={5}
              keyExtractor={(postId) => postId}
              extraData={{ composerHeight, id }}
              // renders the neighbour pages before they scroll into view
              drawDistance={width}
              showsHorizontalScrollIndicator={false}
              // nested scroll views each need it, or a tap on Reply or Edit first closes the keyboard
              keyboardShouldPersistTaps="handled"
              onMomentumScrollEnd={handlePageSettled}
              renderItem={({ item }) => (
                // keyed so a page never shows another post's scroll position or summary state
                <PostPage
                  key={item}
                  id={item}
                  isCurrent={item === id && !isSheetOpen}
                  width={width}
                  height={pagerHeight}
                  composerHeight={composerHeight}
                  onReply={handleReply}
                  onEdit={handleEdit}
                  onReport={handleCommentReport}
                  onSharePress={isChatEnabled ? handleSharePress : undefined}
                  onLikesPress={handleLikesPress}
                  listRef={item === id ? commentsRef : undefined}
                />
              )}
            />
          ) : null}
        </View>
        {post ? (
          // UIPage already lifts the composer off the home indicator; above the keyboard that gap is dropped
          <KeyboardStickyView
            enabled={!isSheetOpen}
            offset={{ opened: bottomInset }}
            style={styles.composer}
            onLayout={handleComposerLayout}
          >
            <CommentComposer
              control={control}
              isSendDisabled={isSending || isUpdating || !isValid}
              isSending={isSending || isUpdating}
              onSendPress={handleSendPress}
              editingId={editing?.id}
              label={
                editing
                  ? t("apiState.editComment")
                  : replyTo
                    ? t("apiState.replyingTo", {
                        name:
                          authorName(replyTo.author) || t("apiState.student"),
                      })
                    : undefined
              }
              onCancel={handleCancel}
            />
          </KeyboardStickyView>
        ) : null}
      </View>
      <ReportSheet
        ref={postReportRef}
        targetId={id}
        targetType="post"
        onDismiss={handleSheetDismiss}
      />
      <PostLikesSheet ref={likesRef} postId={id} />
      {isChatEnabled ? (
        <ShareToChatSheet
          ref={shareRef}
          content={{ card: { itemType: "post", itemId: id } }}
        />
      ) : null}
      <ReportSheet
        ref={commentReportRef}
        targetId={reportTarget?.id ?? ""}
        targetType="comment"
        onDismiss={handleSheetDismiss}
      />
    </UIPage>
  );
}

const styles = StyleSheet.create((theme) => ({
  screen: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(10),
    height: theme.vs(44),
    marginTop: theme.vs(8),
    marginBottom: theme.vs(12),
    // 6 + the 40pt button's own 10pt edge puts the arrow and the flag 16pt in, in line with the post's text
    paddingHorizontal: theme.s(6),
  },
  // AuthorRow's avatar and two lines, while the post loads
  authorSkeleton: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  authorSkeletonText: {
    flex: 1,
    gap: theme.vs(6),
  },
  grow: {
    flex: 1,
  },
  // under the pager, with PostPage's side padding, so the skeleton doesn't shift when the page appears
  loading: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: theme.s(16),
  },
  // hidden, not unmounted, until drawn: FlashList measures and draws its pages only while mounted
  pager: (isDrawn: boolean) => ({ opacity: isDrawn ? 1 : 0 }),
  composer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.ink,
    paddingHorizontal: theme.s(16),
    paddingTop: theme.vs(8),
    paddingBottom: theme.vs(12),
  },
}));
