import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatMessage, ApiReplyPreview } from "@/@types";
import { UIPressable, UIText } from "@/ui";
import { chatMessageText, chatStudentName } from "@/utils";

type MessageReplyQuoteProps = {
  preview: ApiReplyPreview;
  /** the answered message when it is loaded: the quote reads from it, as the API may not send it */
  replied?: ApiChatMessage;
  isMine: boolean;
  names?: ReadonlyMap<string, string>;
  /** scrolls to the answered message */
  onPress: (messageId: string) => void;
};

// the message a reply answers, quoted at the top of its bubble as in Telegram: who wrote it and its
// first line; a tap scrolls to it
export const MessageReplyQuote = ({
  preview,
  replied,
  isMine,
  names,
  onPress,
}: MessageReplyQuoteProps) => {
  const { t } = useTranslation();
  const sender = replied?.sender ?? preview.sender;
  const text = replied
    ? chatMessageText(replied, t, names)
    : preview.available
      ? (preview.body ?? t("chat.photo"))
      : t("chat.replyUnavailable");
  const handlePress = () => onPress(preview.id);

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={t("chat.replyTo", {
        name: chatStudentName(sender, t),
      })}
      onPress={handlePress}
      style={styles.quote(isMine)}
    >
      <View style={styles.bar(isMine)} />
      <View style={styles.text}>
        {sender ? (
          <UIText size="xs" weight="semibold" numberOfLines={1}>
            {chatStudentName(sender, t)}
          </UIText>
        ) : null}
        <UIText size="xs" color="soft" numberOfLines={1}>
          {text}
        </UIText>
      </View>
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  quote: (isMine: boolean) => ({
    flexDirection: "row",
    gap: theme.s(8),
    marginBottom: theme.vs(4),
    padding: theme.s(6),
    borderRadius: theme.vs(8),
    backgroundColor: isMine ? theme.colors.white12 : theme.colors.white5,
  }),
  bar: (isMine: boolean) => ({
    width: theme.s(3),
    borderRadius: theme.s(2),
    backgroundColor: isMine ? theme.colors.white : theme.colors.lavender,
  }),
  // shrinks, not flex: 1, so the name and line widen a short message's bubble before they truncate
  text: {
    flexShrink: 1,
    gap: theme.vs(1),
  },
}));
