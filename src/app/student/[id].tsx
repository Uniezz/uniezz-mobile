import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import {
  MenuAction,
  MenuView,
  NativeActionEvent,
} from "@react-native-menu/menu";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { useFeatureFlag } from "posthog-react-native";
import { useTranslation } from "react-i18next";
import { FlashList } from "@shopify/flash-list";
import {
  Alert,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  View,
} from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import {
  FollowButton,
  InterestChips,
  ProfileHeader,
  ProfileHero,
  ProfilePhotos,
  ProgrammeCard,
  ProfileHeroSkeleton,
  ProfileFollows,
  GenderIcon,
} from "@/components/profile";
import { FeedPostCard, PostCardSkeleton } from "@/components/feed";
import { ReportSheet } from "@/components/report";
import {
  useBlockStudent,
  useFeedPosts,
  useOpenDirectChat,
  usePublicProfile,
} from "@/hooks";
import {
  Icon,
  UIEmpty,
  UIGlass,
  UIPage,
  UIPressable,
  UIQueryError,
  UISpinner,
  UIText,
} from "@/ui";
import { authorName, HEADER_COMPACT_OFFSET, GENDER_LABELS } from "@/utils";

export default function PublicProfileScreen() {
  // fromChat: opened from the chat with this student, so Message goes back to it
  const { id, fromChat } = useLocalSearchParams<{
    id: string;
    fromChat?: string;
  }>();
  const { t } = useTranslation();
  const chatEnabled = useFeatureFlag("chat") === true;
  const { data: profile, isPending, isError, refetch } = usePublicProfile(id);
  const reportRef = useRef<BottomSheetModal>(null);
  const { mutateAsync: block } = useBlockStudent();
  const { openChat, isPending: isOpeningChat } = useOpenDirectChat();
  const postFilters = { authorId: id };
  const {
    data: postPages,
    isPending: arePostsPending,
    isError: arePostsError,
    refetch: refetchPosts,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useFeedPosts(postFilters);
  const posts = profile
    ? (postPages?.pages.flatMap((page) => page.items ?? []) ?? [])
    : [];
  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };

  // the header floats over the list; scrolling blurs it and swaps its title for the name
  const [headerHeight, setHeaderHeight] = useState(0);
  // a boolean, so a scroll only re-renders when it flips
  const [isScrolled, setIsScrolled] = useState(false);
  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIsScrolled(event.nativeEvent.contentOffset.y > HEADER_COMPACT_OFFSET);
  };
  const handleHeaderLayout = (event: LayoutChangeEvent) => {
    setHeaderHeight(event.nativeEvent.layout.height);
  };
  const handleBackPress = () => router.back();
  const handleReportPress = () => reportRef.current?.present();
  const confirmBlock = async () => {
    try {
      await block(id);
      toast.success(t("students.blocked"));
      router.back();
    } catch {
      toast.error(t("apiState.error"));
    }
  };
  const handleBlockPress = () =>
    Alert.alert(t("students.blockTitle"), t("students.blockDescription"), [
      { text: t("postComposer.cancel"), style: "cancel" },
      {
        text: t("students.block"),
        style: "destructive",
        onPress: confirmBlock,
      },
    ]);
  const handleMenuAction = ({ nativeEvent }: NativeActionEvent) => {
    if (nativeEvent.event === "report") return handleReportPress();
    if (nativeEvent.event === "block") return handleBlockPress();
  };
  const menuActions: MenuAction[] = [
    { id: "report", title: t("report.user") },
    {
      id: "block",
      title: t("students.block"),
      attributes: { destructive: true },
    },
  ];
  const handleMessagePress = () => (fromChat ? router.back() : openChat(id));

  // writing is a button of its own; the rest sits in the same native menu as the own profile's ellipsis
  const reportAction = profile ? (
    <View style={styles.actions}>
      {chatEnabled ? (
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={t("app.message")}
          accessibilityState={{ busy: isOpeningChat }}
          disabled={isOpeningChat}
          onPress={handleMessagePress}
        >
          <UIGlass radius={12} style={styles.more}>
            {isOpeningChat ? <UISpinner /> : <Icon name="send" size={18} />}
          </UIGlass>
        </UIPressable>
      ) : null}
      <MenuView actions={menuActions} onPressAction={handleMenuAction}>
        <UIGlass
          radius={12}
          accessible
          accessibilityRole="button"
          accessibilityLabel={t("students.actions")}
          style={styles.more}
        >
          <Icon name="ellipsis" size={18} />
        </UIGlass>
      </MenuView>
    </View>
  ) : null;

  return (
    <UIPage>
      <ProfileHeader
        title={t("students.profile")}
        name={profile ? authorName(profile) || t("apiState.student") : ""}
        avatarUrl={profile?.avatarUrl}
        universityId={profile?.universityId}
        isScrolled={isScrolled}
        action={reportAction}
        onLayout={handleHeaderLayout}
        onBackPress={handleBackPress}
      />
      <FlashList
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.page}>
            {isPending ? (
              <ProfileHeroSkeleton />
            ) : isError || !profile ? (
              <UIQueryError message={t("apiState.error")} onRetry={refetch} />
            ) : (
              <>
                <ProfileHero
                  avatar={profile.avatarUrl}
                  bannerUrl={profile.bannerUrl}
                  name={authorName(profile) || t("apiState.student")}
                  subtitle={profile.email}
                  universityId={profile.universityId}
                  songUrl={profile.songUrl}
                >
                  <View style={styles.follows}>
                    <ProfileFollows
                      profileId={profile.id}
                      name={authorName(profile) || t("apiState.student")}
                      followersCount={profile.followersCount}
                      followingCount={profile.followingCount}
                    />
                    <FollowButton profile={profile} />
                  </View>
                  {profile.gender ? (
                    <View style={styles.gender}>
                      <GenderIcon gender={profile.gender} />
                      <UIText size="sm" color="secondary">
                        {t(GENDER_LABELS[profile.gender])}
                      </UIText>
                    </View>
                  ) : null}
                  {profile.bio ? (
                    <UIText size="rg" color="soft" style={styles.bio}>
                      {profile.bio}
                    </UIText>
                  ) : null}
                  {profile.interests?.length ? (
                    <InterestChips interests={profile.interests} />
                  ) : null}
                </ProfileHero>
                {/* null for students you are not connected with; the avatar alone adds nothing to the hero */}
                {profile.photos && profile.photos.length > 1 ? (
                  <ProfilePhotos
                    photos={profile.photos.map((url) => ({ url }))}
                  />
                ) : null}
                {profile.programmes?.length ? (
                  <View style={styles.section}>
                    <UIText size="md" weight="semibold">
                      {t("app.studyProgrammes")}
                    </UIText>
                    {profile.programmes.map((programme) => (
                      <ProgrammeCard
                        key={programme.programme}
                        programme={programme}
                      />
                    ))}
                  </View>
                ) : null}
                <UIText size="md" weight="semibold">
                  {t("students.posts")}
                </UIText>
              </>
            )}
          </View>
        }
        data={posts}
        keyExtractor={(post) => post.id}
        contentContainerStyle={styles.list(headerHeight)}
        onEndReached={handleEndReached}
        ListEmptyComponent={
          !profile ? null : arePostsPending ? (
            <PostCardSkeleton count={2} />
          ) : arePostsError ? (
            <UIQueryError
              message={t("apiState.error")}
              onRetry={refetchPosts}
            />
          ) : (
            <UIEmpty message={t("students.noPosts")} />
          )
        }
        ListFooterComponent={isFetchingNextPage ? <PostCardSkeleton /> : null}
        renderItem={({ item }) => (
          <View style={styles.cell}>
            <FeedPostCard post={item} filters={postFilters} />
          </View>
        )}
      />
      <ReportSheet ref={reportRef} targetId={id} targetType="user" />
    </UIPage>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  follows: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.s(16),
  },
  // UIPage already pads the status bar; the rest of the header height is added here
  list: (headerHeight: number) => ({
    paddingTop: Math.max(headerHeight - rt.insets.top, 0),
    paddingHorizontal: theme.s(20),
    paddingBottom: theme.vs(60),
  }),
  page: {
    paddingBottom: theme.vs(12),
    gap: theme.vs(20),
  },
  cell: {
    paddingBottom: theme.vs(16),
  },
  // the sign before the gender, as on the web
  gender: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
  },
  bio: {
    lineHeight: theme.vs(24),
  },
  section: {
    gap: theme.vs(12),
  },
  actions: {
    flexDirection: "row",
    gap: theme.s(8),
  },
  more: {
    width: theme.vs(44),
    height: theme.vs(44),
    alignItems: "center",
    justifyContent: "center",
  },
}));
