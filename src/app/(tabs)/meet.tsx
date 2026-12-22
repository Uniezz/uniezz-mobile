import {
  useBottomSheetModal,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import { router, useLocalSearchParams } from "expo-router";
import { useFeatureFlag } from "posthog-react-native";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import {
  initialWindowMetrics,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import * as Haptics from "expo-haptics";
import type {
  CandidateAction,
  ConnectionFilterValues,
  ConnectionPreferencesFormValues,
} from "@/@types";
import {
  ConnectionFilters,
  ConnectionPreferencesForm,
  DiscoverDeck,
  MatchToast,
} from "@/components/meet";
import { ReportSheet } from "@/components/report";
import {
  useActOnCandidate,
  useCoinRate,
  useStudentGate,
  useConnectionPreferences,
  useDiscoverCards,
  useMyProfile,
  useOpenDirectChat,
  useUpdateConnectionPreferences,
} from "@/hooks";
import { ProfileButton } from "@/components/profile";
import { useSession } from "@/contexts";
import {
  UIPressable,
  Icon,
  UIEmpty,
  UIFormSheet,
  UIIconButton,
  UIPage,
  UIQueryError,
  UISkeleton,
  UIText,
  UITextReveal,
} from "@/ui";
import {
  connectionFiltersSchema,
  connectionPreferencesSchema,
} from "@/schemas";
import {
  CONNECTION_MODES,
  DAILY_LIKE_LIMIT,
  INITIAL_CONNECTION_FILTERS,
  toDiscoverFilters,
  toPreferencesValues,
  apiErrorKey,
  authorName,
} from "@/utils";
import { useHapticsStore } from "@/store/hapticsStore";

export default function MeetScreen() {
  const { t } = useTranslation();
  // inside a tab the bottom inset is the native tab bar's real height, which Display Zoom makes taller.
  // Its first frame still holds the window's inset, so the deck waits a frame instead of jumping up
  const { bottom: tabBarInset } = useSafeAreaInsets();
  const isTabBarMeasured =
    Platform.OS !== "ios" ||
    tabBarInset > (initialWindowMetrics?.insets.bottom ?? 0);
  const reportRef = useRef<BottomSheetModal>(null);
  const filtersRef = useRef<BottomSheetModal>(null);
  // the mode lives in the route, so a superlike's notification opens the deck it came from
  const { mode: routeMode } = useLocalSearchParams<{ mode?: string }>();
  const [mode, modeLabel] =
    CONNECTION_MODES.find(([value]) => value === routeMode) ??
    CONNECTION_MODES[0];
  // the sheet edits the form; the deck uses `filterValues`, copied across when the sheet closes
  const [savedFilters, setSavedFilters] = useState(INITIAL_CONNECTION_FILTERS);
  const filterValues = { ...savedFilters, mode };
  const {
    control,
    reset,
    getValues,
    handleSubmit,
    formState: { dirtyFields },
  } = useForm<ConnectionFilterValues>({
    resolver: zodResolver(connectionFiltersSchema),
    defaultValues: INITIAL_CONNECTION_FILTERS,
  });
  // the mode applies on close like the filters, but saves nothing, so it alone leaves Save off
  const isFiltersDirty = Object.keys(dirtyFields).some((key) => key !== "mode");
  const filters = toDiscoverFilters(filterValues);
  const { data: deck, isPending, isError, refetch } = useDiscoverCards(filters);
  const { data: preferences } = useConnectionPreferences();
  const { dismiss } = useBottomSheetModal();
  const { mutateAsync: savePreferences, isPending: isSaving } =
    useUpdateConnectionPreferences();
  const {
    control: preferencesControl,
    handleSubmit: handlePreferencesSubmit,
    formState: { isDirty: isPreferencesDirty },
  } = useForm<ConnectionPreferencesFormValues>({
    resolver: zodResolver(connectionPreferencesSchema),
    values: toPreferencesValues(preferences),
  });
  const { mutateAsync: act } = useActOnCandidate(filters);
  const { openChat } = useOpenDirectChat();
  const studentGate = useStudentGate();
  const card = deck?.items?.[0];
  const openTo = preferences?.openTo ?? [];
  // the server only deals cards for a mode the student is open to
  const isClosedToMode = preferences !== undefined && !openTo.includes(mode);

  const showError = (error: unknown) =>
    toast.error(t(apiErrorKey(error), { limit: DAILY_LIKE_LIMIT }));

  const handleStudentsPress = () => router.push("/students");
  const handleFiltersOpen = () => reset(filterValues);
  const handleFiltersClose = handleSubmit((values) => {
    setSavedFilters(values);
    router.setParams({ mode: values.mode });
  });
  // as on the web: saving the preferences opens the student to this mode, then the sheet closes and applies the filters
  const handleSavePress = handlePreferencesSubmit(async ({ intent }) => {
    // the mode picked in the sheet, applied when it closes
    const pickedMode = getValues("mode");
    try {
      await savePreferences({
        intent,
        openTo: openTo.includes(pickedMode) ? openTo : [...openTo, pickedMode],
      });
      toast.success(t("connections.preferencesSaved"));
      dismiss();
    } catch (error) {
      showError(error);
    }
  });
  // the mode is the title and the filters' first row; tapping the title opens the filters
  const handleModePress = () => {
    handleFiltersOpen();
    filtersRef.current?.present();
  };
  // a guest or an unverified account browses the cards; acting on one reaches the other student,
  // so its swipe springs back and the gate says why
  const { isGuest } = useSession();
  const { data: profile } = useMyProfile();
  const canSwipe = !isGuest && profile?.verified !== false;
  const canLike = (deck?.likesRemaining ?? 1) > 0;
  const canSuperLike = canLike && (deck?.superLikesRemaining ?? 1) > 0;
  const areCoinsEnabled = useFeatureFlag("coins") !== false;
  const { data: superLikePrice } = useCoinRate("super_like", areCoinsEnabled);
  const handleBlocked = (action: CandidateAction) => {
    if (studentGate() || action === "pass" || !deck) return;
    // the deck is never refetched on its own: once the count starts over, a fresh one brings the likes
    if (Date.now() >= Date.parse(deck.likesResetAt)) return refetch();
    toast.error(
      canLike
        ? t("connections.superLikeLimit")
        : t("connections.likeLimit", { limit: DAILY_LIKE_LIMIT }),
    );
  };
  const handleSwipe = async (action: CandidateAction) => {
    if (!card) return;
    try {
      const { connection } = await act({
        id: card.candidateId,
        mode,
        action,
        price: action === "superLike" ? superLikePrice : undefined,
      });
      if (!connection) return;
      const { profile } = connection;
      // the toast opens the chat with the new match, over the chat list, so Back leads to the list
      const handleOpenChat = () => openChat(profile.id);
      toast.custom(
        <MatchToast
          name={authorName(profile) || t("apiState.student")}
          avatarUrl={profile.avatarUrl}
          title={t("app.connected")}
          actionLabel={t("tabs.chat")}
          onPress={handleOpenChat}
        />,
        { duration: 8000, onPress: handleOpenChat },
      );
      if (useHapticsStore.getState().enabled) {
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
    } catch (error) {
      showError(error);
    }
  };
  const handleReportPress = () => reportRef.current?.present();

  const emptyState = (
    <UIEmpty
      isScreenCentred
      message={t(
        isClosedToMode
          ? "connections.closedToMode"
          : "connections.emptyDescription",
      )}
    />
  );

  return (
    <UIPage>
      <View style={styles.page(tabBarInset)}>
        <View style={styles.header}>
          <UIPressable
            accessibilityRole="button"
            accessibilityLabel={`${t("connections.lookingFor")}: ${t(modeLabel)}`}
            accessibilityHint={t("connections.filters")}
            onPress={handleModePress}
            style={styles.titleButton}
          >
            <UITextReveal key={mode} style={styles.titleReveal}>
              <UIText
                size="xl"
                weight="bold"
                numberOfLines={1}
                style={styles.title}
              >
                {t(modeLabel)}
              </UIText>
            </UITextReveal>
            <Icon name="chevron-down" size={20} />
          </UIPressable>
          <UIIconButton
            accessibilityRole="button"
            accessibilityLabel={t("app.searchStudents")}
            onPress={handleStudentsPress}
          >
            <Icon name="search" size={20} />
          </UIIconButton>
          <UIFormSheet
            ref={filtersRef}
            title={t("connections.filters")}
            onDismiss={handleFiltersClose}
            actionLabel={t("apiState.save")}
            // a filter or preference change enables it; Save also opens the student to this mode, so it stays enabled while they're closed to it
            isActionDisabled={
              isSaving ||
              (!isFiltersDirty && !isPreferencesDirty && !isClosedToMode)
            }
            onActionPress={handleSavePress}
          >
            <ConnectionFilters control={control} />
            <ConnectionPreferencesForm control={preferencesControl} />
          </UIFormSheet>
          <ProfileButton />
        </View>
        {!isTabBarMeasured ? null : isPending ? (
          <View style={styles.deck}>
            <UISkeleton height="100%" />
          </View>
        ) : isError ? (
          <UIQueryError message={t("apiState.error")} onRetry={refetch} />
        ) : card ? (
          <View style={styles.deck}>
            <DiscoverDeck
              cards={deck?.items ?? []}
              canSwipe={canSwipe}
              canLike={canLike}
              canSuperLike={canSuperLike}
              superLikePrice={areCoinsEnabled ? superLikePrice : undefined}
              onBlocked={handleBlocked}
              onSwipe={handleSwipe}
              onReportPress={handleReportPress}
            />
          </View>
        ) : null}
      </View>
      {/* a direct child of UIPage, so the cat centres like every other empty state */}
      {!isPending && !isError && !card ? emptyState : null}
      {card ? (
        <ReportSheet
          ref={reportRef}
          targetId={card.candidateId}
          targetType="candidate"
          onSent={refetch}
        />
      ) : null}
    </UIPage>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  page: (tabBarInset: number) => ({
    flex: 1,
    paddingTop: theme.vs(4),
    paddingHorizontal: theme.s(16),
    // the tab bar floats above this page's bottom (UIPage pads the home indicator); the card stops just above it.
    // iOS: the native bar's real height; Android: GlassTabBar is 8 offset + 6 + 6 + 20 icon + 2 + ~14 label + 6 + 6 ≈ 68pt
    paddingBottom:
      Platform.OS === "ios"
        ? Math.max(tabBarInset - rt.insets.bottom, 0) + theme.vs(8)
        : theme.vs(80),
    // 12pt between the title row, the card and the actions
    gap: theme.vs(12),
  }),
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  titleButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
  },
  titleReveal: {
    flexShrink: 1,
  },
  title: {
    flexShrink: 1,
    lineHeight: theme.vs(36),
  },
  // the card, or its skeleton while the deck loads, fills the space nearly edge to edge; 4pt keeps its
  // rounded corners off the screen's edge
  deck: { flex: 1, marginHorizontal: -theme.s(12) },
}));
