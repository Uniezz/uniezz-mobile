import { Image } from "expo-image";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiNotification } from "@/@types";
import {
  useDeleteMyNotification,
  useMyProfile,
  useOpenCampaign,
  useOpenSuperLike,
} from "@/hooks";
import { UIAvatar, UIPressable, UIStudentName, UIText } from "@/ui";
import {
  authorName,
  formatCompactCount,
  notificationHref,
  postDate,
  profileHref,
  STAFF_BADGE_LOGO,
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
  const { openCampaign } = useOpenCampaign();
  const { openSuperLike } = useOpenSuperLike();
  const { id, event, actor, others, updatedAt, campaign, mode } = notification;
  const preview = campaign ? campaign.text : notification.preview;
  const name = authorName(actor) || t("apiState.student");
  const who = others
    ? t("notifications.andOthers", {
        name,
        count: others,
        others: formatCompactCount(others),
      })
    : name;
  const text = campaign ? campaign.title : t(`notifications.${event}`, { who });
  // the name keeps its bought colour inside the sentence, wherever the language puts it
  const nameStart = campaign ? -1 : text.indexOf(name);

  const handlePress = () => {
    deleteNotification(id);
    if (campaign) return openCampaign(campaign.id, campaign.link);
    if (event === "super_like") return openSuperLike(mode);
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
      {campaign ? (
        // from uniezz, so no student's profile behind the picture
        <Image
          source={campaign.imageUrl ?? STAFF_BADGE_LOGO}
          contentFit="cover"
          style={styles.campaignImage}
        />
      ) : (
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={name}
          onPress={handleAvatarPress}
        >
          <UIAvatar
            size="lg"
            imageSrc={actor.avatarUrl}
            frame={actor.style.frame}
          />
        </UIPressable>
      )}
      <View style={styles.text}>
        <UIText numberOfLines={2}>
          {nameStart < 0 ? (
            text
          ) : (
            <>
              {text.slice(0, nameStart)}
              <UIStudentName name={name} look={actor.style} />
              {text.slice(nameStart + name.length)}
            </>
          )}
        </UIText>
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
  campaignImage: {
    width: theme.vs(48),
    height: theme.vs(48),
    borderRadius: theme.vs(12),
  },
  text: {
    flex: 1,
    gap: theme.vs(3),
  },
}));
