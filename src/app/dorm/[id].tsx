import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { FlashList } from "@shopify/flash-list";
import * as WebBrowser from "expo-web-browser";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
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
import type { DormPageRow } from "@/@types";
import {
  DormPageSkeleton,
  DormPhotosSkeleton,
  DormReviewForm,
  DormReviewItem,
  DormReviewSkeleton,
} from "@/components/housing";
import { ReportSheet } from "@/components/report";
import { StudyRating } from "@/components/study";
import {
  useDeleteMyDormReview,
  useStudentGate,
  useDorm,
  useDormGoogleReviews,
  useDormPhotos,
  useDormReviews,
  useProposeDormPhoto,
} from "@/hooks";
import {
  Icon,
  UIAlert,
  UICollapsingHeader,
  UIEmpty,
  UIIconButton,
  UIImage,
  UIPage,
  UIPressable,
  UIQueryError,
  UIText,
} from "@/ui";
import {
  dormPriceRange,
  formatCompactCount,
  HEADER_COMPACT_OFFSET,
  previewImages,
} from "@/utils";

// as on the professor page: the keyboard pads the list instead of pushing it off screen
const ReviewsScrollView = (props: ScrollViewProps & { freeze?: boolean }) => {
  const { bottom } = useSafeAreaInsets();
  return <KeyboardChatScrollView {...props} offset={bottom} />;
};

// a dorm's page: its photos, the card from the list, its description, address and prices, then the
// students' reviews and those from Google Maps. Your review is changed in the form pinned at the bottom
export default function DormScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const { data: dorm, isPending, isError, refetch } = useDorm(id);
  const { data: photoPage, isPending: arePhotosPending } = useDormPhotos(id);
  const { data: googlePage } = useDormGoogleReviews(id);
  const {
    data: reviewPages,
    isPending: areReviewsPending,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useDormReviews(id);
  const { deleteReview, isPending: isDeletingReview } =
    useDeleteMyDormReview(id);
  const { proposePhoto, isPending: isProposing } = useProposeDormPhoto(id);
  const reportRef = useRef<BottomSheetModal>(null);
  const studentGate = useStudentGate();
  const [reportedReviewId, setReportedReviewId] = useState("");
  // while a sheet is open its own field owns the keyboard, so the list and the form behind stay put
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const handleSheetDismiss = () => setIsSheetOpen(false);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [isHeaderCompact, setIsHeaderCompact] = useState(false);
  const isKeyboardVisible = useKeyboardState((state) => state.isVisible);
  const photoUrls = (photoPage?.items ?? []).map(({ url }) => url);
  const googleReviews = googlePage?.items ?? [];
  const reviews = reviewPages?.pages.flatMap((page) => page.items ?? []) ?? [];
  const myReview = reviews.find((item) => item.isMine);
  // one list: the students' reviews, then, once all of them are in, Google's apart under their heading
  const rows: DormPageRow[] = dorm
    ? [
        ...reviews.map((review) => ({ type: "review" as const, review })),
        // after the students' have loaded, so theirs never push Google's down
        ...(googleReviews.length && !areReviewsPending && !hasNextPage
          ? [
              { type: "googleHeading" as const },
              ...googleReviews.map((review) => ({
                type: "google" as const,
                review,
              })),
            ]
          : []),
      ]
    : [];
  const price = dorm ? dormPriceRange(dorm, t) : "";
  const pricesCheckedOn = dorm?.pricesCheckedOn
    ? new Intl.DateTimeFormat(i18n.resolvedLanguage, {
        dateStyle: "medium",
      }).format(new Date(dorm.pricesCheckedOn))
    : "";

  const handleBackPress = () => router.back();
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
  const handleMapPress = async () => {
    if (!dorm?.googleMapsUrl) return;
    try {
      await WebBrowser.openBrowserAsync(dorm.googleMapsUrl);
    } catch {
      toast.error(t("apiState.error"));
    }
  };
  const handleDeletePress = () => {
    const confirmDelete = async () => {
      try {
        await deleteReview();
        toast.success(t("study.reviewDeleted"));
      } catch {
        toast.error(t("apiState.error"));
      }
    };
    UIAlert.show(
      t("study.deleteReviewTitle"),
      t("study.deleteReviewDescription"),
      [
        { text: t("postComposer.cancel"), style: "cancel" },
        { text: t("app.remove"), style: "destructive", onPress: confirmDelete },
      ],
    );
  };
  const handleReportPress = async (reviewId: string) => {
    if (studentGate("guest.reasonReport", true)) return;
    // the review field's keyboard would cover the sheet; freeze the screen only once it is gone
    await KeyboardController.dismiss();
    setIsSheetOpen(true);
    setReportedReviewId(reviewId);
    reportRef.current?.present();
  };

  const handleProposePress = () => {
    if (studentGate("guest.reasonPhoto")) return;
    return proposePhoto();
  };

  // a student may propose a photo; it shows here once a moderator approves it
  const headerActions = dorm ? (
    <UIIconButton
      accessibilityRole="button"
      accessibilityLabel={t("housing.proposePhoto")}
      loading={isProposing}
      onPress={handleProposePress}
    >
      <Icon name="camera" size={20} />
    </UIIconButton>
  ) : null;

  const details = dorm ? (
    <View style={styles.page}>
      {/* the photos come apart from the dorm: their place is held, so the page below does not jump */}
      {arePhotosPending ? <DormPhotosSkeleton /> : null}
      {photoUrls.length ? (
        // virtualized: up to 30 photos, only those near the screen mount and download
        <FlashList
          horizontal
          data={photoUrls}
          keyExtractor={(url) => url}
          showsHorizontalScrollIndicator={false}
          // a horizontal FlashList takes its height from its box, not its items
          style={styles.photoList}
          contentContainerStyle={styles.photos}
          renderItem={({ item: url, index }) => (
            <UIPressable
              accessibilityRole="imagebutton"
              accessibilityLabel={t("app.openImage")}
              onPress={() => previewImages(photoUrls, index)}
              style={styles.photo}
            >
              <UIImage
                source={{ uri: url }}
                fallback={undefined}
                contentFit="cover"
                style={StyleSheet.absoluteFill}
              />
            </UIPressable>
          )}
        />
      ) : null}
      <View style={styles.about}>
        {price ? (
          <UIText size="sm" weight="semibold" color="soft">
            {price}
          </UIText>
        ) : null}
        {pricesCheckedOn ? (
          <UIText size="sm" color="secondary">
            {t("housing.pricesCheckedOn", { date: pricesCheckedOn })}
          </UIText>
        ) : null}
        {dorm.address ? (
          <UIPressable
            accessibilityRole={dorm.googleMapsUrl ? "link" : "text"}
            disabled={!dorm.googleMapsUrl}
            onPress={handleMapPress}
            style={styles.address}
          >
            <Icon name="map-pin" size={16} />
            <UIText size="sm" color="soft" style={styles.grow}>
              {dorm.address}
            </UIText>
          </UIPressable>
        ) : null}
        {dorm.description ? (
          <UIText color="soft">{dorm.description}</UIText>
        ) : null}
        {/* the students' average beside their reviews; the name, photos and address are above already */}
        <View style={styles.reviewsHeading}>
          <UIText size="md" weight="semibold" style={styles.grow}>
            {t("study.reviews")}
          </UIText>
          <StudyRating
            key={dorm.id}
            rating={dorm.ratingAverage}
            ratingCount={dorm.ratingCount}
            isRatedByMe={(dorm.myRating ?? 0) > 0}
          />
        </View>
        {areReviewsPending ? <DormReviewSkeleton count={3} /> : null}
        {!areReviewsPending && reviews.length === 0 ? (
          <UIEmpty message={t("study.noReviews")} />
        ) : null}
      </View>
    </View>
  ) : null;

  return (
    <UIPage>
      <UICollapsingHeader
        title={dorm?.name ?? ""}
        isCompact={isHeaderCompact || (isKeyboardVisible && !isSheetOpen)}
        onBackPress={handleBackPress}
        backLabel={t("app.back")}
        onLayout={handleHeaderLayout}
        actions={headerActions}
      />
      <FlashList
        renderScrollComponent={ReviewsScrollView}
        // FlashList forwards these to its scroll component; a typed prop for it doesn't exist
        overrideProps={{ freeze: isSheetOpen }}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        data={rows}
        keyExtractor={(row) =>
          row.type === "googleHeading"
            ? row.type
            : `${row.type}:${row.review.id}`
        }
        getItemType={(row) => row.type}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list(headerHeight)}
        onEndReached={handleEndReached}
        ListHeaderComponent={
          isPending ? (
            <DormPageSkeleton />
          ) : isError ? (
            <UIQueryError message={t("apiState.error")} onRetry={refetch} />
          ) : (
            details
          )
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <View style={styles.item}>
              <DormReviewSkeleton />
            </View>
          ) : null
        }
        renderItem={({ item: row }) =>
          row.type === "googleHeading" ? (
            // Google's average beside its reviews, as the students' beside theirs
            <View style={[styles.reviewsHeading, styles.googleHeading]}>
              <UIText size="md" weight="semibold" style={styles.grow}>
                {t("housing.googleReviews")}
              </UIText>
              {dorm?.googleRating ? (
                <View
                  accessible
                  accessibilityLabel={t("study.ratingLabel", {
                    rating: dorm.googleRating.toFixed(1),
                    count: dorm.googleReviewCount ?? 0,
                  })}
                  style={styles.googleRating}
                >
                  <Icon
                    name="star-filled"
                    size={16}
                    uniProps={(theme) => ({ color: theme.colors.amber })}
                  />
                  <UIText weight="semibold">
                    {dorm.googleRating.toFixed(1)}
                  </UIText>
                  <UIText size="sm" color="secondary">
                    ({formatCompactCount(dorm.googleReviewCount ?? 0)})
                  </UIText>
                </View>
              ) : null}
            </View>
          ) : row.type === "google" ? (
            <View style={styles.item}>
              <DormReviewItem
                id={row.review.id}
                rating={row.review.rating}
                content={row.review.content}
                date={row.review.publishedAt}
              />
            </View>
          ) : (
            <View style={styles.item}>
              <DormReviewItem
                id={row.review.id}
                rating={row.review.rating}
                content={row.review.content}
                date={row.review.updatedAt}
                // yours is changed in the form below, and is not yours to report
                onReportPress={
                  row.review.isMine ? undefined : handleReportPress
                }
              />
            </View>
          )
        }
      />
      {dorm ? (
        // under the list, so the list ends above it; UIPage lifts it off the home indicator or Android's
        // navigation buttons, and that gap is dropped while it rides the keyboard
        <KeyboardStickyView
          enabled={!isSheetOpen}
          offset={{ opened: bottomInset }}
          style={styles.form}
        >
          <DormReviewForm
            // a new form when your saved review changes, so it starts from it
            key={myReview?.updatedAt ?? ""}
            dormId={id}
            myReview={myReview}
            onDeletePress={handleDeletePress}
            isDeleting={isDeletingReview}
          />
        </KeyboardStickyView>
      ) : null}
      <ReportSheet
        ref={reportRef}
        targetId={reportedReviewId}
        targetType="dorm_review"
        onDismiss={handleSheetDismiss}
      />
    </UIPage>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  // UIPage already pads the status bar; the rest of the header height is added here
  list: (headerHeight: number) => ({
    paddingTop: Math.max(headerHeight - rt.insets.top, 0),
    paddingBottom: theme.vs(16),
  }),
  page: {
    paddingBottom: theme.vs(12),
    gap: theme.vs(12),
  },
  photoList: { height: theme.vs(165) },
  // FlashList ignores gap: each photo keeps its own spacing
  photos: {
    paddingLeft: theme.s(16),
    paddingRight: theme.s(8),
  },
  photo: {
    width: theme.vs(220),
    aspectRatio: 4 / 3,
    marginRight: theme.s(8),
    borderRadius: theme.vs(14),
    overflow: "hidden",
    backgroundColor: theme.colors.white5,
  },
  // the dorm card sits 4pt from the screen edges, like the professor card
  inset: {
    paddingHorizontal: theme.s(4),
  },
  // the text under the card lines up with the reviews, 16pt from the screen edges
  about: {
    paddingHorizontal: theme.s(16),
    gap: theme.vs(10),
  },
  address: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
  },
  grow: { flex: 1 },
  googleRating: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
  },
  reviewsHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
  },
  googleHeading: {
    paddingHorizontal: theme.s(16),
    paddingBottom: theme.vs(12),
  },
  // reviews stay 16pt from the screen edges, as plain rows do
  item: {
    paddingBottom: theme.vs(18),
    paddingHorizontal: theme.s(16),
  },
  // opaque: riding the keyboard, it covers the list's bottom, which stays put
  form: {
    backgroundColor: theme.colors.ink,
    paddingHorizontal: theme.s(16),
    paddingTop: theme.vs(12),
    paddingBottom: theme.vs(12),
  },
}));
