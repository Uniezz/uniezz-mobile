import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Profile, ProfileGalleryPhoto } from "@/@types";
import { UILinkText, UIQueryError, UIText } from "@/ui";
import { authorName } from "@/utils";
import { InterestChips } from "./InterestChips";
import { ProfileFollows } from "./ProfileFollows";
import { ProfileHero } from "./ProfileHero";
import { ProfilePhotos } from "./ProfilePhotos";
import { VerifyCard } from "./VerifyCard";
import { ProgrammeCard } from "./ProgrammeCard";
import { ProfileHeroSkeleton } from "./ProfileHeroSkeleton";

type ProfileOverviewProps = {
  profile: Profile | undefined;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  onChangePhoto: () => void;
  /** the avatar being uploaded, shown at once in place of the current one */
  pendingAvatarUri?: string;
  /** the banner being uploaded, shown at once in place of the current one */
  pendingBannerUri?: string;
  /** the avatar or banner is being picked or uploaded: it spins */
  isAvatarPending: boolean;
  isBannerPending: boolean;
  /** the avatar or banner is being removed */
  isRemovingAvatar: boolean;
  isRemovingBanner: boolean;
  photos: ProfileGalleryPhoto[];
  onAddPhotos: () => void;
  onTakePhoto: () => void;
  isAddingPhotos: boolean;
  /** picked photos still uploading, shown at the end of the gallery */
  pendingPhotoUris: string[];
  onRemovePhoto: (id: string) => void;
  /** the gallery photo being removed */
  removingPhotoId?: string;
  /** the gallery's photos dragged into a new order, the avatar left out */
  onReorderPhotos: (ids: string[]) => void;
};

// the profile list header: identity, programmes, and the posts section title
export const ProfileOverview = ({
  profile,
  isPending,
  isError,
  onRetry,
  onChangePhoto,
  pendingAvatarUri,
  pendingBannerUri,
  isAvatarPending,
  isBannerPending,
  isRemovingAvatar,
  isRemovingBanner,
  photos,
  onAddPhotos,
  onTakePhoto,
  isAddingPhotos,
  pendingPhotoUris,
  onRemovePhoto,
  removingPhotoId,
  onReorderPhotos,
}: ProfileOverviewProps) => {
  const { t } = useTranslation();

  if (isPending) {
    return (
      <View style={styles.page}>
        <ProfileHeroSkeleton />
      </View>
    );
  }
  if (isError || !profile) {
    return (
      <View style={styles.page}>
        <UIQueryError message={t("apiState.error")} onRetry={onRetry} />
      </View>
    );
  }
  return (
    <View style={styles.page}>
      {/* first, above the profile, and scrolls away under the pinned tabs */}
      {profile.verified ? null : <VerifyCard />}
      <ProfileHero
        avatar={pendingAvatarUri ?? profile.avatarUrl}
        name={authorName(profile) || t("apiState.student")}
        username={profile.username}
        staff={profile}
        isVerified={profile.verified}
        subtitle={profile.email}
        universityId={profile.universityId}
        bannerUrl={pendingBannerUri ?? profile.bannerUrl}
        songUrl={profile.songUrl}
        onAvatarPress={onChangePhoto}
        avatarLabel={t("app.changePhoto")}
        isAvatarUploading={isAvatarPending || isRemovingAvatar}
        isBannerUploading={isBannerPending || isRemovingBanner}
      >
        <ProfileFollows
          name={t("app.yourProfile")}
          followersCount={profile.followersCount}
          followingCount={profile.followingCount}
        />
        {profile.bio ? (
          <UILinkText size="rg" color="soft" style={styles.bio}>
            {profile.bio}
          </UILinkText>
        ) : null}
        {profile.interests?.length ? (
          <InterestChips interests={profile.interests} />
        ) : null}
      </ProfileHero>
      <ProfilePhotos
        photos={photos}
        onAddPress={onAddPhotos}
        onCameraPress={onTakePhoto}
        isAdding={isAddingPhotos}
        pendingUris={pendingPhotoUris}
        onRemovePress={onRemovePhoto}
        removingId={removingPhotoId}
        onReorder={onReorderPhotos}
      />
      {profile.programmes?.length ? (
        <View style={styles.section}>
          <UIText size="md" weight="semibold" style={styles.heading}>
            {t("app.studyProgrammes")}
          </UIText>
          {profile.programmes.map((item) => (
            <ProgrammeCard key={item.id} programme={item} />
          ))}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  page: {
    paddingBottom: theme.vs(12),
    gap: theme.vs(20),
  },
  bio: {
    lineHeight: theme.vs(24),
  },
  section: {
    gap: theme.vs(12),
  },
  // the section title lines up with the text inside the cards
  heading: {
    paddingHorizontal: theme.s(16),
  },
}));
