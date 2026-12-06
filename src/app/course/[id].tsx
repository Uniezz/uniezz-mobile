import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import { FlashList } from "@shopify/flash-list";
import { router, useLocalSearchParams } from "expo-router";
import { useFeatureFlag, usePostHog } from "posthog-react-native";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  Keyboard,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewProps,
  View,
} from "react-native";
import {
  KeyboardController,
  KeyboardChatScrollView,
  KeyboardStickyView,
  useKeyboardState,
} from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { ChatCardInput, CommentFormValues, CourseComment } from "@/@types";
import { ApiRequestError } from "@/api";
import { ShareToChatSheet } from "@/components/chat";
import { CommentComposer } from "@/components/feed";
import { ReportSheet } from "@/components/report";
import {
  CourseCommentItem,
  CourseFormSheet,
  RatingInput,
  StudyRow,
  StudyRowSkeleton,
} from "@/components/study";
import {
  useAddCourseComment,
  useCourseComments,
  useDeleteCourseComment,
  useCourse,
  useRateCourse,
  useCourseFiles,
  useDeleteStudyFile,
  useMyProfile,
  useOpenStudyFile,
} from "@/hooks";
import { commentSchema } from "@/schemas";
import {
  UIEmpty,
  Icon,
  UICollapsingHeader,
  UIGlass,
  UIIconButton,
  UIPage,
  UIQueryError,
  UIText,
  UISkeletonText,
  UIAlert,
} from "@/ui";
import {
  FILE_TYPES,
  HEADER_COMPACT_OFFSET,
  captureAction,
  apiErrorKey,
} from "@/utils";

const ThemedSymbol = withUnistyles(SymbolView, (theme) => ({
  tintColor: theme.colors.amber,
  size: theme.vs(18),
}));

// as on the post page: the keyboard pads the list instead of pushing it off screen, so all of it stays scrollable
const CommentsScrollView = (props: ScrollViewProps & { freeze?: boolean }) => {
  const { bottom } = useSafeAreaInsets();
  return <KeyboardChatScrollView {...props} offset={bottom} />;
};

// shortcut: shows the first page of files only; add "show more" once courses carry many files
export default function CourseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const posthog = usePostHog();
  const { data: course, isPending, isError, error, refetch } = useCourse(id);
  // removed, e.g. since a notification about it was sent
  const isGone = error instanceof ApiRequestError && error.status === 404;
  const { data: filePages } = useCourseFiles(id);
  const { openFile, openingId } = useOpenStudyFile();
  const { data: profile } = useMyProfile();
  const {
    mutateAsync: deleteFile,
    isPending: isDeletingFile,
    variables: deletingFileId,
  } = useDeleteStudyFile();
  const {
    data: commentPages,
    isPending: areCommentsPending,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useCourseComments(id);
  const {
    mutateAsync: rate,
    isPending: isRating,
    variables: rating,
  } = useRateCourse();
  const { mutateAsync: addComment, isPending: isSending } =
    useAddCourseComment();
  const {
    mutateAsync: deleteComment,
    isPending: isDeletingComment,
    variables: deletingCommentId,
  } = useDeleteCourseComment(id);
  const reportRef = useRef<BottomSheetModal>(null);
  // the course, or one of its files as notes, sent to a chat as a card
  const shareRef = useRef<BottomSheetModal>(null);
  const isChatEnabled = useFeatureFlag("chat") === true;
  const [sharedCard, setSharedCard] = useState<ChatCardInput>({
    itemType: "course",
    itemId: id,
  });
  const editRef = useRef<BottomSheetModal>(null);
  // the picked stars show while the rating saves, then the API's
  const myRating = (isRating ? rating?.rating : course?.myRating) ?? 0;
  // while a sheet is open its own field owns the keyboard, so the list and the field behind stay put
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const handleSheetDismiss = () => setIsSheetOpen(false);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [composerHeight, setComposerHeight] = useState(0);
  const [isHeaderCompact, setIsHeaderCompact] = useState(false);
  const isKeyboardVisible = useKeyboardState((state) => state.isVisible);
  const files = filePages?.pages[0]?.items ?? [];
  const comments =
    commentPages?.pages.flatMap((page) => page.items ?? []) ?? [];
  const {
    control,
    handleSubmit,
    reset,
    formState: { isValid },
  } = useForm<CommentFormValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { content: "" },
    mode: "onChange",
  });

  const showError = (error: unknown) => toast.error(t(apiErrorKey(error)));
  const handleBackPress = () => router.back();
  // the comment field's keyboard would cover the sheet
  const handleReportPress = async () => {
    // freeze the screen only once the keyboard is gone, or the list and the composer miss it closing
    await KeyboardController.dismiss();
    setIsSheetOpen(true);
    reportRef.current?.present();
  };
  const shareCard = (card: ChatCardInput) => {
    Keyboard.dismiss();
    setSharedCard(card);
    shareRef.current?.present();
  };
  const handleSharePress = () => shareCard({ itemType: "course", itemId: id });
  // someone else's comment: the second report sheet takes its id
  const commentReportRef = useRef<BottomSheetModal>(null);
  const [reportedCommentId, setReportedCommentId] = useState("");
  const handleCommentReportPress = async (comment: CourseComment) => {
    // freeze the screen only once the keyboard is gone, or the list and the composer miss it closing
    await KeyboardController.dismiss();
    setIsSheetOpen(true);
    setReportedCommentId(comment.id);
    commentReportRef.current?.present();
  };
  const handleEditPress = async () => {
    // freeze the screen only once the keyboard is gone, or the list and the composer miss it closing
    await KeyboardController.dismiss();
    setIsSheetOpen(true);
    editRef.current?.present();
  };
  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIsHeaderCompact(
      event.nativeEvent.contentOffset.y > HEADER_COMPACT_OFFSET,
    );
  };
  const handleHeaderLayout = (event: LayoutChangeEvent) => {
    setHeaderHeight(event.nativeEvent.layout.height);
  };
  const handleComposerLayout = (event: LayoutChangeEvent) => {
    setComposerHeight(event.nativeEvent.layout.height);
  };
  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };
  const handleRatingChange = async (value: number) => {
    try {
      await rate({ id, rating: value });
    } catch (error) {
      showError(error);
    }
  };
  const handleSendPress = handleSubmit(
    async ({ content }) => {
      try {
        await addComment({ id, content });
        reset();
      } catch (error) {
        showError(error);
      }
    },
    () => captureAction(posthog, "course_comment_form", "validation_failed"),
  );
  const handleDeletePress = (comment: CourseComment) => {
    // one at a time: the comment being deleted spins
    if (isDeletingComment) return;
    const confirmDelete = () =>
      deleteComment(comment.id).catch(() => toast.error(t("apiState.error")));
    UIAlert.show(t("study.deleteCommentTitle"), undefined, [
      { text: t("postComposer.cancel"), style: "cancel" },
      { text: t("app.remove"), style: "destructive", onPress: confirmDelete },
    ]);
  };

  const headerActions = course ? (
    <>
      {course.isMine ? (
        <UIIconButton
          accessibilityRole="button"
          accessibilityLabel={t("study.editCourse")}
          onPress={handleEditPress}
        >
          <Icon name="pencil" size={20} />
        </UIIconButton>
      ) : null}
      {isChatEnabled ? (
        <UIIconButton
          accessibilityRole="button"
          accessibilityLabel={t("chat.sendToChat")}
          onPress={handleSharePress}
        >
          <Icon name="send" size={20} />
        </UIIconButton>
      ) : null}
      <UIIconButton
        accessibilityRole="button"
        accessibilityLabel={t("report.course")}
        onPress={handleReportPress}
      >
        <Icon name="flag" size={20} />
      </UIIconButton>
    </>
  ) : null;

  return (
    <UIPage>
      <UICollapsingHeader
        title={course?.name ?? ""}
        isCompact={isHeaderCompact || (isKeyboardVisible && !isSheetOpen)}
        onBackPress={handleBackPress}
        backLabel={t("app.back")}
        actions={headerActions}
        onLayout={handleHeaderLayout}
      />
      <FlashList
        renderScrollComponent={CommentsScrollView}
        // FlashList forwards these to its scroll component; a typed prop for it doesn't exist
        overrideProps={{ freeze: isSheetOpen }}
        keyboardShouldPersistTaps="handled"
        data={course ? comments : []}
        keyExtractor={(comment) => comment.id}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list(headerHeight, composerHeight)}
        onEndReached={handleEndReached}
        ListHeaderComponent={
          isPending ? (
            <StudyRowSkeleton />
          ) : isGone ? (
            <UIEmpty message={t("apiState.unavailable")} />
          ) : isError ? (
            <UIQueryError message={t("apiState.error")} onRetry={refetch} />
          ) : (
            <View style={styles.page}>
              <UIGlass radius={16} style={styles.card}>
                <View style={styles.meta}>
                  <UIText weight="semibold">{course.faculty}</UIText>
                </View>
                {course.description ? (
                  <UIText color="soft" style={styles.description}>
                    {course.description}
                  </UIText>
                ) : null}
                <View style={styles.stats}>
                  <View
                    accessible
                    accessibilityLabel={t("study.difficultyValue", {
                      difficulty: course.difficulty,
                    })}
                    style={styles.stat}
                  >
                    <UIText size="xs" color="secondary">
                      {t("study.difficulty")}
                    </UIText>
                    <View style={styles.flames}>
                      {Array.from({ length: 5 }, (_, index) => (
                        <ThemedSymbol
                          key={index}
                          name={{
                            ios: "flame.fill",
                            android: "local_fire_department",
                            web: "local_fire_department",
                          }}
                          style={styles.flame(index < course.difficulty)}
                        />
                      ))}
                    </View>
                  </View>
                  <View style={styles.stat}>
                    <UIText size="xs" color="secondary">
                      {t("study.averageRating")}
                    </UIText>
                    <UIText weight="semibold">
                      {course.ratingAverage > 0 ? (
                        <>
                          <UIText style={styles.star}>★ </UIText>
                          {t("study.ratingSummary", {
                            rating: course.ratingAverage.toFixed(1),
                            votes: course.ratingCount,
                          })}
                        </>
                      ) : (
                        t("study.noRatings")
                      )}
                    </UIText>
                  </View>
                </View>
                <View style={styles.myRating}>
                  <UIText size="sm" color="secondary">
                    {t("study.yourRating")}
                  </UIText>
                  <RatingInput
                    value={myRating}
                    isClearable
                    onChange={handleRatingChange}
                    disabled={isRating}
                    size="compact"
                  />
                </View>
              </UIGlass>
              {files.length ? (
                <View style={styles.section}>
                  <UIText size="md" weight="semibold">
                    {t("study.files")}
                  </UIText>
                  {files.map((file) => {
                    const label = FILE_TYPES[file.type];
                    const handlePress = () => openFile(file.id);
                    const handleFileSharePress = () =>
                      shareCard({ itemType: "notes", itemId: file.id });
                    const handleFileDeletePress = () => {
                      // one at a time: the file being deleted spins
                      if (isDeletingFile) return;
                      const confirmDelete = async () => {
                        try {
                          await deleteFile(file.id);
                          toast.success(t("study.fileDeleted"));
                        } catch {
                          toast.error(t("apiState.error"));
                        }
                      };
                      UIAlert.show(
                        t("study.deleteFileTitle"),
                        t("study.deleteFileDescription"),
                        [
                          { text: t("postComposer.cancel"), style: "cancel" },
                          {
                            text: t("app.remove"),
                            style: "destructive",
                            onPress: confirmDelete,
                          },
                        ],
                      );
                    };
                    return (
                      <StudyRow
                        key={file.id}
                        title={file.title}
                        subtitle={t(label)}
                        onPress={handlePress}
                        isLoading={openingId === file.id}
                        action={
                          <View style={styles.fileActions}>
                            {file.authorId === profile?.id ? (
                              <UIIconButton
                                accessibilityRole="button"
                                accessibilityLabel={t("study.deleteFile")}
                                loading={
                                  isDeletingFile && deletingFileId === file.id
                                }
                                onPress={handleFileDeletePress}
                              >
                                <Icon
                                  name="trash"
                                  size={20}
                                  uniProps={(theme) => ({
                                    color: theme.colors.red,
                                  })}
                                />
                              </UIIconButton>
                            ) : null}
                            {isChatEnabled ? (
                              <UIIconButton
                                accessibilityRole="button"
                                accessibilityLabel={t("chat.sendToChat")}
                                onPress={handleFileSharePress}
                              >
                                <Icon name="send" size={20} />
                              </UIIconButton>
                            ) : null}
                          </View>
                        }
                      />
                    );
                  })}
                </View>
              ) : null}
              <UIText size="md" weight="semibold">
                {t("study.comments")}
              </UIText>
              {areCommentsPending ? <UISkeletonText count={3} /> : null}
              {!areCommentsPending && comments.length === 0 ? (
                <UIEmpty message={t("study.noComments")} />
              ) : null}
            </View>
          )
        }
        ListFooterComponent={isFetchingNextPage ? <UISkeletonText /> : null}
        renderItem={({ item }) => (
          <CourseCommentItem
            comment={item}
            onDeletePress={handleDeletePress}
            onReportPress={handleCommentReportPress}
            isDeleting={isDeletingComment && deletingCommentId === item.id}
          />
        )}
      />
      {course ? (
        // absolute, so UIPage's bottom padding doesn't reach it: lifted off the home indicator or
        // Android's navigation buttons while closed, and right on the keyboard while open
        <KeyboardStickyView
          enabled={!isSheetOpen}
          offset={{ closed: -bottomInset }}
          style={styles.composer}
          onLayout={handleComposerLayout}
        >
          <CommentComposer
            control={control}
            isSendDisabled={isSending || !isValid}
            onSendPress={handleSendPress}
          />
        </KeyboardStickyView>
      ) : null}
      <ReportSheet
        ref={reportRef}
        targetId={id}
        targetType="course"
        onDismiss={handleSheetDismiss}
      />
      {isChatEnabled ? (
        <ShareToChatSheet ref={shareRef} content={{ card: sharedCard }} />
      ) : null}
      <ReportSheet
        ref={commentReportRef}
        targetId={reportedCommentId}
        targetType="course_comment"
        onDismiss={handleSheetDismiss}
      />
      {course?.isMine ? (
        <CourseFormSheet
          ref={editRef}
          course={course}
          onDismiss={handleSheetDismiss}
        />
      ) : null}
    </UIPage>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  // UIPage already pads the status bar; the rest of the header height is added here
  list: (headerHeight: number, composerHeight: number) => ({
    paddingTop: Math.max(headerHeight - rt.insets.top, 0),
    paddingHorizontal: theme.s(16),
    paddingBottom: composerHeight + theme.vs(16),
  }),
  page: {
    paddingBottom: theme.vs(4),
    gap: theme.vs(16),
  },
  card: {
    padding: theme.s(16),
    gap: theme.vs(14),
  },
  meta: { gap: theme.vs(2) },
  description: { lineHeight: theme.vs(22) },
  // difficulty and rating side by side, set off from the text by a hairline
  stats: {
    flexDirection: "row",
    gap: theme.s(16),
    paddingTop: theme.vs(14),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.white10,
  },
  stat: { flex: 1, gap: theme.vs(4) },
  flames: { flexDirection: "row", gap: theme.s(2) },
  flame: (filled: boolean) => ({ opacity: filled ? 1 : 0.25 }),
  star: { color: theme.colors.amber },
  myRating: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: theme.vs(14),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.white10,
  },
  section: { gap: theme.vs(4) },
  fileActions: { flexDirection: "row", gap: theme.s(8) },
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
