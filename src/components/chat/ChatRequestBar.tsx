import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { ApiConversation } from "@/@types";
import { useDeclineChatRequest } from "@/hooks";
import { UIButton, UIGlass, UIText } from "@/ui";
import { apiErrorKey, chatStudentName } from "@/utils";

type ChatRequestBarProps = {
  conversation: ApiConversation;
};

// while a message request waits. The recipient has it over the composer: an answer accepts the request, so
// it only declines. The sender, having used their one message, has it in place of the composer
export function ChatRequestBar({ conversation }: ChatRequestBarProps) {
  const { t } = useTranslation();
  const { decline, isPending } = useDeclineChatRequest(conversation.id);

  const handleDeclinePress = async () => {
    try {
      await decline();
      toast.success(t("chat.requestDeclined"));
      router.back();
    } catch (error) {
      toast.error(t(apiErrorKey(error)));
    }
  };

  if (!conversation.incoming) {
    return (
      <UIGlass radius={16} style={styles.waiting}>
        <UIText size="body" color="secondary" style={styles.centred}>
          {t("chat.requestWaiting", {
            name: chatStudentName(conversation.peer, t),
          })}
        </UIText>
      </UIGlass>
    );
  }
  return (
    <UIGlass radius={16} style={styles.incoming}>
      <View style={styles.hint}>
        <UIText size="xs" color="secondary">
          {t("chat.requestHint")}
        </UIText>
      </View>
      <UIButton
        type="secondary"
        size="sm"
        radius="sm"
        disabled={isPending}
        onPress={handleDeclinePress}
        style={styles.decline}
      >
        <UIText size="sm" weight="semibold">
          {t("chat.decline")}
        </UIText>
      </UIButton>
    </UIGlass>
  );
}

const styles = StyleSheet.create((theme) => ({
  waiting: { padding: theme.s(14) },
  centred: { textAlign: "center" },
  incoming: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    paddingVertical: theme.vs(8),
    paddingLeft: theme.s(14),
    paddingRight: theme.s(8),
    marginBottom: theme.vs(8),
  },
  hint: { flex: 1 },
  decline: { width: "auto", paddingHorizontal: theme.s(14) },
}));
