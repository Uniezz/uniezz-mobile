import { StyleSheet } from "react-native-unistyles";
import type { ApiChatReactionCount, ChatReactionEmoji } from "@/@types";
import { UIPressable, UIText } from "@/ui";
import { formatCompactCount } from "@/utils";

type MessageReactionProps = {
  reaction: ApiChatReactionCount;
  /** on the viewer's own purple bubble, where the chips are tints of white */
  isOnMine: boolean;
  /** a tap takes the viewer's own emoji back, or reacts with this one */
  onPress: (emoji: ChatReactionEmoji | null) => void;
};

// one emoji in a message's bottom line with its count, as in Telegram; the viewer's own is filled
export const MessageReaction = ({
  reaction,
  isOnMine,
  onPress,
}: MessageReactionProps) => {
  const { emoji, count, mine } = reaction;
  const handlePress = () => onPress(mine ? null : (emoji as ChatReactionEmoji));
  // a hold opens the message's menu; with a long press of its own the chip skips the tap on release,
  // which on Android, whose menu leaves the touch alive, took the reaction back as the menu opened
  const handleLongPress = () => undefined;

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
      <UIText size="xxs" style={styles.line}>
        {emoji}
      </UIText>
      <UIText
        size="xs"
        weight="semibold"
        color={mine && isOnMine ? "purple" : "white"}
        style={styles.line}
      >
        {formatCompactCount(count)}
      </UIText>
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  // no border in any state, so a tap only changes the fill: white on your own purple bubble, purple on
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
        : theme.colors.purple
      : isOnMine
        ? theme.colors.white20
        : theme.colors.white10,
  }),
  // the emoji and the count on the same 16pt line: an emoji's own line is taller, which set the two
  // off center
  line: {
    lineHeight: theme.vs(16),
  },
}));
