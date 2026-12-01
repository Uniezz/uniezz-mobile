import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatReactionCount, ChatReactionEmoji } from "@/@types";
import { UIPressable, UIText } from "@/ui";
import { formatCompactCount } from "@/utils";

type MessageReactionProps = {
  reaction: ApiChatReactionCount;
  /** on the viewer's own blue bubble, where the chips are tints of white */
  isOnMine: boolean;
  /** a tap takes the viewer's own emoji back, or reacts with this one */
  onPress: (emoji: ChatReactionEmoji | null) => void;
  /** a long press lists who reacted, starting on this emoji */
  onLongPress: (emoji: ChatReactionEmoji) => void;
};

// one emoji in a message's bottom line with its count, as in Telegram; the viewer's own is filled
export const MessageReaction = ({
  reaction,
  isOnMine,
  onPress,
  onLongPress,
}: MessageReactionProps) => {
  const { i18n } = useTranslation();
  const { emoji, count, mine } = reaction;
  const handlePress = () => onPress(mine ? null : (emoji as ChatReactionEmoji));

  const handleLongPress = () => onLongPress(emoji as ChatReactionEmoji);

  return (
    <UIPressable
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={`${emoji} ${count}`}
      accessibilityState={{ selected: mine }}
      onPress={handlePress}
      onLongPress={handleLongPress}
      style={styles.chip(mine, isOnMine)}
    >
      <UIText size="xs">{emoji}</UIText>
      <UIText
        size="xs"
        weight="semibold"
        color={mine && isOnMine ? "blue" : "white"}
      >
        {formatCompactCount(count, i18n.resolvedLanguage)}
      </UIText>
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  // no border in any state, so a tap only changes the fill: white on your own blue bubble, blue on
  // someone else's
  chip: (mine: boolean, isOnMine: boolean) => ({
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(3),
    paddingVertical: theme.vs(2),
    paddingHorizontal: theme.s(6),
    borderRadius: theme.vs(999),
    backgroundColor: mine
      ? isOnMine
        ? theme.colors.white
        : theme.colors.blue
      : isOnMine
        ? theme.colors.white20
        : theme.colors.white10,
  }),
}));
