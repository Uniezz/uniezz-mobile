import ExpoQuickLook from "@magrinj/expo-quick-look";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { ApiSharedCard } from "@/@types";
import { getStudyFile } from "@/api";
import { Icon, UIImage, UIPressable, UIText } from "@/ui";

type SharedCardBubbleProps = {
  card: ApiSharedCard;
};

// a post, course or notes shared into a chat: its image, title and subtitle (the author, the faculty
// or the course). A tap opens the item; one deleted or hidden from the viewer only says so
export const SharedCardBubble = ({ card }: SharedCardBubbleProps) => {
  const { t } = useTranslation();
  const handlePress = async () => {
    if (card.itemType === "post") return router.push(`/post/${card.itemId}`);
    if (card.itemType === "course")
      return router.push(`/course/${card.itemId}`);
    try {
      const { url } = await getStudyFile(card.itemId);
      await ExpoQuickLook.previewFile({ uri: url, editingMode: "disabled" });
    } catch {
      toast.error(t("apiState.error"));
    }
  };

  if (!card.available) {
    return (
      <View style={styles.card}>
        <UIText color="secondary">{t("chat.cardUnavailable")}</UIText>
      </View>
    );
  }

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={card.title ?? undefined}
      onPress={handlePress}
      style={styles.card}
    >
      {card.imageUrl ? (
        <View style={styles.image}>
          <UIImage
            // presigned: the item id keeps the cached image across fresh links
            source={{ uri: card.imageUrl, cacheKey: card.itemId }}
            fallback={undefined}
            contentFit="cover"
            style={StyleSheet.absoluteFill}
          />
        </View>
      ) : null}
      <View style={styles.text}>
        <View style={styles.titleRow}>
          <Icon
            name={
              card.itemType === "post"
                ? "newspaper"
                : card.itemType === "course"
                  ? "book-open"
                  : "notebook-pen"
            }
            size={14}
          />
          <UIText weight="semibold" numberOfLines={2} style={styles.title}>
            {card.title}
          </UIText>
        </View>
        {card.subtitle ? (
          <UIText size="sm" color="soft" numberOfLines={1}>
            {card.subtitle}
          </UIText>
        ) : null}
      </View>
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  // the bubble's insets hold it
  card: {
    width: theme.s(212),
    gap: theme.vs(8),
  },
  image: {
    aspectRatio: 1.91,
    borderRadius: theme.vs(10),
    overflow: "hidden",
  },
  text: {
    gap: theme.vs(2),
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
  },
  title: {
    flex: 1,
  },
}));
