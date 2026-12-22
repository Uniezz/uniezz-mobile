import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { useFeatureFlag } from "posthog-react-native";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useMyNotifications, useMyProfile } from "@/hooks";
import { UIPressable, UIAvatar, UICoin, UIRollingNumber } from "@/ui";
import { formatCompactCount } from "@/utils";

// the avatar in every tab's header: opens the profile, with the coin balance pinned under it
export const ProfileButton = () => {
  const { t } = useTranslation();
  const { data: profile } = useMyProfile();
  const coinsEnabled = useFeatureFlag("coins") !== false;
  // new notifications live behind the profile now: a dot on the avatar says so
  const { data: notifications } = useMyNotifications();
  const hasNotifications = Boolean(notifications?.pages[0]?.items?.length);
  const handlePress = () => router.push("/profile");

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={[
        t("app.profile"),
        profile && coinsEnabled
          ? `${t("rewards.balance")}: ${profile.coins}`
          : null,
        hasNotifications ? t("notifications.new") : null,
      ]
        .filter(Boolean)
        .join(", ")}
      onPress={handlePress}
    >
      <UIAvatar imageSrc={profile?.avatarUrl} frame={profile?.style?.frame} />
      {hasNotifications ? <View style={styles.newDot} /> : null}
      {profile && coinsEnabled ? (
        // overlaps the avatar's bottom edge, so the header keeps its height
        <View style={styles.coins}>
          <UICoin size="xs" />
          <UIRollingNumber
            value={formatCompactCount(profile.coins)}
            size="xs"
            weight="semibold"
            style={styles.count}
          />
        </View>
      ) : null}
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  newDot: {
    position: "absolute",
    top: 0,
    right: 0,
    width: theme.vs(12),
    height: theme.vs(12),
    borderRadius: theme.vs(6),
    borderWidth: 2,
    borderColor: theme.colors.ink,
    backgroundColor: theme.colors.purple,
  },
  coins: {
    position: "absolute",
    bottom: -theme.vs(6),
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(2),
    paddingHorizontal: theme.s(5),
    paddingVertical: theme.vs(1),
    borderRadius: theme.vs(999),
    borderWidth: 1,
    borderColor: theme.colors.amber30,
    backgroundColor: theme.colors.ink,
  },
  count: {
    fontSize: theme.vs(10),
    lineHeight: theme.vs(13),
  },
}));
