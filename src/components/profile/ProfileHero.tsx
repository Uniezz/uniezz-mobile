import * as WebBrowser from "expo-web-browser";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import {
  UIPressable,
  Icon,
  UIAvatar,
  UIGlass,
  UIImage,
  UISpinner,
  UIStaffBadge,
  UIStudentName,
  UIText,
} from "@/ui";
import type { StaffRole } from "@/@types";
import {
  atUsername,
  nameColor,
  previewImages,
  PROFILE_NAME_LINE_LENGTH,
} from "@/utils";
import { UniversityCard } from "./UniversityCard";
import { VerifiedTick } from "./VerifiedTick";

type ProfileHeroProps = {
  avatar?: string | null;
  name: string;
  /** shown as @username under the name; a student without a name already shows it as the name */
  username?: string | null;
  /** the student, for their staff badge in the card's corner and the colour, badge and frame they bought */
  staff?: StaffRole;
  /** a verified student, shown with a tick beside the name */
  isVerified?: boolean;
  subtitle?: string | null;
  universityId: string;
  /** cover image above the identity, e.g. the student's banner */
  bannerUrl?: string | null;
  /** link the student associates with themselves, opened in the browser */
  songUrl?: string | null;
  /** makes the avatar a button with a camera badge, e.g. to pick a new photo */
  onAvatarPress?: () => void;
  avatarLabel?: string;
  /** a new avatar is uploading or the old one is being removed: the badge spins and the avatar takes no taps */
  isAvatarUploading?: boolean;
  /** a new banner is uploading or the old one is being removed: a spinner shows over the card */
  isBannerUploading?: boolean;
  /** bio, interests and actions, below the identity card */
  children?: ReactNode;
};

export const ProfileHero = ({
  avatar,
  name,
  username,
  staff,
  isVerified,
  subtitle,
  universityId,
  bannerUrl,
  songUrl,
  onAvatarPress,
  avatarLabel,
  isAvatarUploading,
  isBannerUploading,
  children,
}: ProfileHeroProps) => {
  // a student without a name already shows the @username as the name
  const usernameLabel = atUsername({ username });
  const { t } = useTranslation();
  const isLongName = name.length > PROFILE_NAME_LINE_LENGTH;
  const handleAvatarPreviewPress = () => avatar && previewImages([avatar]);
  const handleSongPress = async () => {
    if (!songUrl) return;
    try {
      await WebBrowser.openBrowserAsync(songUrl);
    } catch {
      toast.error(t("apiState.error"));
    }
  };

  return (
    <View style={styles.hero}>
      <UIGlass radius={24} style={styles.card}>
        {bannerUrl ? (
          <UIImage
            source={{ uri: bannerUrl }}
            fallback={undefined}
            contentFit="cover"
            blurRadius={24}
            style={styles.banner}
          />
        ) : null}
        {isBannerUploading ? (
          <View style={styles.bannerSpinner}>
            <UISpinner />
          </View>
        ) : null}
        <View style={styles.identity}>
          {/* in the card's corner, so a long name keeps the whole centred line */}
          <View style={styles.staff}>
            <UIStaffBadge staff={staff} size="lg" />
          </View>
          {onAvatarPress ? (
            <UIPressable
              accessibilityRole="button"
              accessibilityLabel={avatarLabel}
              disabled={isAvatarUploading}
              accessibilityState={{ busy: isAvatarUploading }}
              onPress={onAvatarPress}
            >
              <UIAvatar
                size="xxl"
                color="borderless"
                imageSrc={avatar}
                frame={staff?.style?.frame}
              />
              <UIGlass radius={16} style={styles.badge}>
                {isAvatarUploading ? (
                  <UISpinner />
                ) : (
                  <Icon name="camera" size={17} />
                )}
              </UIGlass>
            </UIPressable>
          ) : avatar ? (
            <UIPressable
              accessibilityRole="imagebutton"
              accessibilityLabel={t("app.openImage")}
              onPress={handleAvatarPreviewPress}
            >
              <UIAvatar
                size="xxl"
                color="borderless"
                imageSrc={avatar}
                frame={staff?.style?.frame}
              />
            </UIPressable>
          ) : (
            <UIAvatar
              size="xxl"
              color="borderless"
              imageSrc={avatar}
              frame={staff?.style?.frame}
            />
          )}
          <View style={styles.text}>
            {isLongName ? (
              // one text that wraps in full, so the badge and tick follow the last word; the spaces do not
              // break, so neither starts a line on its own
              <UIText
                size="title1"
                weight="semibold"
                accessibilityLabel={
                  isVerified ? `${name}, ${t("verify.verified")}` : name
                }
                style={styles.onPhoto}
              >
                <UIText
                  size="title1"
                  weight="semibold"
                  style={nameColor(staff?.style)}
                >
                  {name}
                </UIText>
                {staff?.style?.badge ? `\u00A0${staff.style.badge}` : null}
                {isVerified ? (
                  <>
                    {"\u00A0"}
                    <View style={styles.tick}>
                      <VerifiedTick size="lg" />
                    </View>
                  </>
                ) : null}
              </UIText>
            ) : (
              <View style={styles.nameRow}>
                <UIStudentName
                  name={name}
                  look={staff?.style}
                  size="xxl"
                  weight="semibold"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.5}
                  style={[styles.onPhoto, styles.name]}
                />
                {isVerified ? <VerifiedTick size="lg" /> : null}
              </View>
            )}
            {usernameLabel && usernameLabel !== name ? (
              <UIText
                size="body"
                weight="medium"
                color="secondary"
                style={styles.onPhoto}
              >
                {usernameLabel}
              </UIText>
            ) : null}
            {subtitle ? (
              <UIText
                size="body"
                weight="medium"
                color="soft"
                style={styles.onPhoto}
              >
                {subtitle}
              </UIText>
            ) : null}
          </View>
        </View>
        <UniversityCard universityId={universityId} />
        {songUrl ? (
          <UIPressable
            hitSlop={6}
            accessibilityRole="link"
            accessibilityLabel={t("students.song")}
            onPress={handleSongPress}
            style={styles.song}
          >
            <Icon
              name="music"
              size={16}
              uniProps={(theme) => ({ color: theme.colors.white60 })}
            />
            <UIText
              size="sm"
              color="link"
              numberOfLines={1}
              style={styles.onPhoto}
            >
              {new URL(songUrl).host}
            </UIText>
          </UIPressable>
        ) : null}
      </UIGlass>
      {children ? <View style={styles.details}>{children}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  staff: {
    position: "absolute",
    top: theme.vs(12),
    left: theme.s(12),
    zIndex: 1,
  },
  hero: {
    gap: theme.vs(20),
  },
  // text under the card stays 16pt from the screen edges while the card sits at the page's 4pt
  details: {
    gap: theme.vs(20),
    paddingHorizontal: theme.s(12),
  },
  card: {
    padding: theme.s(6),
    gap: theme.vs(8),
    borderColor: theme.colors.white20,
    backgroundColor: theme.colors.white3,
  },
  banner: StyleSheet.absoluteFillObject,
  bannerSpinner: {
    position: "absolute",
    top: theme.vs(14),
    right: theme.s(14),
    zIndex: 1,
  },
  identity: {
    alignItems: "center",
    gap: theme.vs(20),
    paddingVertical: theme.vs(24),
    paddingHorizontal: theme.s(20),
    borderRadius: theme.vs(16),
    borderWidth: 1,
    borderColor: theme.colors.lavender15,
    backgroundColor: theme.colors.lavender5,
  },
  badge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: theme.vs(32),
    height: theme.vs(32),
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    alignItems: "center",
    gap: theme.vs(8),
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
  },
  // gets smaller to stay on one line with its badge and tick
  name: { flexShrink: 1 },
  // sits on the text's baseline, lifted to the middle of the letters
  tick: { transform: [{ translateY: -theme.vs(3) }] },
  onPhoto: {
    textAlign: "center",
    textShadowColor: theme.colors.ink50,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
    padding: theme.s(8),
    margin: -theme.s(8),
  },
  song: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(5),
    paddingVertical: theme.vs(8),
    paddingHorizontal: theme.s(10),
  },
}));
