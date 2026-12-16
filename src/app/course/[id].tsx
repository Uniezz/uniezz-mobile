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
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { ChatCardInput, CommentFormValues, CourseComment } from "@/@types";
import { ApiRequestError } from "@/api";
import { ShareToChatSheet } from "@/components/chat";
import { CommentComposer } from "@/components/feed";
import { ReportSheet } from "@/components/report";
import {
  CourseCommentItem,
  CourseFileTile,
  CourseFormSheet,
  CourseFilesSheet,
  RatingInput,
  StudyDifficulty,
  StudyRating,
  StudyUniversity,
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
  useStudentGate,
  useOpenStudyFile,
} from "@/hooks";
import { useSession } from "@/contexts";
import { commentSchema } from "@/schemas";
import {
  UIEmpty,
  Icon,
  UIButton,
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
  HEADER_COMPACT_OFFSET,
  captureAction,
  apiErrorKey,
  projectRating,
  previewImages,
  canUploadCourseMaterial,
  studyImageUrls,
  STUDY_IMAGE_URL,
} from "@/utils";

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
  const {
    data: filePages,
    fetchNextPage: fetchMoreFiles,
    hasNextPage: hasMoreFiles,
    isFetchingNextPage: isFetchingMoreFiles,
    isStale: areFilesStale,
    refetch: refetchFiles,
  } = useCourseFiles(id);
  const { openFile, openingId } = useOpenStudyFile();
  const { data: profile } = useMyProfile();
  const { isGuest } = useSession();
  const studentGate = useStudentGate();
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
  // a guest has no chats to send to
  const isChatEnabled = useFeatureFlag("chat") === true && !isGuest;
  const [sharedCard, setSharedCard] = useState<ChatCardInput>({
    itemType: "course",
    itemId: id,
  });
  const editRef = useRef<BottomSheetModal>(null);
  const filesRef = useRef<BottomSheetModal>(null);
  // any student of the course's university adds files, not only its author
  const canAddFiles =
    !!course && canUploadCourseMaterial(profile, course.universityId);
  // the picked stars show while the rating saves, then the API's
  const myRating = (isRating ? rating?.rating : course?.myRating) ?? 0;
  // the average and count follow the tap too, not the API's answer a moment later
  const shownRating =
    isRating && rating && course
      ? projectRating(course, rating.rating)
      : course;
  // while a sheet is open its own field owns the keyboard, so the list and the field behind stay put
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const handleSheetDismiss = () => setIsSheetOpen(false);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [isHeaderCompact, setIsHeaderCompact] = useState(false);
  const isKeyboardVisible = useKeyboardState((state) => state.isVisible);
  const files = filePages?.pages.flatMap((page) => page.items ?? []) ?? [];
  const handleMoreFilesPress = () => fetchMoreFiles();
  // a photo opens in the viewer with the course's other photos, as a chat album; a PDF in the preview
  const openCourseFile = async (fileId: string, url: string | null) => {
    if (!url || !STUDY_IMAGE_URL.test(url)) return openFile(fileId);
    // links last 10 minutes on the API; the list goes stale after one, so a stale one is fetched again
    const { data } = areFilesStale ? await refetchFiles() : { data: filePages };
    const fresh = data?.pages.flatMap((page) => page.items ?? []) ?? [];
    const index = fresh.findIndex((item) => item.id === fileId);
    previewImages(
      studyImageUrls(fresh),
      Math.max(0, studyImageUrls(fresh.slice(0, index)).length),
    );
  };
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
    if (studentGate("guest.reasonReport", true)) return;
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
    if (studentGate("guest.reasonReport", true)) return;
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
  const handleAddFilesPress = async () => {
    if (studentGate("guest.reasonFile")) return;
    await KeyboardController.dismiss();
    setIsSheetOpen(true);
    filesRef.current?.present();
  };
  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIsHeaderCompact(
      event.nativeEvent.contentOffset.y > HEADER_COMPACT_OFFSET,
    );
  };
  const handleHeaderLayout = (event: LayoutChangeEvent) => {
    setHeaderHeight(event.nativeEvent.layout.height);
  };
  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };
  const handleRatingChange = async (value: number) => {
    if (studentGate("guest.reasonRate")) return;
    try {
      await rate({ id, rating: value });
    } catch (error) {
      showError(error);
    }
  };
  const handleSendPress = handleSubmit(
    async ({ content }) => {
      // a guest writes freely; sending asks them to sign in
      if (studentGate("guest.reasonComment")) return;
      try {
        await addComment({ id, content });
        reset();
      } catch (error) {
        showError(error);
      }
    },
    () => captureAction(posthog, "course_comment_form", "validation_failed"),
  );
  // the alert takes the field's focus and iOS gives it back after, so the keyboard would close and reopen
  const handleDeletePress = async (comment: CourseComment) => {
    // one at a time: the comment being deleted spins
    if (isDeletingComment) return;
    await KeyboardController.dismiss();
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
          <Icon name="share" size={20} />
        </UIIconButton>
      ) : null}
      <UIIconButton
        accessibilityRole="button"
        accessibilityLabel={t("report.course")}
        onPress={handleReportPress}
      >
        <Icon
          name="flag"
          size={20}
          uniProps={(theme) => ({ color: theme.colors.red })}
        />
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
        contentContainerStyle={styles.list(headerHeight)}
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
                <View style={styles.header}>
                  <View style={styles.meta}>
                    <StudyUniversity
                      universityId={course.universityId}
                      detail={course.faculty}
                      numberOfLines={2}
                    />
                    <StudyDifficulty difficulty={course.difficulty} />
                  </View>
                  <StudyRating
                    key={course.id}
                    rating={shownRating?.ratingAverage ?? 0}
                    ratingCount={shownRating?.ratingCount ?? 0}
                    isRatedByMe={myRating > 0}
                  />
                </View>
                {course.description ? (
                  <UIText color="soft" style={styles.description}>
                    {course.description}
                  </UIText>
                ) : null}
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
              {files.length || canAddFiles ? (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <UIText size="md" weight="semibold">
                      {t("study.files")}
                    </UIText>
                    {canAddFiles ? (
                      <UIIconButton
                        accessibilityRole="button"
                        accessibilityLabel={t("study.addFiles")}
                        size="sm"
                        onPress={handleAddFilesPress}
                      >
                        <Icon name="plus" size={18} />
                      </UIIconButton>
                    ) : null}
                  </View>
                  <View style={styles.fileGrid}>
                    {files.map((file) => {
                      // a guest gets no file link: opening one needs a student
                      const handlePress = () =>
                        studentGate("guest.reasonFile", true) ||
                        openCourseFile(file.id, file.url);
                      const handleFileSharePress = () =>
                        shareCard({ itemType: "notes", itemId: file.id });
                      const handleFileDeletePress = async () => {
                        // one at a time: the file being deleted spins
                        if (isDeletingFile) return;
                        await KeyboardController.dismiss();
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
                        <CourseFileTile
                          key={file.id}
                          file={file}
                          onPress={handlePress}
                          isLoading={openingId === file.id}
                          actions={
                            <>
                              {file.authorId === profile?.id ? (
                                <UIIconButton
                                  accessibilityRole="button"
                                  accessibilityLabel={t("study.deleteFile")}
                                  size="sm"
                                  glass
                                  loading={
                                    isDeletingFile && deletingFileId === file.id
                                  }
                                  onPress={handleFileDeletePress}
                                >
                                  <Icon
                                    name="trash"
                                    size={16}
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
                                  size="sm"
                                  glass
                                  onPress={handleFileSharePress}
                                >
                                  <Icon name="share" size={16} />
                                </UIIconButton>
                              ) : null}
                            </>
                          }
                        />
                      );
                    })}
                  </View>
                  {/* the grid sits above the comments, whose scroll pages them: the files page on a tap */}
                  {hasMoreFiles ? (
                    <UIButton
                      type="ghost"
                      size="rg"
                      radius="sm"
                      loading={isFetchingMoreFiles}
                      onPress={handleMoreFilesPress}
                    >
                      <UIText weight="semibold">
                        {t("apiState.loadMore")}
                      </UIText>
                    </UIButton>
                  ) : null}
                </View>
              ) : null}
              <UIText size="md" weight="semibold" style={styles.inset}>
                {t("study.comments")}
              </UIText>
              {areCommentsPending ? (
                <View style={styles.inset}>
                  <UISkeletonText count={3} />
                </View>
              ) : null}
              {!areCommentsPending && comments.length === 0 ? (
                <UIEmpty message={t("study.noComments")} />
              ) : null}
            </View>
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
            <CourseCommentItem
              comment={item}
              onDeletePress={handleDeletePress}
              onReportPress={handleCommentReportPress}
              isDeleting={isDeletingComment && deletingCommentId === item.id}
            />
          </View>
        )}
      />
      {course ? (
        // under the list, so the list ends above it; UIPage lifts it off the home indicator or Android's
        // navigation buttons, and that gap is dropped while it rides the keyboard
        <KeyboardStickyView
          enabled={!isSheetOpen}
          offset={{ opened: bottomInset }}
          style={styles.composer}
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
      {canAddFiles ? (
        <CourseFilesSheet
          ref={filesRef}
          courseId={id}
          onDismiss={handleSheetDismiss}
        />
      ) : null}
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
  list: (headerHeight: number) => ({
    paddingTop: Math.max(headerHeight - rt.insets.top, 0),
    // cards sit 4pt from the screen edges, like the feed
    paddingHorizontal: theme.s(4),
    paddingBottom: theme.vs(16),
  }),
  // rows, section titles and their skeletons stay 16pt from the screen edges, as plain rows do
  inset: { paddingHorizontal: theme.s(12) },

  page: {
    paddingBottom: theme.vs(4),
    gap: theme.vs(16),
  },
  card: {
    padding: theme.s(16),
    gap: theme.vs(14),
  },
  header: { flexDirection: "row", alignItems: "center", gap: theme.s(12) },
  meta: { flex: 1, gap: theme.vs(3) },
  description: { lineHeight: theme.vs(22) },
  myRating: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  section: { gap: theme.vs(4) },
  // the files heading, with the add button at its end
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.s(12),
  },
  // two tiles a row, each 48% wide, the rest between them
  fileGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: theme.vs(14),
  },
  // opaque: riding the keyboard, it covers the list's bottom, which stays put
  composer: {
    backgroundColor: theme.colors.ink,
    paddingHorizontal: theme.s(16),
    paddingTop: theme.vs(8),
    paddingBottom: theme.vs(12),
  },
}));
