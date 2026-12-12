import {
  useBottomSheetModal,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import * as Haptics from "expo-haptics";
import type {
  ConnectionFilterValues,
  ConnectionPreferencesFormValues,
} from "@/@types";
import {
  ConnectionFilters,
  ConnectionPreferencesForm,
  DiscoverCard,
  DiscoverDetailsSheet,
  MatchToast,
} from "@/components/meet";
import { ReportSheet } from "@/components/report";
import {
  useActOnCandidate,
  useStudentGate,
  useConnectionPreferences,
  useDiscoverCards,
  useUpdateConnectionPreferences,
} from "@/hooks";
import { ProfileButton } from "@/components/profile";
import {
  UIPressable,
  Icon,
  UIEmpty,
  UIFormSheet,
  UIGlass,
  UIIconButton,
  UIPage,
  UIQueryError,
  UISkeleton,
  UISpinner,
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
  const reportRef = useRef<BottomSheetModal>(null);
  const detailsRef = useRef<BottomSheetModal>(null);
  const filtersRef = useRef<BottomSheetModal>(null);
  // the sheet edits the form; the deck uses `filterValues`, copied across when the sheet closes
  const [filterValues, setFilterValues] = useState(INITIAL_CONNECTION_FILTERS);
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
  const { mode } = filterValues;
  const filters = toDiscoverFilters(filterValues);
  const {
    data: deck,
    isPending,
    isError,
    refetch,
    isPlaceholderData,
  } = useDiscoverCards(filters);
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
  const {
    mutateAsync: act,
    isPending: isActing,
    variables: acting,
  } = useActOnCandidate(filters);
  const studentGate = useStudentGate();
  // the tapped button spins, the other one dims, until the next card comes
  const actingAction = isActing ? acting?.action : undefined;
  const card = deck?.items?.[0];
  const openTo = preferences?.openTo ?? [];
  // the server only deals cards for a mode the student is open to
  const isClosedToMode = preferences !== undefined && !openTo.includes(mode);

  const showError = (error: unknown) =>
    toast.error(t(apiErrorKey(error), { limit: DAILY_LIKE_LIMIT }));

  const handleStudentsPress = () => router.push("/students");
  const handleFiltersOpen = () => reset(filterValues);
  const handleFiltersClose = handleSubmit((values) => {
    setFilterValues(values);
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
  const modeLabel =
    CONNECTION_MODES.find(([value]) => value === mode)?.[1] ?? "app.friends";
  // the mode is the title and the filters' first row; tapping the title opens the filters
  const handleModePress = () => {
    handleFiltersOpen();
    filtersRef.current?.present();
  };
  const handleAction = async (action: "like" | "pass") => {
    // an unverified account browses the cards; acting on one reaches the other student
    if (!card || studentGate()) return;
    try {
      const { connection } = await act({ id: card.candidateId, mode, action });
      if (!connection) return;
      const { profile } = connection;
      // the toast opens the chat tab, where the new match leads its row; a direct chat with someone
      // new has no id yet, and asking the API for one would hold the screen
      const handleOpenChats = () => router.navigate("/(tabs)/chat");
      toast.custom(
        <MatchToast
          name={authorName(profile) || t("apiState.student")}
          avatarUrl={profile.avatarUrl}
          title={t("app.connected")}
          actionLabel={t("tabs.chat")}
          onPress={handleOpenChats}
        />,
        { duration: 8000, onPress: handleOpenChats },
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
  const handlePassPress = () => handleAction("pass");
  const handleConnectPress = () => handleAction("like");
  const handleReportPress = () => reportRef.current?.present();
  const handleDetailsPress = () => detailsRef.current?.present();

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
      <View style={styles.page}>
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
        {isPending ? (
          <View style={styles.deck}>
            <UISkeleton height="100%" />
          </View>
        ) : isError ? (
          <UIQueryError message={t("apiState.error")} onRetry={refetch} />
        ) : card ? (
          <>
            <View style={styles.deck}>
              <DiscoverCard
                // a new card starts at its first photo
                key={card.candidateId}
                card={card}
                onReportPress={handleReportPress}
                onDetailsPress={handleDetailsPress}
              />
            </View>
            <View style={styles.actions}>
              <UIPressable
                accessibilityRole="button"
                accessibilityLabel={t("app.pass")}
                accessibilityState={{ busy: actingAction === "pass" }}
                disabled={isActing || isPlaceholderData}
                onPress={handlePassPress}
                style={styles.action(actingAction === "like")}
              >
                <UIGlass radius={32} style={styles.actionCircle}>
                  {actingAction === "pass" ? (
                    <UISpinner />
                  ) : (
                    <Icon
                      name="x"
                      size={26}
                      uniProps={(theme) => ({ color: theme.colors.red })}
                    />
                  )}
                </UIGlass>
              </UIPressable>
              <UIPressable
                accessibilityRole="button"
                accessibilityLabel={t("app.connect")}
                accessibilityState={{ busy: actingAction === "like" }}
                disabled={isActing || isPlaceholderData}
                onPress={handleConnectPress}
                style={styles.action(actingAction === "pass")}
              >
                <View style={[styles.actionCircle, styles.connect]}>
                  {actingAction === "like" ? (
                    <UISpinner tone="dark" />
                  ) : (
                    <Icon
                      name="heart"
                      size={26}
                      uniProps={(theme) => ({ color: theme.colors.ink })}
                    />
                  )}
                </View>
              </UIPressable>
            </View>
          </>
        ) : null}
      </View>
      {/* a direct child of UIPage, so the cat centres like every other empty state */}
      {!isPending && !isError && !card ? emptyState : null}
      {card ? <DiscoverDetailsSheet ref={detailsRef} card={card} /> : null}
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
  page: {
    flex: 1,
    paddingTop: theme.vs(4),
    paddingHorizontal: theme.s(16),
    // the tab bar floats above this page's bottom (UIPage pads the home indicator); +12 keeps the actions just above it.
    // iOS: the system bar reaches ~40pt; Android: GlassTabBar is 8 offset + 6 + 6 + 20 icon + 2 + ~14 label + 6 + 6 ≈ 68pt
    paddingBottom: theme.vs(Platform.OS === "android" ? 80 : 52),
    // 12pt between the title row, the card and the actions
    gap: theme.vs(12),
  },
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
  actions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.s(28),
  },
  actionCircle: {
    width: theme.vs(64),
    height: theme.vs(64),
    borderRadius: theme.vs(32),
    alignItems: "center",
    justifyContent: "center",
  },
  connect: {
    backgroundColor: theme.colors.white,
  },
  action: (isDimmed: boolean) => ({ opacity: isDimmed ? 0.5 : 1 }),
}));
