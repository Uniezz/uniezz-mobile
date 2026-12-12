import { BottomSheetModal } from "@gorhom/bottom-sheet";
import {
  MenuAction,
  MenuView,
  NativeActionEvent,
} from "@react-native-menu/menu";
import {
  HEADER_COMPACT_OFFSET,
  apiErrorKey,
  isAppleSignInAvailable,
  isGoogleSignInConfigured,
  MAX_PROFILE_PHOTOS,
} from "@/utils";
import type { FlashListRef } from "@shopify/flash-list";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LayoutChangeEvent, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFeatureFlag } from "posthog-react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import { useSession } from "@/contexts";
import {
  type Language,
  LANGUAGE_OPTIONS,
  LANGUAGES,
  useLanguageStore,
} from "@/store/languageStore";
import { useHapticsStore } from "@/store/hapticsStore";
import * as Haptics from "expo-haptics";
import type { ProfileListItem } from "@/@types";
import {
  PersonalDetailsSheet,
  PrivacySheet,
  ProfileHeader,
  ProfileOverview,
  ProfilePostList,
  NotificationSettingsSheet,
  ProgrammesSheet,
} from "@/components/profile";
import { ShareToChatSheet } from "@/components/chat";
import { CoinBalance } from "@/components/rewards";
import {
  useFeedPosts,
  useLikedFeedPosts,
  useSavedFeedPosts,
  useDeleteMyAvatar,
  useDeleteMyBanner,
  useDeleteMyProfile,
  useDeleteMyProfilePhoto,
  useReorderMyProfilePhotos,
  useMyProfile,
  useMyProfilePhotos,
  useDeleteMyPushToken,
  usePickProfileImage,
  usePickProfilePhotos,
  useUpdateMyProfile,
  useMyNotifications,
  useLinkAccount,
} from "@/hooks";
import { Icon, UIBlur, UIIconButton, UIPage, UISubTabs, UIAlert } from "@/ui";
import { ApiRequestError } from "@/api";

export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const { data: profile, isPending, isError, refetch } = useMyProfile();
  const { mutateAsync: deleteAvatar, isPending: isRemovingPhoto } =
    useDeleteMyAvatar();
  const { mutateAsync: deleteBanner, isPending: isRemovingBanner } =
    useDeleteMyBanner();
  const { mutateAsync: deleteProfile, isPending: isDeletingProfile } =
    useDeleteMyProfile();
  const {
    pickImage: handleChangePhotoPress,
    isPending: isAvatarPending,
    pendingUri: pendingAvatarUri,
  } = usePickProfileImage("avatar");
  const {
    pickImage: handleChangeBannerPress,
    isPending: isUploadingBanner,
    pendingUri: pendingBannerUri,
  } = usePickProfileImage("banner");
  const { data: photoList } = useMyProfilePhotos();
  const photos = photoList?.photos ?? [];
  const galleryPhotos = photos.map(({ url, id, isAvatar }) => ({
    url,
    // the avatar is removed from the menu, through its own endpoint
    id: isAvatar ? undefined : id,
  }));
  const {
    pickPhotos: handleAddPhotosPress,
    takeProfilePhoto: handleTakePhotoPress,
    isPending: isAddingPhotos,
    pendingUris: pendingPhotoUris,
  } = usePickProfilePhotos(MAX_PROFILE_PHOTOS - photos.length);
  const {
    mutateAsync: deletePhoto,
    isPending: isDeletingPhoto,
    variables: deletingPhotoId,
  } = useDeleteMyProfilePhoto();
  const { mutate: reorderPhotos } = useReorderMyProfilePhotos();
  const { mutateAsync: deletePushToken } = useDeleteMyPushToken();
  const { clearSession } = useSession();
  const coinsEnabled = useFeatureFlag("coins") !== false;
  // a verified student can also log in with Google or Apple once linked here
  const canLinkAccounts =
    useFeatureFlag("social_login") === true && !!profile?.verified;
  const { mutate: linkGoogle, isPending: isLinkingGoogle } =
    useLinkAccount("google");
  const { mutate: linkApple, isPending: isLinkingApple } =
    useLinkAccount("apple");
  const programmesRef = useRef<BottomSheetModal>(null);
  const detailsRef = useRef<BottomSheetModal>(null);
  const privacyRef = useRef<BottomSheetModal>(null);
  const notificationSettingsRef = useRef<BottomSheetModal>(null);
  const isChatEnabled = useFeatureFlag("chat") === true;
  const shareRef = useRef<BottomSheetModal>(null);
  // the post whose share button was pressed; one sheet serves every card
  const [sharedPostId, setSharedPostId] = useState("");
  const handleSharePress = (postId: string) => {
    setSharedPostId(postId);
    shareRef.current?.present();
  };
  // the dot shows while the notification list holds something new
  const { data: notifications } = useMyNotifications();
  const hasNotifications = Boolean(notifications?.pages[0]?.items?.length);
  const handleNotificationsPress = () => router.push("/notifications");
  const { top: topInset } = useSafeAreaInsets();
  const [tabIndex, setTabIndex] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [tabBarHeight, setTabBarHeight] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);
  // signing out spans the push token request and the session clear, which is no mutation
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [overviewHeight, setOverviewHeight] = useState(0);
  const listOffset = useRef(0);
  const headerOffset = Math.max(headerHeight - topInset, 0);

  const ownPostFilters = { authorId: profile?.id };
  const ownPosts = useFeedPosts(ownPostFilters, { enabled: Boolean(profile) });
  const likedPosts = useLikedFeedPosts();
  const savedPosts = useSavedFeedPosts();
  const listRef = useRef<FlashListRef<ProfileListItem>>(null);
  const ownTab = {
    query: ownPosts,
    emptyMessage: t("students.noPosts"),
    filters: ownPostFilters,
  };
  const postTab =
    [
      ownTab,
      { query: likedPosts, emptyMessage: t("students.noLikedPosts") },
      { query: savedPosts, emptyMessage: t("students.noSavedPosts") },
    ][tabIndex] ?? ownTab;

  const handleListScroll = (offset: number) => {
    listOffset.current = offset;
    setIsScrolled(offset > HEADER_COMPACT_OFFSET);
  };
  const handleOverviewLayout = (event: LayoutChangeEvent) => {
    setOverviewHeight(event.nativeEvent.layout.height);
  };
  // one list shows every tab; with the tabs pinned, a switch opens the new tab at its first post
  const handleTabPress = (index: number) => {
    if (listOffset.current > overviewHeight)
      listRef.current?.scrollToOffset({
        offset: overviewHeight,
        animated: false,
      });
    setTabIndex(index);
  };
  const handleTabBarLayout = (event: LayoutChangeEvent) => {
    setTabBarHeight(event.nativeEvent.layout.height);
  };
  const handleHeaderLayout = (event: LayoutChangeEvent) => {
    setHeaderHeight(event.nativeEvent.layout.height);
  };
  const handleBackPress = () => router.back();
  const handleDetailsSaved = () => detailsRef.current?.dismiss();
  const handlePrivacySaved = () => privacyRef.current?.dismiss();

  const handleRemovePhotoPress = async () => {
    try {
      await deleteAvatar();
      toast.success(t("app.saved"));
    } catch {
      toast.error(t("apiState.profileSaveError"));
    }
  };

  // the photos move at once; a failed save puts them back and says so
  const handleReorderPhotos = (mediaIds: string[]) =>
    reorderPhotos(
      { mediaIds },
      { onError: () => toast.error(t("apiState.profileSaveError")) },
    );

  const handleRemoveGalleryPhotoPress = async (id: string) => {
    // one at a time: the photo being removed spins and has no remove button
    if (isDeletingPhoto) return;
    try {
      await deletePhoto(id);
      toast.success(t("app.saved"));
    } catch {
      toast.error(t("apiState.profileSaveError"));
    }
  };

  const handleRemoveBannerPress = async () => {
    try {
      await deleteBanner();
      toast.success(t("app.saved"));
    } catch {
      toast.error(t("apiState.profileSaveError"));
    }
  };

  const handleLogoutPress = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    // one toast while the request runs; signing out leaves the screen, so it is dismissed there
    const toastId = toast.loading(t("auth.loggingOut"));
    // the device stops getting this account's pushes; signing out goes on without it
    await deletePushToken({}).catch(() => undefined);
    try {
      await clearSession();
      toast.dismiss(toastId);
    } catch {
      toast.error(t("auth.logoutError"), { id: toastId });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const confirmDeleteProfile = async () => {
    const toastId = toast.loading(t("auth.deletingAccount"));
    try {
      await deleteProfile();
      await clearSession();
      toast.dismiss(toastId);
    } catch (error) {
      toast.error(
        t(
          error instanceof ApiRequestError && error.status === 403
            ? "auth.reauthenticateToDelete"
            : apiErrorKey(error, "apiState.error"),
        ),
        { id: toastId },
      );
    }
  };
  const handleDeleteProfilePress = () =>
    UIAlert.show(
      t("auth.deleteAccountTitle"),
      t("auth.deleteAccountDescription"),
      [
        { text: t("postComposer.cancel"), style: "cancel" },
        {
          text: t("auth.deleteAccount"),
          style: "destructive",
          onPress: confirmDeleteProfile,
        },
      ],
    );

  const setLanguage = useLanguageStore((state) => state.setLanguage);
  const { enabled: hapticEnabled, toggleEnabled: toggleHaptics } =
    useHapticsStore();
  const { mutate: updateProfile } = useUpdateMyProfile();
  const handleLanguagePress = (code: Language) => {
    setLanguage(code);
    // saved in the background so push notifications come in this language too
    updateProfile({ language: code });
  };
  const handleMenuAction = ({ nativeEvent }: NativeActionEvent) => {
    const language = LANGUAGES.find((code) => nativeEvent.event === code);
    if (language) return handleLanguagePress(language);
    if (nativeEvent.event === "haptics") {
      toggleHaptics();
      if (useHapticsStore.getState().enabled) void Haptics.selectionAsync();
      return;
    }
    if (nativeEvent.event === "notifications")
      return notificationSettingsRef.current?.present();
    if (nativeEvent.event === "details") return detailsRef.current?.present();
    if (nativeEvent.event === "privacy") return privacyRef.current?.present();
    if (nativeEvent.event === "programmes")
      return programmesRef.current?.present();
    if (nativeEvent.event === "removePhoto") return handleRemovePhotoPress();
    if (nativeEvent.event === "changeBanner") return handleChangeBannerPress();
    if (nativeEvent.event === "removeBanner") return handleRemoveBannerPress();
    if (nativeEvent.event === "linkGoogle") return linkGoogle();
    if (nativeEvent.event === "linkApple") return linkApple();
    if (nativeEvent.event === "logout") return handleLogoutPress();
    if (nativeEvent.event === "deleteProfile")
      return handleDeleteProfilePress();
  };
  const menuActions: MenuAction[] = [
    { id: "details", title: t("app.personalDetails") },
    { id: "programmes", title: t("app.studyProgrammes") },
    { id: "privacy", title: t("app.profileVisibility") },
    // which pushes come, in a sheet of switches: a menu closed on every tap and held two levels only
    { id: "notifications", title: t("topbar.notifications") },
    {
      id: "haptics",
      title: t("app.haptics"),
      state: hapticEnabled ? "on" : "off",
    },
    { id: "changeBanner", title: t("app.changeBanner") },
    {
      id: "language",
      title: t("language.title"),
      subactions: LANGUAGE_OPTIONS.map(({ code, flag, label }) => ({
        id: code,
        title: `${flag} ${label}`,
        state: code === i18n.resolvedLanguage ? "on" : "off",
      })),
    },
    ...(profile?.avatarUrl && !isRemovingPhoto
      ? [
          {
            id: "removePhoto",
            title: t("students.removePhoto"),
            attributes: { destructive: true },
          },
        ]
      : []),
    ...(profile?.bannerUrl && !isRemovingBanner && !isUploadingBanner
      ? [
          {
            id: "removeBanner",
            title: t("students.removeBanner"),
            attributes: { destructive: true },
          },
        ]
      : []),
    ...(canLinkAccounts && isGoogleSignInConfigured
      ? [
          {
            id: "linkGoogle",
            title: t("auth.linkGoogle"),
            attributes: { disabled: isLinkingGoogle },
          },
        ]
      : []),
    ...(canLinkAccounts && isAppleSignInAvailable
      ? [
          {
            id: "linkApple",
            title: t("auth.linkApple"),
            attributes: { disabled: isLinkingApple },
          },
        ]
      : []),
    {
      id: "logout",
      title: t("auth.logOut"),
      attributes: { destructive: true, disabled: isLoggingOut },
    },
    {
      id: "deleteProfile",
      title: t("auth.deleteAccount"),
      attributes: { destructive: true, disabled: isDeletingProfile },
    },
  ];
  // the coin balance sits beside the menu and opens the rewards screen
  const headerAction = profile ? (
    <View style={styles.headerActions}>
      {coinsEnabled ? <CoinBalance coins={profile.coins} /> : null}
      <UIIconButton
        accessibilityRole="button"
        accessibilityLabel={
          hasNotifications
            ? `${t("topbar.notifications")}, ${t("notifications.new")}`
            : t("topbar.notifications")
        }
        onPress={handleNotificationsPress}
      >
        <Icon name="bell" size={20} />
        {hasNotifications ? <View style={styles.newDot} /> : null}
      </UIIconButton>
      <MenuView actions={menuActions} onPressAction={handleMenuAction}>
        <View pointerEvents="none">
          <UIIconButton
            size="lg"
            accessibilityRole="button"
            accessibilityLabel={t("sidebar.settings")}
          >
            <Icon name="settings" size={20} />
          </UIIconButton>
        </View>
      </MenuView>
    </View>
  ) : null;

  const overview = (
    <View style={styles.overview} onLayout={handleOverviewLayout}>
      <ProfileOverview
        profile={profile}
        isPending={isPending}
        isError={isError}
        onRetry={refetch}
        onChangePhoto={handleChangePhotoPress}
        pendingAvatarUri={pendingAvatarUri}
        pendingBannerUri={pendingBannerUri}
        onTakePhoto={handleTakePhotoPress}
        isAvatarPending={isAvatarPending}
        isBannerPending={isUploadingBanner}
        isRemovingAvatar={isRemovingPhoto}
        isRemovingBanner={isRemovingBanner}
        photos={galleryPhotos}
        onAddPhotos={handleAddPhotosPress}
        isAddingPhotos={isAddingPhotos}
        pendingPhotoUris={pendingPhotoUris}
        onRemovePhoto={handleRemoveGalleryPhotoPress}
        onReorderPhotos={handleReorderPhotos}
        removingPhotoId={isDeletingPhoto ? deletingPhotoId : undefined}
      />
    </View>
  );
  const renderTabBar = (isPinned: boolean) => (
    <View style={styles.tabBar} onLayout={handleTabBarLayout}>
      {isPinned ? (
        <UIBlur intensity={50} tint="dark" style={styles.tabBarBlur} />
      ) : null}
      <UISubTabs
        items={[t("students.posts"), t("students.liked"), t("students.saved")]}
        selectedItemIndex={tabIndex}
        onPress={handleTabPress}
      />
    </View>
  );

  return (
    <UIPage>
      {/* your own profile keeps its title when scrolled: who you are needs no reminder, and the actions
          keep their room */}
      <ProfileHeader
        title={t("app.profile")}
        isScrolled={isScrolled}
        action={headerAction}
        onLayout={handleHeaderLayout}
        onBackPress={handleBackPress}
      />
      {profile ? (
        <ProfilePostList
          ref={listRef}
          {...postTab}
          overview={overview}
          overviewHeight={overviewHeight}
          renderTabBar={renderTabBar}
          headerOffset={headerOffset}
          tabBarHeight={tabBarHeight}
          onScroll={handleListScroll}
          onSharePress={isChatEnabled ? handleSharePress : undefined}
        />
      ) : (
        <View style={styles.loading(headerOffset)}>{overview}</View>
      )}
      {profile ? (
        <>
          <PersonalDetailsSheet
            ref={detailsRef}
            profile={profile}
            onSaved={handleDetailsSaved}
          />
          <PrivacySheet
            ref={privacyRef}
            privacy={profile.privacy}
            onSaved={handlePrivacySaved}
          />
        </>
      ) : null}
      <NotificationSettingsSheet ref={notificationSettingsRef} />
      <ProgrammesSheet
        ref={programmesRef}
        programmes={profile?.programmes ?? []}
        universityId={profile?.universityId ?? ""}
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

const styles = StyleSheet.create((theme) => ({
  loading: (headerOffset: number) => ({
    paddingTop: headerOffset,
  }),
  // cards sit 4pt from the screen edges, like the feed
  overview: {
    paddingHorizontal: theme.s(4),
  },
  tabBar: {
    borderBottomWidth: theme.vs(1),
    borderBottomColor: theme.colors.white10,
  },
  tabBarBlur: {
    ...StyleSheet.absoluteFillObject,
    // Android has no real blur: an opaque fill, so nothing scrolls through
    backgroundColor:
      Platform.OS === "android" ? theme.colors.ink : theme.colors.ink40,
  },
  // what is new: a dot over the bell's corner, ringed in the page color
  newDot: {
    position: "absolute",
    top: theme.vs(8),
    right: theme.s(8),
    width: theme.vs(10),
    height: theme.vs(10),
    borderRadius: theme.vs(5),
    borderWidth: 2,
    borderColor: theme.colors.ink,
    backgroundColor: theme.colors.purple,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
}));
