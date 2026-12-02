import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiNotification } from "@/@types";
import { useDeleteMyNotification, useMyProfile } from "@/hooks";
import { UIAvatar, UIPressable, UIText } from "@/ui";
import {
  authorName,
  formatCompactCount,
  notificationHref,
  postDate,
  profileHref,
} from "@/utils";

// one entry of the notification list; opening it removes it, as it is no longer new
export const NotificationRow = ({
  notification,
}: {
  notification: ApiNotification;
}) => {
  const { t, i18n } = useTranslation();
  const { data: me } = useMyProfile();
  const { deleteNotification } = useDeleteMyNotification();
  const { id, event, actor, others, preview, updatedAt } = notification;
  const name = authorName(actor) || t("apiState.student");
  const who = others
    ? t("notifications.andOthers", {
        name,
        count: others,
        others: formatCompactCount(others),
      })
    : name;
  const text = t(`notifications.${event}`, { who });

  const handlePress = () => {
    deleteNotification(id);
    router.push(notificationHref(notification));
  };
  const handleAvatarPress = () => router.push(profileHref(actor.id, me?.id));

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={text}
      onPress={handlePress}
      style={styles.row}
    >
      <UIPressable
        accessibilityRole="button"
        accessibilityLabel={name}
        onPress={handleAvatarPress}
      >
        <UIAvatar size="lg" imageSrc={actor.avatarUrl} />
      </UIPressable>
      <View style={styles.text}>
        <UIText numberOfLines={2}>{text}</UIText>
        {preview ? (
          <UIText size="sm" color="secondary" numberOfLines={2}>
            {preview}
          </UIText>
        ) : null}
        <UIText size="xs" color="secondary">
          {postDate(
            { eventDate: null, createdAt: updatedAt },
            i18n.resolvedLanguage ?? "en",
          )}
        </UIText>
      </View>
    </UIPressable>
  );
};

// a plain row like the chat list's, no card: the avatar beside the text, at its top for a preview
const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.s(12),
    paddingVertical: theme.vs(10),
  },
  text: {
    flex: 1,
    gap: theme.vs(3),
  },
}));
