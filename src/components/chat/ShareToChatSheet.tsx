import {
  BottomSheetScrollView,
  useBottomSheetModal,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { FlashList } from "@shopify/flash-list";
import type { Ref } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { type ScrollViewProps, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { ChatContentInput, ShareToChatFormValues } from "@/@types";
import { RowPickerItem } from "@/components/RowPicker";
import { useChatConversations, useSendChatContent } from "@/hooks";
import { UIAvatar, UIEmpty, UIFormSheet, UIQueryError, UISpinner } from "@/ui";
import { apiErrorKey, conversationTitle, SHEET_FOOTER_FADE } from "@/utils";

// FlashList scrolls through the sheet's own scroll view, so the list and the sheet's drag work together;
// the footer margin keeps the last rows clear of the Send button. What useBottomSheetScrollableCreator
// builds, written once here instead of inside the component; FlashList's `data` stays out of it
const SheetScrollView = ({
  data: _data,
  children,
  ...props
}: ScrollViewProps & { data?: unknown }) => (
  <BottomSheetScrollView {...props} enableFooterMarginAdjustment>
    {children}
  </BottomSheetScrollView>
);

type ShareToChatSheetProps = {
  ref: Ref<BottomSheetModal>;
  /** a post, course or notes as a card, or a message to forward (forwardOfId) */
  content: ChatContentInput;
};

// "Send to chat" from a post, course or notes: the student picks one of their conversations, newest
// first, as a university on sign-in, and Send posts the item there as a card. Pending requests are left
// out, as only an accepted chat takes cards
export const ShareToChatSheet = ({ ref, content }: ShareToChatSheetProps) => {
  const { t } = useTranslation();
  const { dismiss } = useBottomSheetModal();
  const isForward = Boolean(content.forwardOfId);
  const {
    data,
    isPending,
    isError,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useChatConversations();
  const { sendContentAsync, isPending: isSending } = useSendChatContent();
  const conversations = data?.pages.flatMap((page) => page.items ?? []) ?? [];
  const accepted = conversations.filter(({ status }) => status !== "pending");
  const { control, reset, handleSubmit } = useForm<ShareToChatFormValues>({
    defaultValues: { conversationId: "" },
  });
  // the Send button reacts to the pick, so it is watched
  const conversationId = useWatch({ control, name: "conversationId" });
  // a pick that left the list (the student was removed from that group meanwhile) no longer counts
  const isPicked = accepted.some(({ id }) => id === conversationId);

  // a failed send keeps the pick, so Send can be tried again
  const onSubmit = handleSubmit(async (values) => {
    try {
      await sendContentAsync({
        conversationId: values.conversationId,
        content,
      });
      toast.success(t(isForward ? "chat.forwarded" : "chat.cardSent"));
      dismiss();
    } catch (error) {
      // one toast: another failed try replaces it instead of stacking a second
      toast.error(t(apiErrorKey(error)), { id: "share-to-chat-error" });
    }
  });
  const handleSendPress = () => onSubmit();
  // the next page loads on its own near the end, as in the chat list
  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };
  // a closed sheet starts over next time, with nothing picked
  const handleDismiss = () => reset();

  return (
    <UIFormSheet
      ref={ref}
      title={t(isForward ? "chat.forward" : "chat.sendToChat")}
      actionLabel={t("app.send")}
      actionIcon="send"
      isActionDisabled={!isPicked || isSending}
      isActionLoading={isSending}
      onActionPress={handleSendPress}
      onDismiss={handleDismiss}
      hasOwnScroll
    >
      {/* no chats yet: the cat in the middle of the sheet, as every other empty state */}
      {!isPending && !isError && !hasNextPage && accepted.length === 0 ? (
        <View style={styles.empty}>
          <UIEmpty message={t("chat.noChatsToShare")} />
        </View>
      ) : (
        <Controller
          control={control}
          name="conversationId"
          render={({ field: { value, onChange } }) => (
            <FlashList
              style={styles.list}
              // the pending ones too, drawn as nothing: an emptied list would not ask for the next page
              data={conversations}
              // the rows redraw their radio when the pick changes
              extraData={value}
              keyExtractor={(conversation) => conversation.id}
              renderScrollComponent={SheetScrollView}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.content}
              onEndReached={handleEndReached}
              ListEmptyComponent={
                isPending ? (
                  <UISpinner />
                ) : (
                  <UIQueryError
                    message={t("apiState.error")}
                    onRetry={refetch}
                  />
                )
              }
              ListFooterComponent={isFetchingNextPage ? <UISpinner /> : null}
              renderItem={({ item, index }) => {
                if (item.status === "pending") return null;
                // a tap on the picked chat keeps it picked, as a radio does
                const handlePress = () => onChange(item.id);
                return (
                  <RowPickerItem
                    appearance="plain"
                    item={{
                      leading: (
                        <UIAvatar
                          size="sm"
                          imageSrc={item.avatarUrl ?? item.peer?.avatarUrl}
                          frame={item.peer?.style?.frame}
                        />
                      ),
                      topText: conversationTitle(item, t),
                      staff: item.peer ?? undefined,
                    }}
                    isSelected={item.id === value}
                    isLast={index === conversations.length - 1}
                    onPress={handlePress}
                  />
                );
              }}
            />
          )}
        />
      )}
    </UIFormSheet>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  list: { flex: 1 },
  // the Send footer covers the sheet's bottom, so the cat centres in the space above it:
  // the fade, the 56pt button and its 12pt margin, plus the home indicator
  empty: {
    flex: 1,
    paddingBottom: theme.vs(SHEET_FOOTER_FADE + 56 + 12) + rt.insets.bottom,
  },
  // the inset rows carry their own 10pt padding, so 8 more lines the avatars up with the title
  content: {
    paddingTop: theme.vs(12),
    paddingHorizontal: theme.s(8),
  },
}));
