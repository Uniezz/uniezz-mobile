import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiSharedCard } from "@/@types";
import { useOpenStudyFile } from "@/hooks";
import { UIImage, UIPressable, UIText } from "@/ui";
import { SharedCourseCard } from "./SharedCourseCard";
import { SharedNotesCard } from "./SharedNotesCard";
import { SharedPostCard } from "./SharedPostCard";
import { SharedProfileCard } from "./SharedProfileCard";

type SharedCardBubbleProps = {
  card: ApiSharedCard;
};

// a post, course, notes file or student shared into a chat: its picture or main fact across the top,
// the details under it; with no details from the API, its image, title and subtitle. A tap opens the item; one
// deleted or hidden from the viewer only says so
export const SharedCardBubble = ({ card }: SharedCardBubbleProps) => {
  const { t } = useTranslation();
  const { openFile, openingId } = useOpenStudyFile();
  const isOpening = openingId === card.itemId;
  const handlePress = () => {
    if (card.itemType === "post") return router.push(`/post/${card.itemId}`);
    if (card.itemType === "course")
      return router.push(`/course/${card.itemId}`);
    if (card.itemType === "profile")
      return router.push(`/student/${card.itemId}`);
    openFile(card.itemId);
  };

  if (!card.available) {
    return (
      <View style={[styles.card, styles.unavailable]}>
        <UIText color="secondary">{t("chat.cardUnavailable")}</UIText>
      </View>
    );
  }

  // an older API, or an item type this app does not know yet, sends no details
  const plain = (
    <>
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
      <View style={styles.body(Boolean(card.imageUrl))}>
        <UIText weight="semibold" numberOfLines={2}>
          {card.title}
        </UIText>
        {card.subtitle ? (
          <UIText size="sm" color="soft" numberOfLines={1}>
            {card.subtitle}
          </UIText>
        ) : null}
      </View>
    </>
  );

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={card.title ?? undefined}
      accessibilityState={{ busy: isOpening }}
      disabled={isOpening}
      onPress={handlePress}
      style={styles.card}
    >
      {card.post ? (
        <SharedPostCard
          post={card.post}
          itemId={card.itemId}
          title={card.title}
          imageUrl={card.imageUrl}
        />
      ) : card.course ? (
        <SharedCourseCard course={card.course} title={card.title} />
      ) : card.notes ? (
        <SharedNotesCard
          notes={card.notes}
          itemId={card.itemId}
          title={card.title}
          imageUrl={card.imageUrl}
          isOpening={isOpening}
        />
      ) : card.profile ? (
        <SharedProfileCard profile={card.profile} name={card.title} />
      ) : (
        plain
      )}
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  // the picture on top runs to the bubble's edges and takes its top corners
  card: {
    width: theme.s(240),
    gap: theme.vs(8),
    borderTopLeftRadius: theme.vs(16),
    borderTopRightRadius: theme.vs(16),
    overflow: "hidden",
  },
  image: {
    aspectRatio: 1.91,
  },
  // no picture: the line keeps a text bubble's insets
  unavailable: {
    paddingTop: theme.vs(10),
    paddingHorizontal: theme.s(14),
  },
  // the text under the picture, at a text bubble's insets
  // with no picture above, the text keeps a text bubble's top inset
  body: (underPicture: boolean) => ({
    paddingTop: theme.vs(underPicture ? 2 : 10),
    paddingHorizontal: theme.s(14),
    gap: theme.vs(2),
  }),
}));
