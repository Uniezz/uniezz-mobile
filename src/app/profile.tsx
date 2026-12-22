import { BottomSheetModal } from "@gorhom/bottom-sheet";
import {
  HEADER_COMPACT_OFFSET,
  apiErrorKey,
  GIF_AVATAR_PERK,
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
import type { ProfileListItem, ProfileSettingsAction } from "@/@types";
import {
  ProfileHeader,
  ProfileOverview,
  ProfilePostList,
  ProfileSettingsSheet,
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
  useMyShopItems,
  usePickProfileImage,
  usePickProfilePhotos,
  useMyNotifications,
} from "@/hooks";
import { Icon, UIBlur, UIIconButton, UIPage, UISubTabs, UIAlert } from "@/ui";
import { ApiRequestError } from "@/api";

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { data: profile, isPending, isError, refetch } = useMyProfile();
  const { mutateAsync: deleteAvatar, isPending: isRemovingPhoto } =
    useDeleteMyAvatar();
  const { mutateAsync: deleteBanner, isPending: isRemovingBanner } =
    useDeleteMyBanner();
  const { mutateAsync: deleteProfile, isPending: isDeletingProfile } =
    useDeleteMyProfile();
  const {
    pickImage: handleChangePhotoPress,
    pickGif: handleGifAvatarPress,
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
  // the perks are a handful, so the first page holds the GIF right
  const { data: perkPages } = useMyShopItems("perk", coinsEnabled);
  const hasGifAvatar = perkPages?.pages[0]?.items?.some(
    ({ value, owned }) => value === GIF_AVATAR_PERK && owned,
  );
  const settingsRef = useRef<BottomSheetModal>(null);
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

  // with the GIF perk the camera on the avatar asks which: a cropped photo, or a GIF that keeps moving
  const handleAvatarPress = () =>
    hasGifAvatar
      ? UIAlert.show(t("app.changePhoto"), undefined, [
          { text: t("chat.photo"), onPress: handleChangePhotoPress },
          { text: t("rewards.gifAvatar"), onPress: handleGifAvatarPress },
          { text: t("postComposer.cancel"), style: "cancel" },
        ])
      : handleChangePhotoPress();
  const handleSettingsPress = () => settingsRef.current?.present();
  const handleSettingsAction = (id: string) => {
    if (id === "removePhoto") return handleRemovePhotoPress();
    if (id === "changeBanner") return handleChangeBannerPress();
    if (id === "removeBanner") return handleRemoveBannerPress();
    if (id === "logout") return handleLogoutPress();
    if (id === "deleteProfile") return handleDeleteProfilePress();
  };
  const settingsActions: ProfileSettingsAction[] = [
    {
      id: "changeBanner",
      label: t("app.changeBanner"),
      icon: "image",
      isLoading: isUploadingBanner,
    },
    ...(profile?.avatarUrl && !isRemovingPhoto
      ? [
          {
            id: "removePhoto",
            label: t("students.removePhoto"),
            icon: "trash" as const,
            isDestructive: true,
          },
        ]
      : []),
    ...(profile?.bannerUrl && !isRemovingBanner && !isUploadingBanner
      ? [
          {
            id: "removeBanner",
            label: t("students.removeBanner"),
            icon: "trash" as const,
            isDestructive: true,
          },
        ]
      : []),
    {
      id: "logout",
      label: t("auth.logOut"),
      icon: "log-out" as const,
      isDestructive: true,
      isDisabled: isLoggingOut,
    },
    {
      id: "deleteProfile",
      label: t("auth.deleteAccount"),
      icon: "user-minus" as const,
      isDestructive: true,
      isDisabled: isDeletingProfile,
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
      <UIIconButton
        size="lg"
        accessibilityRole="button"
        accessibilityLabel={t("sidebar.settings")}
        onPress={handleSettingsPress}
      >
        <Icon name="settings" size={20} />
      </UIIconButton>
    </View>
  ) : null;

  const overview = (
    <View style={styles.overview} onLayout={handleOverviewLayout}>
      <ProfileOverview
        profile={profile}
        isPending={isPending}
        isError={isError}
        onRetry={refetch}
        onChangePhoto={handleAvatarPress}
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
        <ProfileSettingsSheet
          ref={settingsRef}
          profile={profile}
          actions={settingsActions}
          onActionPress={handleSettingsAction}
        />
      ) : null}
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
