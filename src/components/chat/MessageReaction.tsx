import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatReactionCount, ChatReactionEmoji } from "@/@types";
import { UIPressable, UIText } from "@/ui";
import { formatCompactCount } from "@/utils";

type MessageReactionProps = {
  reaction: ApiChatReactionCount;
  /** a tap takes the viewer's own emoji back, or reacts with this one */
  onPress: (emoji: ChatReactionEmoji | null) => void;
  /** a long press lists who reacted, starting on this emoji */
  onLongPress: (emoji: ChatReactionEmoji) => void;
};

// one emoji under a message with its count; the viewer's own is filled
export const MessageReaction = ({
  reaction,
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
      style={styles.chip(mine)}
    >
      <UIText size="sm">{emoji}</UIText>
      <UIText size="xs" weight="semibold" color={mine ? "white" : "soft"}>
        {formatCompactCount(count, i18n.resolvedLanguage)}
      </UIText>
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  // the same border in both states, so a tap only changes colors
  chip: (mine: boolean) => ({
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
    paddingVertical: theme.vs(3),
    paddingHorizontal: theme.s(8),
    borderRadius: theme.vs(999),
    borderWidth: 1,
    borderColor: mine ? theme.colors.blue : theme.colors.white10,
    backgroundColor: mine ? theme.colors.blue : theme.colors.surface60,
  }),
}));
