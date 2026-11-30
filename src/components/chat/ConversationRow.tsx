import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiConversation } from "@/@types";
import { Icon, UIAvatar, UIPressable, UIText } from "@/ui";
import {
  chatMessageText,
  chatTime,
  conversationTitle,
  isChatPhotoMessage,
} from "@/utils";

type ConversationRowProps = {
  conversation: ApiConversation;
  onOpen: (id: string) => void;
};

// one conversation in the chat list: who, when, the last message and the unread count
export const ConversationRow = ({
  conversation,
  onOpen,
}: ConversationRowProps) => {
  const { t, i18n } = useTranslation();
  const { lastMessage, unreadCount } = conversation;
  const title = conversationTitle(conversation, t);
  const handlePress = () => onOpen(conversation.id);

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={handlePress}
    >
      <View style={styles.row}>
        <UIAvatar size="lg" imageSrc={conversation.peer?.avatarUrl} />
        <View style={styles.text}>
          <View style={styles.line}>
            <UIText
              size="rg"
              weight="semibold"
              numberOfLines={1}
              style={styles.name}
            >
              {title}
            </UIText>
            <UIText size="sm" color="secondary">
              {chatTime(
                Date.parse(lastMessage?.createdAt ?? conversation.createdAt),
                i18n.resolvedLanguage ?? "en",
              )}
            </UIText>
          </View>
          <View style={styles.line}>
            <View style={styles.preview}>
              {lastMessage && isChatPhotoMessage(lastMessage) ? (
                <Icon
                  name="camera"
                  size={16}
                  uniProps={(theme) => ({
                    color:
                      unreadCount > 0
                        ? theme.colors.white
                        : theme.colors.white60,
                  })}
                />
              ) : null}
              <UIText
                size="body"
                color={unreadCount > 0 ? "white" : "secondary"}
                numberOfLines={1}
                style={styles.previewText}
              >
                {lastMessage ? chatMessageText(lastMessage, t) : ""}
              </UIText>
            </View>
            {unreadCount > 0 ? (
              <View style={styles.badge}>
                <UIText size="xs" weight="semibold">
                  {unreadCount}
                </UIText>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    // lines up with the filters; the page already pads the sides
    paddingVertical: theme.vs(10),
  },
  text: {
    flex: 1,
    gap: theme.vs(3),
  },
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  name: {
    flex: 1,
  },
  // badge sits right after the preview, not pinned to the edge
  preview: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
  },
  previewText: {
    flexShrink: 1,
  },
  badge: {
    paddingVertical: theme.vs(1),
    paddingHorizontal: theme.s(7),
    borderRadius: theme.vs(999),
    backgroundColor: theme.colors.blue,
  },
}));
