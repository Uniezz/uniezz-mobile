import {
  BottomSheetScrollView,
  useBottomSheetModal,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { ChatCardInput } from "@/@types";
import { useChatConversations, useSendChatContent } from "@/hooks";
import { UIBottomSheet, UIButton, UIQueryError, UIText } from "@/ui";
import { apiErrorKey } from "@/utils";
import { ConversationRow } from "./ConversationRow";

type ShareToChatSheetProps = {
  ref: Ref<BottomSheetModal>;
  /** the post, course or notes sent as a card */
  card: ChatCardInput;
};

// "Send to chat" from a post, course or notes: the student's conversations, newest first; a tap sends
// the item there as a card. Pending requests are left out, as only an accepted chat takes cards
export const ShareToChatSheet = ({ ref, card }: ShareToChatSheetProps) => {
  const { t } = useTranslation();
  const { dismiss } = useBottomSheetModal();
  const {
    data,
    isPending,
    isError,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useChatConversations();
  const { mutateAsync: sendContent, isPending: isSending } =
    useSendChatContent();
  const conversations = (
    data?.pages.flatMap((page) => page.items ?? []) ?? []
  ).filter(({ status }) => status !== "pending");

  const handleOpen = async (conversationId: string) => {
    if (isSending) return;
    try {
      await sendContent({ conversationId, content: { card } });
      toast.success(t("chat.cardSent"));
      dismiss();
    } catch (error) {
      toast.error(t(apiErrorKey(error)));
    }
  };
  const handleLoadMorePress = () => fetchNextPage();

  return (
    <UIBottomSheet ref={ref} title={t("chat.sendToChat")}>
      <BottomSheetScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {isPending ? (
          <ActivityIndicator color="white" />
        ) : isError ? (
          <UIQueryError message={t("apiState.error")} onRetry={refetch} />
        ) : conversations.length === 0 ? (
          <UIText color="secondary">{t("chat.noChatsToShare")}</UIText>
        ) : (
          conversations.map((conversation) => (
            <ConversationRow
              key={conversation.id}
              conversation={conversation}
              onOpen={handleOpen}
            />
          ))
        )}
        {hasNextPage ? (
          <UIButton
            type="secondary"
            disabled={isFetchingNextPage}
            onPress={handleLoadMorePress}
          >
            <UIText weight="semibold">{t("apiState.loadMore")}</UIText>
          </UIButton>
        ) : null}
      </BottomSheetScrollView>
    </UIBottomSheet>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  content: {
    gap: theme.vs(12),
    paddingHorizontal: theme.s(16),
    paddingBottom: rt.insets.bottom + theme.vs(16),
  },
}));
